// Run on Linux x64 from a checkout with locked dependencies already installed.
// Build the customer tree in a clean temporary directory, never from .next in
// the workspace. Do not place the release archives inside the public folder.
import { cp, copyFile, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

const project = resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out = join(project,'downloads');
const stage = await mkdtemp(join(tmpdir(),'classic-door-export-'));
const source = join(stage,'classic-door-source');
const host = join(stage,'classic-door');
const runtime = join(host,'runtime');
const text = p=>readFile(p,'utf8');
const files = {};
const baseEnvironment = {
  PATH:process.env.PATH, HOME:process.env.HOME, LANG:'C.UTF-8', NEXT_TELEMETRY_DISABLED:'1',
  NODE_ENV:'production', CLASSIC_BUILD_STANDALONE:'1', CLASSIC_PREVIEW_LANDING:'store',
  // All SQL-backed routes are dynamic. No live connection is used to compile.
  DATABASE_URL:'postgresql://127.0.0.1:1/compile_only',
};
async function copy(from, to, options={}) {
  await mkdir(dirname(to),{recursive:true});
  await cp(from, to, {recursive:true, dereference:true, ...options});
}
const copyProject = (dest, path, newPath=path) => copy(join(project,path),join(dest,newPath));
function run(cmd,args,cwd) {
  const result = spawnSync(cmd,args,{cwd,env:baseEnvironment,stdio:'inherit'});
  if (result.error || result.status !== 0) throw result.error || Error(`${cmd} failed: ${result.status}`);
}
async function record(id,filename) {
  const buffer=await readFile(join(stage, filename));
  files[id] = {filename, bytes:buffer.length, sha256:createHash('sha256').update(buffer).digest('hex')};
}
async function verifyTree(folder) {
  for (const path of await readdir(folder,{recursive:true})) {
    const name=basename(path);
    if (/^(?:\.env(?:\..*)?|\.npmrc|host\.env|server\.env|owner-key\.txt|drizzle\.config\.json|\.git|\.gitconfig|private|downloads|previews)$/.test(name) || /\.(?:pem|key|pfx|dump|log)$/i.test(name)) {
      throw Error(`Private or preview file in release: ${path}`);
    }
    const full = join(folder,path);
    if (!path.includes('node_modules/') && /\.(?:js|cjs|json|tsx?|html|mjs)$/.test(path) && (await stat(full)).isFile()) {
      const body=await text(full);
      const liveWorkspace = /postgres(?:ql)?:\/\/postgres:|127\.0\.0\.1:5432\/app_db|[a-z\d-]+\.e2b\.app|\/tmp\/classic-door-export-.*?\.env\.local.{0,20}postgresql:/i;
      if (liveWorkspace.test(body) || (folder === host && body.includes('compile_only'))) throw Error(`Local workspace value in ${path}`);
    }
  }
}
async function archive(id, folder) {
  await verifyTree(folder);
  const filename = `classic-door-${id}.zip`;
  run('zip',['-q','-X','-6','-r',filename,basename(folder)],stage);
  run('unzip',['-tqq',filename],stage);
  await record(id,filename);
}
async function makeGuide() {
  const font='node_modules/@fontsource-variable/vazirmatn';
  const woff=await readFile(join(project,font,'files/vazirmatn-arabic-wght-normal.woff2'));
  const fonts=`/* ${await text(join(project,font,'LICENSE'))} */\n@font-face{font-family:'Vazirmatn Variable';font-style:normal;font-weight:100 900;src:url(data:font/woff2;base64,${woff.toString('base64')}) format('woff2')}`;
  const logo=(await readFile(join(project,'public/emblem.svg'))).toString('base64');
  const template=await text(join(project,'deploy/guide.html'));
  await writeFile(join(stage,'START-HERE.html'),template.replace('/*__FONTS__*/',()=>fonts).replace('__LOGO__',`data:image/svg+xml;base64,${logo}`));
  await record('guide','START-HERE.html');
}
async function sourceFiles() {
  const paths=['package.json','package-lock.json','tsconfig.json','next.config.ts','postcss.config.mjs','eslint.config.mjs',
    'MANAGEMENT.md','deploy/migrations','deploy/guide.html','deploy/launcher.cjs','deploy/production.ts',
    'deploy/initialize.ts','deploy/bootstrap.ts','deploy/drizzle.config.ts','deploy/host.env.example',
    'deploy/compose.yaml','deploy/Caddyfile','deploy/install.sh','deploy/backup.sh','scripts/package-host.mjs'];
  for(const file of paths) await copyProject(source,file);
  await copyProject(source,'deploy/drizzle.config.ts','drizzle.config.ts');
  await copyProject(source,'public/emblem.svg');
  for(const image of ['entrance.jpg','entry-wide.webp','ivory.webp','line.webp','onyx.webp','royal.webp','showroom.jpg']) await copyProject(source,'public/images/'+image);
  const from=join(project,'src');
  await copy(from,join(source,'src'),{filter:entry=>{
    const path=relative(from,entry).split(sep).join('/');
    if (path==='workspace.ts' || path==='app/delivery' || path.startsWith('app/delivery/')) return false;
    return !basename(entry).includes('.') || /\.(?:tsx?|css)$/.test(entry);
  }});
  await copyProject(source,'deploy/production.ts','src/workspace.ts');
  await copyFile(join(stage,'START-HERE.html'),join(source,'START-HERE.html'));
  await writeFile(join(source,'.gitignore'),['node_modules/','.next/','downloads/','private/','host.env','.env*','*.tsbuildinfo','*.log','*.dump',''].join('\n'));
  await archive('source',source);
}
async function compiledFiles() {
  // Local copy for a hermetic build: the source archive above contains no dependencies.
  run('cp',['-a',join(project,'node_modules'),join(source,'node_modules')],stage);
  run(process.execPath,['node_modules/next/dist/bin/next','build'],source);
  const standalone=join(source,'.next/standalone');
  await copy(standalone,runtime,{filter:entry=>{
    const path=relative(standalone,entry).split(sep).join('/');
    if (/^\.env(\.|$)/.test(basename(entry))) return false;
    if (/^node_modules\/@img\/sharp-(?:libvips-)?linuxmusl-/.test(path)) return false;
    return !path.endsWith('.map') && path!=='.next/cache';
  }});
  await copy(join(source,'.next/static'),join(runtime,'.next/static'));
  await copy(join(source,'public'),join(runtime,'public'));
  await copyProject(host,'deploy/launcher.cjs','app.js');
  await copyProject(host,'deploy/migrations','migrations');
  for (const name of ['install.sh','backup.sh','Caddyfile','compose.yaml','host.env.example']) await copyProject(host,'deploy/'+name,name);
  await copyProject(host,'MANAGEMENT.md');
  await copyFile(join(stage,'START-HERE.html'),join(host,'START-HERE.html'));
  await build({absWorkingDir:source,entryPoints:['deploy/bootstrap.ts'],outfile:join(host,'bootstrap.cjs'),bundle:true,
    platform:'node',format:'cjs',target:'node22',external:['pg-native'],minify:true,legalComments:'inline',charset:'utf8'});
  const licenses=[];
  for(const lib of ['react','react-dom','@fontsource-variable/estedad','@fontsource-variable/vazirmatn','lucide-react','tailwindcss','next','pg','drizzle-orm','sharp','otpauth','qrcode.react']){
    const location=join(project,'node_modules',lib);
    const found=(await readdir(location)).find(name=>/^licen[sc]e(\.(md|txt))?$/i.test(name));
    if (found) licenses.push(`${lib}\n${await text(join(location,found))}`);
  }
  await writeFile(join(host,'LICENSES.txt'),licenses.join('\n\n'));
  await archive('host',host);
}
try {
  if(process.platform!=='linux'||process.arch!=='x64') throw Error('Use a Linux x64 release builder.');
  await makeGuide();
  await sourceFiles();
  await compiledFiles();
  await mkdir(out,{recursive:true});
  for (const item of Object.values(files)) await copyFile(join(stage,item.filename),join(out,item.filename));
  await writeFile(join(out,'manifest.json'),JSON.stringify(files,null,2)+'\n');
  console.log('ZIP integrity checks passed:',Object.values(files).map(item=>[item.filename,item.bytes]));
} finally {
  await rm(stage,{recursive:true,force:true});
}
