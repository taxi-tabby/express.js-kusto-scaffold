import { readFile, writeFile, copyFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { getExtension } from './extensions/registry.js';
import { log } from './utils/log.js';

export const REACT_DEP_KEYS = ['react', 'react-dom', 'react-router-dom', 'lucide-react', '@expressjs-kusto/react'];

export function rewritePackageJson(pkg, projectName) {
  return { ...pkg, name: projectName, version: '0.1.0', author: '' };
}

export function pruneReactDeps(pkg) {
  const dependencies = { ...(pkg.dependencies ?? {}) };
  for (const key of REACT_DEP_KEYS) delete dependencies[key];
  return { ...pkg, dependencies };
}

// Caret-pins every React dependency present in `pkg` to its latest published
// version. `resolveLatest(name)` returns the latest version or null; a null
// (offline, registry down, unknown package) keeps the template's version so the
// scaffold never fails. Only keys already in the template are touched.
export async function applyLatestReactVersions(pkg, resolveLatest) {
  const dependencies = { ...(pkg.dependencies ?? {}) };
  const targets = REACT_DEP_KEYS.filter((key) => key in dependencies);
  const safeResolve = async (name) => {
    try { return await resolveLatest(name); } catch { return null; }
  };
  const resolved = await Promise.all(targets.map(async (key) => [key, await safeResolve(key)]));
  const fellBack = [];
  for (const [key, version] of resolved) {
    if (version) dependencies[key] = `^${version}`;
    else fellBack.push(key);
  }
  if (fellBack.length) {
    log.warn(`Could not fetch latest version for ${fellBack.join(', ')}; kept template versions.`);
  }
  return { ...pkg, dependencies };
}

// Adds the packages of the chosen extensions, caret-pinned to their latest published
// version, or with the range the extension brings along if that cannot be fetched.
export async function addExtensionDeps(pkg, extensionIds, resolveLatest) {
  const added = extensionIds.flatMap((id) => Object.entries(getExtension(id)?.dependencies ?? {}));
  if (added.length === 0) return pkg;
  const dependencies = { ...(pkg.dependencies ?? {}) };
  for (const [name, fallback] of added) {
    const latest = await resolveLatest?.(name);
    if (resolveLatest && !latest) log.warn(`Could not fetch latest version for ${name}; using ${fallback}.`);
    dependencies[name] = latest ? `^${latest}` : fallback;
  }
  // Sorted like npm does it, so that a later `npm install <package>` changes one line only.
  const sorted = Object.entries(dependencies).sort(([a], [b]) => a.localeCompare(b, 'en'));
  return { ...pkg, dependencies: Object.fromEntries(sorted) };
}

// Serializes `pkg` with the indentation and final newline of `source`, so the
// template's own formatting check still passes in the new project.
function formatLike(source, pkg) {
  const indent = /^\{\r?\n([ \t]+)/.exec(source)?.[1] ?? 2;
  return JSON.stringify(pkg, null, indent) + (source.endsWith('\n') ? '\n' : '');
}

async function fileExists(path) {
  try { await access(path); return true; } catch { return false; }
}

export async function transform(ctx, { resolveLatest } = {}) {
  const pkgPath = join(ctx.targetDir, 'package.json');
  const source = await readFile(pkgPath, 'utf8');
  let pkg = JSON.parse(source);
  pkg = rewritePackageJson(pkg, ctx.projectName);
  if (ctx.extensions.includes('react')) {
    if (resolveLatest) pkg = await applyLatestReactVersions(pkg, resolveLatest);
  } else {
    pkg = pruneReactDeps(pkg);
  }
  pkg = await addExtensionDeps(pkg, ctx.extensions, resolveLatest);
  await writeFile(pkgPath, formatLike(source, pkg));

  const envTemplate = join(ctx.targetDir, '.env.template');
  if (await fileExists(envTemplate)) {
    await copyFile(envTemplate, join(ctx.targetDir, '.env'));
  }
}
