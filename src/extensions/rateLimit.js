import { join } from 'node:path';
import { writeFileEnsured } from '../utils/fs.js';

export const id = 'rate-limit';
export const label = 'Rate limiting';
export const dependencies = { '@expressjs-kusto/rate-limit': '^0.1.0' };

const ACTIVATION = `/// <reference types="@expressjs-kusto/rate-limit/augment" />
import { rateLimit } from '@expressjs-kusto/rate-limit';

// Limit routes with: router.RATE_LIMIT({ max: 10 }, (r) => r.POST(handler));
// Clients are told apart by req.ip, so TRUST_PROXY in .env has to be right:
// false if the server is reached directly, true behind one proxy.
export default rateLimit({
    defaults: { windowMs: 60_000 },
});
`;

export async function apply(ctx) {
  await writeFileEnsured(join(ctx.targetDir, 'src/app/extensions/rateLimit.ts'), ACTIVATION);
}
