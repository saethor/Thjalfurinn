// Public to apps/api: the router factory, the adapter factory, the adapters type and published readers.
export { createLibraryAdapters } from './adapters/database/index.ts';
export { createLibraryRouter } from './adapters/rpc.ts';
export type { AnimationFilesSource, AnimationsBucket } from './adapters/storage/animation-files.ts';
export { exercisesByIds, type PublishedExercise } from './application/exercises-by-ids.ts';
export type { LibraryAdapters } from './application/library-adapters.ts';
