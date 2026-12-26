import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getSnapshot } from '../src/app/delivery/source/catalog';
import { bookName, collectionBody, programName } from '../src/app/delivery/source/text';

async function exportText() {
  const snapshot=await getSnapshot();
  if (!snapshot) throw Error('Source release unavailable');
  const {files}=snapshot;
  for(const kind of ['book','quick','images'] as const) {
    const name=kind==='book'?bookName:programName(kind==='images')+'.txt';
    const text=collectionBody(files,kind);
    await writeFile(join(process.cwd(),'downloads',name),text,'utf8');
    console.log(name,Buffer.byteLength(text),'bytes');
  }
  console.log('Published file count:',files.length,'images:',files.filter(f=>f.meta.image).length);
}
exportText().catch(()=>{console.error('Source export did not complete. Verify the approved archive first.');process.exitCode=1;});
