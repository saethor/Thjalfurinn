import { ORPCError, onError } from '@orpc/server';
import { RPCHandler } from '@orpc/server/fetch';
import { Hono } from 'hono';
import type { AppAdapters, WebFile } from './adapters.ts';
import { createRouter } from './router.ts';

export function createApp(adapters: AppAdapters): Hono {
  const rpc = new RPCHandler(createRouter(adapters), {
    // A typed error is an answer; anything else is a bug the caller sees as a 500.
    interceptors: [
      onError((error) => {
        if (!(error instanceof ORPCError)) adapters.errorReports.report(error);
      }),
    ],
  });
  const app = new Hono();

  app.onError((error, c) => {
    adapters.errorReports.report(error);
    return c.text('Internal Server Error', 500);
  });

  // Railway's health check: a new version takes traffic only once this answers.
  app.get('/health', (c) => c.json({ ok: true }));

  // Signing up, in and out: Better Auth's endpoints.
  app.on(['GET', 'POST'], '/api/auth/*', (c) => adapters.auth.handle(c.req.raw));

  app.use('/rpc/*', async (c, next) => {
    const signedIn = await adapters.auth.signedInFor(c.req.raw);
    const { matched, response } = await rpc.handle(c.req.raw, { prefix: '/rpc', context: { signedIn } });
    if (matched) return c.newResponse(response.body, response);
    await next();
  });

  // An API path nothing answered is a 404, never the web app.
  app.all('/rpc/*', (c) => c.notFound());
  app.all('/api/*', (c) => c.notFound());

  // The built web app. A path that names no file is a client route, answered with index.html so
  // the router in the browser can draw it. A missing file (it has an extension) stays a 404.
  app.get('*', async (c) => {
    const path = c.req.path;
    const file = await adapters.webApp.file(path);
    if (file !== null) return send(file);
    const index = isClientRoute(path) ? await adapters.webApp.file('/index.html') : null;
    return index === null ? c.notFound() : send(index);
  });

  return app;
}

function isClientRoute(path: string): boolean {
  const lastSegment = path.slice(path.lastIndexOf('/') + 1);
  return !lastSegment.includes('.');
}

function send({ body, contentType, cacheControl }: WebFile): Response {
  return new Response(body, { headers: { 'content-type': contentType, 'cache-control': cacheControl } });
}
