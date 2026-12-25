import { join } from 'node:path';
import { writeFileEnsured } from '../utils/fs.js';

export const id = 'schedule';
export const label = 'Scheduled jobs (cron)';
export const dependencies = { '@expressjs-kusto/schedule': '^0.1.0' };

const ACTIVATION = `import { schedule } from '@expressjs-kusto/schedule';
import example from '../jobs/example';

// The production build is one bundle, so every job is imported and listed here.
export default schedule({
    jobs: [example],
});
`;

const SAMPLE_JOB = `import { defineJob } from '@expressjs-kusto/schedule';

export default defineJob({
    name: 'example',
    every: '1h', // or a cron expression: cron: '0 3 * * *'
    run({ log }) {
        log.Info('The example job ran. Edit src/app/jobs/example.ts.');
    },
});
`;

export async function apply(ctx) {
  await writeFileEnsured(join(ctx.targetDir, 'src/app/extensions/schedule.ts'), ACTIVATION);
  await writeFileEnsured(join(ctx.targetDir, 'src/app/jobs/example.ts'), SAMPLE_JOB);
}
