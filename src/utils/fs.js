import { appendFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export async function isEmptyDir(dir) {
  try {
    const entries = await readdir(dir);
    return entries.length === 0;
  } catch (err) {
    if (err.code === 'ENOENT') return true;
    throw err;
  }
}

export async function writeFileEnsured(file, content) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}

// Adds a block to .env.template, which is committed, and to .env, which is used.
export async function appendEnv(targetDir, block) {
  for (const file of ['.env.template', '.env']) {
    await appendFile(join(targetDir, file), `\n${block}`);
  }
}
