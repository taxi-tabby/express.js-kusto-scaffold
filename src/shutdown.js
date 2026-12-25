import { appendFile } from 'node:fs/promises';
import { join } from 'node:path';

// These extensions have work in progress when the server stops. The framework installs no
// signal handlers, and there must be only one, so it is written for the chosen combination.
// It is the function that the READMEs of the extensions give.
export function shutdownCode(extensions) {
  const queue = extensions.includes('queue');
  const schedule = extensions.includes('schedule');
  const socket = extensions.includes('socket');
  if (!queue && !schedule && !socket) return '';

  const stops = [queue && 'tasks.stop()', schedule && 'jobs.stop()', 'app.drain()'].filter(Boolean);
  const lines = [
    '',
    '// Finish the work in progress before the process ends. app.stop() disconnects the database, so it is last.',
    'async function shutdown(): Promise<void> {',
    '    // Imported here and not at the top, so that .env has been loaded before the files are evaluated.',
    queue && "    const { default: tasks } = await import('./app/extensions/queue');",
    schedule && "    const { default: jobs } = await import('./app/extensions/schedule');",
    socket && "    const { default: sockets } = await import('./app/extensions/socket');",
    socket && '    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));',
    `    await Promise.all([${stops.join(', ')}]);`,
    socket && '    while (sockets.clientCount > 0) await wait(100);',
    socket && '    await wait(1000); // for async close handlers that still need the database',
    '    await app.stop();',
    '    process.exit(0);',
    '}',
    "process.on('SIGTERM', shutdown);",
    "process.on('SIGINT', shutdown);",
    '',
  ];
  return lines.filter((line) => line !== false).join('\n');
}

export async function addShutdown(ctx) {
  const code = shutdownCode(ctx.extensions);
  if (code) await appendFile(join(ctx.targetDir, 'src/index.ts'), code);
}
