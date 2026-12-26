import { randomBytes } from 'node:crypto';
import { buffer } from 'node:stream/consumers';
import archiver from 'archiver';
import encryptedZip from 'archiver-zip-encrypted';
import { privateEntries, type FileBodies } from '../kit';
import { getSnapshot } from '../source/catalog';

// Zip the original checked file tree, not an archive of archives. No owner
// enrollment or operational data are included in a repository export.
export async function lockedSource(signal:AbortSignal) {
  const snapshot=await getSnapshot();
  if(!snapshot) throw new Error('Source unavailable');
  const entries=Object.fromEntries(snapshot.files.map(({meta,body})=>[
    `classic-door-source/${meta.path}`,Buffer.from(body,meta.image?'base64':'utf8'),
  ]));
  return seal(entries,signal);
}

const format = 'classic-zip-encrypted';
if (!archiver.isRegisteredFormat(format)) archiver.registerFormat(format,encryptedZip);

export async function lockedPackage(files:FileBodies,signal:AbortSignal) {
  return seal(await privateEntries(files),signal);
}

// The only file a hosting technician should receive is the unpersonalized
// runtime. It initializes a fresh invitation in the private hosting directory.
export async function lockedInstaller(host:Uint8Array,signal:AbortSignal) {
  return seal({'classic-door-host.zip':host},signal);
}

// Encrypt in memory. The passphrase is independent of URL and admin identity.
async function seal(entries:Record<string,Uint8Array>,signal:AbortSignal) {
  signal.throwIfAborted();
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const passphrase=Array.from(randomBytes(24),b=>alphabet[b%alphabet.length]).join('');
  const options={password:passphrase,encryptionMethod:'aes256',store:true};
  const output=archiver.create(format,options);
  const aborted=()=>output.destroy(new Error('cancelled'));
  signal.addEventListener('abort',aborted,{once:true});
  try {
    const received=buffer(output);
    for(const [name,data] of Object.entries(entries)) output.append(Buffer.from(data),{name,mode:0o600});
    const [encrypted]=await Promise.all([received,output.finalize()]);
    signal.throwIfAborted();
    return {encrypted,passphrase};
  } finally {
    signal.removeEventListener('abort',aborted);
    output.destroy();
  }
}
