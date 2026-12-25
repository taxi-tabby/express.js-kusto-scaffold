import { join } from 'node:path';
import { appendEnv, writeFileEnsured } from '../utils/fs.js';

export const id = 'metrics';
export const label = 'Prometheus metrics (Node.js 22, 24 or 26+)';
export const dependencies = { '@expressjs-kusto/metrics': '^0.1.0' };

// The versions that the Prometheus client library supports.
export const supportsNode = (major) => major === 22 || major === 24 || major >= 26;

const ACTIVATION = `import { metrics } from '@expressjs-kusto/metrics';

// GET /metrics. Without a token only this computer can read it, and only in development.
export default metrics({ token: process.env.METRICS_TOKEN });
`;

const ENV = `# ======================================
# METRICS (@expressjs-kusto/metrics)
# ======================================
# Long random token for GET /metrics, sent as "Authorization: Bearer <token>".
# Blank: only localhost in development, and 404 on any other server.
METRICS_TOKEN=
`;

export async function apply(ctx) {
  await writeFileEnsured(join(ctx.targetDir, 'src/app/extensions/metrics.ts'), ACTIVATION);
  await appendEnv(ctx.targetDir, ENV);
}
