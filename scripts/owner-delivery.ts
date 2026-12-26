// Run only on an owner-controlled machine. Never export into the app, static
// assets, or downloads/ where a subsequent user could receive the same key.
import { createHash } from 'node:crypto';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { createPrivateKit, privateFilename } from '../src/app/delivery/kit';
import type { Artifacts, FileId } from '../src/app/delivery/files';

async function exportPrivate() {
  const folder=await realpath(process.argv[2] || '.');
  const relation=relative(await realpath(process.cwd()),folder);
  if (relation!=='..' && !relation.startsWith('..'+sep) && !isAbsolute(relation)) throw Error('یک مسیر خصوصی خارج از پروژه انتخاب کنید.');
  const root=join(process.cwd(),'downloads');
  const manifest:Artifacts=JSON.parse(await readFile(join(root,'manifest.json'),'utf8'));
  async function read(key:FileId) {
    const item=manifest[key];
    const data=await readFile(join(root,item.filename));
    if (data.length!==item.bytes || createHash('sha256').update(data).digest('hex')!==item.sha256) throw Error('بستهٔ ورودی معتبر نیست.');
    return data;
  }
  const bytes=await createPrivateKit({host:await read('host'),source:await read('source'),guide:await read('guide')});
  await writeFile(join(folder,privateFilename),bytes,{mode:0o600,flag:'wx'});
  console.log('بستهٔ خصوصی ساخته شد.',privateFilename,bytes.byteLength);
}
exportPrivate().catch(err=>{console.error('ساخت فایل متوقف شد.',err?.code || 'تنظیمات مسیر یا فایل‌ها را بررسی کنید.');process.exitCode=1;});
