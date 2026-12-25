import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs, HELP_TEXT } from '../src/cli.js';
import { extensions } from '../src/extensions/registry.js';

test('defaults: no args', () => {
  const o = parseArgs([]);
  assert.equal(o.targetDir, null);
  assert.equal(o.extensions, null);
  assert.equal(o.install, true);
  assert.equal(o.git, true);
  assert.equal(o.pm, null);
  assert.equal(o.ref, 'template');
  assert.equal(o.yes, false);
});

test('positional dir + flags', () => {
  const o = parseArgs(['my-app', '--react', '--no-install', '--no-git', '--pm', 'pnpm', '--ref', 'dev', '-y']);
  assert.equal(o.targetDir, 'my-app');
  assert.deepEqual(o.extensions, ['react']);
  assert.equal(o.install, false);
  assert.equal(o.git, false);
  assert.equal(o.pm, 'pnpm');
  assert.equal(o.ref, 'dev');
  assert.equal(o.yes, true);
});

test('help and version flags', () => {
  assert.equal(parseArgs(['--help']).help, true);
  assert.equal(parseArgs(['-v']).version, true);
});

test('--ref without a value throws', () => {
  assert.throws(() => parseArgs(['--ref']), /--ref requires a value/);
});
test('help/version aliases both parse', () => {
  assert.equal(parseArgs(['-h']).help, true);
  assert.equal(parseArgs(['--version']).version, true);
});

test('help text states the actual default template ref', () => {
  assert.match(HELP_TEXT, new RegExp(`--ref .*default: ${parseArgs([]).ref}\\)`));
});

test('every extension has a flag, listed in the help text', () => {
  for (const { id } of extensions) {
    assert.deepEqual(parseArgs([`--${id}`]).extensions, [id]);
    assert.match(HELP_TEXT, new RegExp(`^  --${id} `, 'm'));
  }
});

test('extension flags combine, and a repeated one counts once', () => {
  assert.deepEqual(parseArgs(['--socket', '--rate-limit', '--socket']).extensions, ['socket', 'rate-limit']);
});
