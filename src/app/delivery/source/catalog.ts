import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { artifacts, locationOf } from '../files';
import { countLines, manifest, type SourceFile } from './manifest';

const checksum=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
const prefix='classic-door-source/';
const maximumEntry=1024*1024;

// Only an explicit list inside the public-safe production snapshot is readable.
// No user-controlled path, directory traversal, environment file, owner receipt,
// live upload, delivery handler or database content is ever served here.
async function readSnapshot(hash:string):Promise<SourceFile[]> {
  const zipBytes=await readFile(locationOf('source'));
  if(checksum(zipBytes)!==hash) throw Error('Source artifact integrity check failed');
  const zip=await JSZip.loadAsync(zipBytes,{checkCRC32:true});
  const paths=new Set(manifest.map(item=>prefix+item.path));
  const entries=Object.values(zip.files).filter(entry=>!entry.dir);
  if(paths.size!==manifest.length || paths.size!==entries.length || entries.some(entry=>!paths.has(entry.name))) {
    throw Error('Source package differs from the published manifest');
  }
  return Promise.all(manifest.map(async(item,i)=>{
    const entry=zip.file(prefix+item.path);
    if(!entry) throw Error('Missing source entry');
    const bytes=await entry.async('nodebuffer');
    if(bytes.length>maximumEntry) throw Error('Unexpectedly large source entry');
    const body=item.image?bytes.toString('base64').match(/.{1,96}/g)!.join('\n'):bytes.toString('utf8');
    if(!item.image && (!Buffer.from(body).equals(bytes) || body.includes('\u0000'))) throw Error('Expected UTF-8 source text');
    return {meta:{...item, id:i+1, bytes:bytes.length,lines:countLines(body)},body,hash:checksum(bytes)};
  }));
}
let last:{hash:string; files:Promise<SourceFile[]>}|undefined;
export async function getSnapshot() {
  const release=await artifacts();
  if(!release) return null;
  const hash=release.source.sha256;
  if(!last || last.hash!==hash) {
    last={hash,files:readSnapshot(hash).catch(error=>{
      if(last?.hash===hash) last=undefined;
      throw error;
    })};
  }
  return {revision:hash.slice(0,12),files:await last.files};
}
