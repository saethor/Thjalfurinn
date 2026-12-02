import { createLibraryFakes } from './index.ts';
import { describeLibraryAdapters } from './library-adapters-behaviour.ts';

describeLibraryAdapters('Library fakes', createLibraryFakes);
