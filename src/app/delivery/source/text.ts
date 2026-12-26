import type { SourceFile } from './manifest';

// The line break before each closing fence is a separator, not part of the
// contents. Each original byte length is included for independent verification.
export function block(file:Pick<SourceFile,'meta'|'body'>) {
  const {id,path,syntax,bytes,image}=file.meta;
  const fence='`'.repeat(Math.max(3,...Array.from(file.body.matchAll(/`+/g),m=>m[0].length+1)));
  return [
    `## ${String(id).padStart(2,'0')}. \`${path}\``,
    '',`${bytes} bytes · ${image?'Base64':'UTF-8'}`,'',
    fence+syntax,file.body,fence,
  ].join('\n');
}
export function markdown(files:SourceFile[]) {
  return [
    '# کلاسیک درب — متن کامل فایل‌های نسخهٔ نصب',
    'تمام مسیرها نسبت به ریشهٔ مخزن هستند. عنوان، نشانه‌های بلوک و خط جداکننده پیش از پایان هر بلوک جزو فایل نیستند. برای عکس‌ها، Base64 را به بایت‌های اصلی برگردانید؛ آن را مستقیماً با پسوند عکس ذخیره نکنید.',
    'صفحهٔ اصلی Next.js در `src/app/(store)/page.tsx` است. اطلاعات واقعی اتصال و کلیدهای خصوصی جزو سورس نیستند. برای راه‌اندازی، بخش «نسخهٔ سورس» در `START-HERE.html` را ببینید.',
    ...files.map(block),
  ].join('\n\n')+'\n';
}

// A readable, optional, offline Node importer. It only materializes fixed paths
// beside itself. No shell execution, package installation, remote requests,
// database operations, secrets, git commands, deletion or file overwrites.
export function reconstruction(files:SourceFile[]) {
  const table=files.map(({meta,hash,body})=>{
    const pieces:string[]=[];
    for(const line of body.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
      const split=line.match(/[\s\S]{1,220}/gu) || [];
      for(const part of split) pieces.push('    '+JSON.stringify(part));
    }
    return `  [${JSON.stringify(meta.path)}, ${JSON.stringify(meta.image?'base64':'utf8')}, ${JSON.stringify(hash)}, [\n${pieces.join(',\n')}\n  ]],`;
  }).join('\n');
  return `// کلاسیک درب | انتقال متنی به یک پوشهٔ خالی با Node.js 22 یا 24
// فقط فایل‌های فهرست‌شده را کنار همین فایل می‌سازد. شبکه، گیت و پایگاه داده را تغییر نمی‌دهد.
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const base = dirname(fileURLToPath(import.meta.url));
const checksum = data => createHash('sha256').update(data).digest('hex');
const info = path => lstatSync(path, { throwIfNoEntry: false });

function restore(records) {
  if (records.length !== ${files.length}) throw Error('متن پروژه ناقص است.');
  const writes = [];
  for (const [path, encoding, digest, pieces] of records) {
    const parts = path.split('/');
    if (parts.some(part => !/^[A-Za-z0-9_()\\[\\].-]+$/.test(part) || part === '.' || part === '..' || part.toLowerCase() === '.git')) {
      throw Error('مسیر غیرمجاز: ' + path);
    }
    const data = Buffer.from(pieces.join(''), encoding);
    if (checksum(data) !== digest) throw Error('کپی ناقص است: ' + path);
    let dir = base;
    for (const part of parts.slice(0, -1)) {
      dir = join(dir, part);
      const folder = info(dir);
      if (folder && !folder.isDirectory()) throw Error('مسیر پوشه معتبر نیست: ' + dir);
    }
    const output = join(base, ...parts);
    const file = info(output);
    if (file) {
      if (!file.isFile() || checksum(readFileSync(output)) !== digest) {
        throw Error('یک فایل متفاوت از قبل وجود دارد. از پوشهٔ خالی استفاده کنید: ' + path);
      }
    } else writes.push({output, data});
  }
  for (const {output, data} of writes) {
    mkdirSync(dirname(output), {recursive:true});
    writeFileSync(output, data, {flag:'wx'});
  }
  console.log('تعداد فایل‌های بررسی‌شده:', records.length, 'فایل‌های تازه:', writes.length);
}

// path, encoding, SHA-256, original contents
restore([
${table}
]);
`;
}

export type Collection = 'book'|'quick'|'images';
export const bookName='PROJECT-FILES.md';
export const programName=(images=false)=>images?'classic-images.mjs':'classic-door.mjs';
export function collectionBody(files:SourceFile[],mode:Collection) {
  if(mode==='book') return markdown(files);
  return reconstruction(mode==='images'?files.filter(item=>item.meta.image):files);
}

// Split only between lines, so the pieces can be pasted in order without
// changing a single character even on devices with a small clipboard.
export function splitText(text:string) {
  const chunks:string[]=[];
  const limit=112*1024;
  let start=0;
  while(start<text.length) {
    if(text.length-start<=limit){chunks.push(text.slice(start));break;}
    let end=text.lastIndexOf('\n',start+limit-1)+1;
    if(end<=start) end=start+limit;
    chunks.push(text.slice(start,end));
    start=end;
  }
  return chunks;
}
