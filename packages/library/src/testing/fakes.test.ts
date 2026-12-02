import { createLibraryFakes, describeAnimationFiles } from './index.ts';
import { describeLibraryAdapters } from './library-adapters-behaviour.ts';

describeLibraryAdapters('Library fakes', createLibraryFakes);

describeAnimationFiles(
  'Animation files fake',
  () => createLibraryFakes({ animationKeys: ['exercises/rulla.1.riv'] }).animationFiles,
  { storedKey: 'exercises/rulla.1.riv' },
);
