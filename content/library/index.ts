import type { BuiltInContent } from '@thjalfurinn/library/content';
import { exercises } from './exercises/index.ts';
import { sessions } from './sessions.ts';

/**
 * The built-in library: every Exercise and built-in Session. The content sync writes it into
 * every database (ADR 0015). Exercise content is Icelandic only for now.
 */
export const builtInContent: BuiltInContent = { exercises, sessions };
