import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../src/index.js';
import { getExtension } from '../src/extensions/registry.js';

const INDEX = "const app = new Application({});\napp.start();\n";
const ENV = 'PORT=3000\n';

async function scaffold(flags, resolveLatest = async () => '9.8.7') {
  const target = join(await mkdtemp(join(tmpdir(), 'cka-ext-')), 'my-app');
  const downloader = async (_source, { dir }) => {
    await mkdir(join(dir, 'src'), { recursive: true });
    await writeFile(join(dir, 'package.json'), JSON.stringify({ name: 't', dependencies: { express: '^5.3.0', react: '^19.0.0' } }));
    await writeFile(join(dir, '.env.template'), ENV);
    await writeFile(join(dir, 'src/index.ts'), INDEX);
  };
  const code = await run([target, '-y', '--no-install', '--no-git', ...flags], { downloader, resolveLatest });
  assert.equal(code, 0);
  return {
    read: (file) => readFile(join(target, file), 'utf8'),
    has: (file) => access(join(target, file)).then(() => true, () => false),
    pkg: JSON.parse(await readFile(join(target, 'package.json'), 'utf8')),
  };
}

const ACTIVATION = {
  socket: 'src/app/extensions/socket.ts',
  schedule: 'src/app/extensions/schedule.ts',
  queue: 'src/app/extensions/queue.ts',
  'rate-limit': 'src/app/extensions/rateLimit.ts',
  metrics: 'src/app/extensions/metrics.ts',
};

for (const [id, file] of Object.entries(ACTIVATION)) {
  test(`--${id} adds its package and activation file, and nothing of the others`, async () => {
    const p = await scaffold([`--${id}`]);
    assert.deepEqual(p.pkg.dependencies, { [`@expressjs-kusto/${id}`]: '^9.8.7', express: '^5.3.0' });
    assert.match(await p.read(file), new RegExp(`from '@expressjs-kusto/${id}'`));
    for (const other of Object.values(ACTIVATION)) assert.equal(await p.has(other), other === file);
  });
}

test('an extension keeps a known version when the registry is unreachable', async () => {
  const p = await scaffold(['--socket', '--schedule', '--queue'], async () => null);
  // 0.2.0 is the first version that the template's app.shutdown() waits for.
  for (const id of ['socket', 'schedule', 'queue']) assert.equal(p.pkg.dependencies[`@expressjs-kusto/${id}`], '^0.2.0');
});

test('no extension leaves src/index.ts and the env files alone', async () => {
  const p = await scaffold([]);
  assert.equal(await p.read('src/index.ts'), INDEX);
  assert.equal(await p.read('.env'), ENV);
  assert.equal(await p.read('.env.template'), ENV);
});

test('metrics and queue add their settings to both env files, blank', async () => {
  const p = await scaffold(['--metrics', '--queue']);
  for (const file of ['.env', '.env.template']) {
    const text = await p.read(file);
    assert.ok(text.startsWith(ENV));
    for (const key of ['METRICS_TOKEN', 'QUEUE_BROKER']) assert.match(text, new RegExp(`^${key}=$`, 'm'));
  }
});

test('no extension changes src/index.ts: the template stops the extensions itself', async () => {
  const p = await scaffold(['--react', ...Object.keys(ACTIVATION).map((id) => `--${id}`)]);
  assert.equal(await p.read('src/index.ts'), INDEX);
});

test('metrics knows the Node.js versions it supports', () => {
  const { supportsNode } = getExtension('metrics');
  assert.deepEqual([20, 22, 23, 24, 25, 26, 27].map(supportsNode), [false, true, false, true, false, true, true]);
});
