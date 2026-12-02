import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import type { ContractRouterClient } from '@orpc/contract';
import { createTanstackQueryUtils } from '@orpc/tanstack-query';
import type { Contract } from '@thjalfurinn/contract';

const link = new RPCLink({ url: `${window.location.origin}/rpc` });

export const client: ContractRouterClient<Contract> = createORPCClient(link);

/** The contract as TanStack Query options: server data is read only through these (CODING_STANDARDS.md). */
export const orpc = createTanstackQueryUtils(client);
