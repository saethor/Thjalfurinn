import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';

/** An Exercise as the Session Run plays it: `library.session`'s, in Session order. */
export type PlayableExercise = Awaited<
  ReturnType<ContractRouterClient<Contract>['library']['session']>
>['exercises'][number];
