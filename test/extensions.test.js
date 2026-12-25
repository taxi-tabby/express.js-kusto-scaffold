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
  const p = await scaffold(['--socket'], async () => null);
  assert.equal(p.pkg.dependencies['@expressjs-kusto/socket'], '^0.1.0');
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

test('the server waits for exactly the chosen extensions when it stops, in one handler', async () => {
  const cases = [
    [['--schedule'], ['schedule'], 'Promise.all([jobs.stop(), app.drain()])'],
    [['--queue'], ['queue'], 'Promise.all([tasks.stop(), app.drain()])'],
    [['--socket'], ['socket'], 'Promise.all([app.drain()])'],
    [['--socket', '--schedule', '--queue'], ['queue', 'schedule', 'socket'], 'Promise.all([tasks.stop(), jobs.stop(), app.drain()])'],
  ];
  for (const [flags, imported, wait] of cases) {
    const text = await (await scaffold(flags)).read('src/index.ts');
    assert.ok(text.startsWith(INDEX));
    assert.deepEqual([...text.matchAll(/import\('\.\/app\/extensions\/(\w+)'\)/g)].map((m) => m[1]), imported);
    assert.ok(text.includes(wait), text);
    assert.equal(text.includes('sockets.clientCount'), flags.includes('--socket'));
    assert.equal(text.match(/process\.on\('SIGTERM'/g).length, 1);
  }
});

test('metrics and rate-limit need no shutdown handler', async () => {
  const p = await scaffold(['--metrics', '--rate-limit']);
  assert.equal(await p.read('src/index.ts'), INDEX);
});

test('metrics knows the Node.js versions it supports', () => {
  const { supportsNode } = getExtension('metrics');
  assert.deepEqual([20, 22, 23, 24, 25, 26, 27].map(supportsNode), [false, true, false, true, false, true, true]);
});
