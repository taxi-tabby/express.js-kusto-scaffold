import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { finalize } from '../src/finalize.js';

test('finalize swallows git failure (non-fatal)', async () => {
  const runner = async (cmd) => { if (cmd === 'git') throw new Error('no git'); };
  await assert.doesNotReject(() => finalize({ targetDir: '/tmp/x', pm: 'npm', install: false, git: true }, runner));
});

test('finalize swallows install failure (non-fatal)', async () => {
  const runner = async () => { throw new Error('install boom'); };
  await assert.doesNotReject(() => finalize({ targetDir: '/tmp/x', pm: 'npm', install: true, git: false }, runner));
});

test('finalize runs nothing when both flags are false', async () => {
  let calls = 0;
  const runner = async () => { calls++; };
  await finalize({ targetDir: '/tmp/x', pm: 'npm', install: false, git: false }, runner);
  assert.equal(calls, 0);
});

test('finalize creates the initial commit with real git', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cka-git-'));
  await writeFile(join(dir, 'a.txt'), 'x');
  const identity = {
    GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
  };
  const saved = { ...process.env };
  Object.assign(process.env, identity);
  try {
    await finalize({ targetDir: dir, pm: 'npm', install: false, git: true });
  } finally {
    for (const key of Object.keys(identity)) {
      if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key];
    }
  }
  const subject = execFileSync('git', ['log', '-1', '--format=%s'], { cwd: dir, encoding: 'utf8' }).trim();
  assert.equal(subject, 'Initial commit from create-kusto-app');
});

test('finalize installs before committing, so the lockfile is in the first commit', async () => {
  const calls = [];
  const runner = async (cmd, args) => { calls.push(`${cmd} ${args[0]}`); };
  await finalize({ targetDir: '/tmp/x', pm: 'npm', install: true, git: true }, runner);
  assert.deepEqual(calls, ['npm install', 'git init', 'git add', 'git commit']);
});
