import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { cache } from 'react';

// The entire delivery route and these files are absent from the distributed app.
export const releaseNames = {
  host: 'classic-door-host.zip',
  source: 'classic-door-source.zip',
  guide: 'START-HERE.html',
} as const;
export type FileId = keyof typeof releaseNames;
export type Artifact = {filename:string; bytes:number; sha256:string};
export type Artifacts = Record<FileId, Artifact>;
const directory = join(process.cwd(), 'downloads');
export const locationOf = (id:FileId) => join(directory, releaseNames[id]);

export const artifacts = cache(async ():Promise<Artifacts | null> => {
  if (process.env.CLASSIC_HOSTED === '1' || process.env.CLASSIC_PREVIEW_LANDING === 'store') return null;
  try {
    const list = JSON.parse(await readFile(join(directory, 'manifest.json'), 'utf8')) as Artifacts;
    for (const id of Object.keys(releaseNames) as FileId[]) {
      const item = list[id];
      const info = await stat(locationOf(id));
      if (!info.isFile() || item?.filename !== releaseNames[id] || !/^[0-9a-f]{64}$/.test(item.sha256) || item.bytes !== info.size) return null;
    }
    return list;
  } catch { return null; }
});
