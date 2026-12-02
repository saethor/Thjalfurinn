import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import { type ContractRouterClient, inferRPCMethodFromContractRouter } from '@orpc/contract';
import { createTanstackQueryUtils } from '@orpc/tanstack-query';
import { type Contract, contract } from '@thjalfurinn/contract';
import { fetchOrCouldNotReach } from '../offline/could-not-reach.ts';

// A procedure the contract marks GET (the Sessions) is sent as GET, so the device can cache its
// answer; the rest are POST. A request nothing answers fails as `CouldNotReach`.
const link = new RPCLink({
  url: `${window.location.origin}/rpc`,
  method: inferRPCMethodFromContractRouter(contract),
  fetch: fetchOrCouldNotReach,
});

export const client: ContractRouterClient<Contract> = createORPCClient(link);

/** The contract as TanStack Query options: server data is read only through these (CODING_STANDARDS.md). */
export const orpc = createTanstackQueryUtils(client);
