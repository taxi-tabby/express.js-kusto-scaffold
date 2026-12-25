// src/finalize.js
import { spawn } from 'node:child_process';
import { log } from './utils/log.js';

function defaultRunner(cmd, args, opts) {
  return new Promise((resolve, reject) => {
    // On Windows npm, pnpm and yarn are .cmd files and need a shell. git does not, and
    // a shell would split its commit message at the spaces.
    const shell = process.platform === 'win32' && cmd !== 'git';
    const child = spawn(cmd, args, { stdio: 'inherit', shell, ...opts });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(' ')} exited with ${code}`))));
  });
}

// Failures are not fatal. Returns whether the dependencies are installed.
export async function finalize(ctx, runner = defaultRunner) {
  let installed = false;
  if (ctx.install) {
    try {
      await runner(ctx.pm, ['install'], { cwd: ctx.targetDir });
      installed = true;
      log.success(`Installed dependencies with ${ctx.pm}.`);
    } catch (err) {
      log.warn(`Dependency install failed: ${err.message}. Run "${ctx.pm} install" manually.`);
    }
  }
  // After the install, so the first commit contains the lockfile.
  if (ctx.git) {
    try {
      await runner('git', ['init'], { cwd: ctx.targetDir });
      await runner('git', ['add', '-A'], { cwd: ctx.targetDir });
      await runner('git', ['commit', '-m', 'Initial commit from create-kusto-app'], { cwd: ctx.targetDir });
      log.success('Initialized a git repository.');
    } catch (err) {
      log.warn(`Skipped git init: ${err.message}`);
    }
  }
  return { installed };
}
