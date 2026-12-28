#!/usr/bin/env node
// Download CC0 Poly Haven tree glTF sources used by the campus realism pass.
// Usage: node tools/assets/fetch_polyhaven_tree.mjs island_tree_02 island_tree_01
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'trees', 'source');
const ids = process.argv.slice(2);
if (!ids.length) throw new Error('Pass one or more Poly Haven asset ids');
const md5 = (buf) => createHash('md5').update(buf).digest('hex');

async function download(url, dest, expectedMd5, size) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (expectedMd5 && md5(buf) !== expectedMd5) throw new Error(`md5 mismatch: ${url}`);
  if (size && buf.length !== size) throw new Error(`size mismatch ${buf.length} != ${size}: ${url}`);
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, buf);
  return buf.length;
}

for (const id of ids) {
  const filesRes = await fetch(`https://api.polyhaven.com/files/${id}`);
  if (!filesRes.ok) throw new Error(`No Poly Haven files for ${id}`);
  const files = await filesRes.json();
  const manifest = files.gltf['1k'].gltf;
  const dir = join(ROOT, id);
  let bytes = await download(manifest.url, join(dir, basename(new URL(manifest.url).pathname)), manifest.md5, manifest.size);
  let count = 1;
  for (const [rel, info] of Object.entries(manifest.include)) {
    bytes += await download(info.url, join(dir, rel), info.md5, info.size);
    count++;
  }
  const info = await fetch(`https://api.polyhaven.com/info/${id}`).then((r) => r.json());
  const credit = {
    source: `https://polyhaven.com/a/${id}`,
    license: 'CC0 1.0 Universal',
    name: info.name,
    authors: info.authors,
    description: info.description,
    downloadedScale: '1k glTF (geometry is processed/optimised in Blender before web export)',
    files: count,
    bytes,
  };
  await writeFile(join(dir, 'SOURCE.json'), JSON.stringify(credit, null, 2));
  console.log(`Downloaded ${id}: ${count} files, ${(bytes / 1048576).toFixed(1)} MB`);
}
