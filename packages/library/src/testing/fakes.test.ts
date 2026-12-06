import { createLibraryFakes, describeAnimationFiles } from './index.ts';
import { describeLibraryAdapters } from './library-adapters-behaviour.ts';

describeLibraryAdapters('Library fakes', createLibraryFakes);

describeAnimationFiles(
  'Animation files fake',
  () => createLibraryFakes({ animationKeys: ['exercises/rulla.0a1b2c3d.riv'] }).animationFiles,
  { storedKey: 'exercises/rulla.0a1b2c3d.riv' },
);
