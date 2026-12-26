import JSZip from 'jszip';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import type {FileId} from './files';
import { receiptName } from './transfer';
export { privateFilename } from './transfer';

// A different, private installation is prepared for each export. Only the
// one-way verifier belongs in either tree; the receipt stays OUTSIDE both.
export type FileBodies = Record<FileId,Uint8Array>;

async function personalize(bytes:Uint8Array, root:string, verifier:string) {
  const zip = await JSZip.loadAsync(bytes);
  const entry = `${root}/owner.sha256`;
  if (zip.file(entry) || !zip.file(`${root}/${root==='classic-door' ? 'app.js' : 'deploy/bootstrap.ts'}`)) {
    throw new Error('نسخهٔ ورودی بسته درست نیست.');
  }
  zip.file(entry,verifier+'\n',{compression:'STORE',unixPermissions:0o100600,createFolders:false});
  // Keep the existing compression and Linux permissions of the shipped runtime.
  return zip.generateAsync({type:'uint8array',platform:'UNIX',compression:'DEFLATE'});
}

export async function privateEntries(bytes:FileBodies):Promise<Record<string,Uint8Array>> {
  const activation=bytesToHex(globalThis.crypto.getRandomValues(new Uint8Array(24)));
  const verifier=bytesToHex(sha256(new TextEncoder().encode(activation)));
  return {
    'START-HERE.html': bytes.guide,
    [receiptName]: new TextEncoder().encode(activation+'\n'),
    'classic-door-host.zip': await personalize(bytes.host,'classic-door',verifier),
    'classic-door-source.zip': await personalize(bytes.source,'classic-door-source',verifier),
  };
}

export async function createPrivateKit(bytes:FileBodies) {
  const kit=new JSZip();
  const entries=await privateEntries(bytes);
  for (const [name,content] of Object.entries(entries)) {
    kit.file(name,content,{compression:'STORE',unixPermissions:0o100600});
  }
  return kit.generateAsync({type:'uint8array',platform:'UNIX',compression:'STORE'});
}
