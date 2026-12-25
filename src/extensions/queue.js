import { join } from 'node:path';
import { appendEnv, writeFileEnsured } from '../utils/fs.js';

export const id = 'queue';
export const label = 'Background task queue (Redis or PostgreSQL)';
export const dependencies = { '@expressjs-kusto/queue': '^0.1.0' };

const ACTIVATION = `import { queue } from '@expressjs-kusto/queue';
import example from '../tasks/example';

// The production build is one bundle, so every task is imported and listed here.
export default queue({
    broker: process.env.QUEUE_BROKER,
    worker: process.env.QUEUE_WORKER,
    tasks: [example],
});
`;

const SAMPLE_TASK = `import { defineTask } from '@expressjs-kusto/queue';

// Add it to the queue from a route or a service: await example.delay({ name: 'Kusto' });
export default defineTask({
    name: 'example',
    run({ name }: { name: string }, { log }) {
        log.Info(\`Hello \${name}. Edit src/app/tasks/example.ts.\`);
    },
});
`;

const ENV = `# ======================================
# QUEUE (@expressjs-kusto/queue)
# ======================================
# Where tasks are kept. Blank: in memory, for development only. The production build
# (npm run build, npm run serve) does not start until this is set.
#   Redis:      redis://localhost:6379/0                      (npm install ioredis)
#   PostgreSQL: postgres://user:password@localhost:5432/mydb  (npm install pg)
#   In memory:  memory  (waiting tasks are lost when the server stops)
QUEUE_BROKER=
`;

export async function apply(ctx) {
  await writeFileEnsured(join(ctx.targetDir, 'src/app/extensions/queue.ts'), ACTIVATION);
  await writeFileEnsured(join(ctx.targetDir, 'src/app/tasks/example.ts'), SAMPLE_TASK);
  await appendEnv(ctx.targetDir, ENV);
}
