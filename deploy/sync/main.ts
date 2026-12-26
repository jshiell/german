import { createServer } from 'node:http';
import { createSyncHandler } from './documents.ts';

/** The service as it runs in its container; see `compose.yaml`. */
createServer(createSyncHandler({ dir: '/srv/progress' })).listen(8070);
