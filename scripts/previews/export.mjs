// From the project root: node scripts/previews/export.mjs
// With --covers, add a static fallback for document readers that disable JavaScript.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { build, transform } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { UserRound, ShieldCheck, RotateCcw, Download, ArrowRight } from 'lucide-react';

const root = dirname(fileURLToPath(import.meta.url));
const file = name => resolve(root,name);
const text = path => readFile(path,'utf8');
const resources = ['emblem.svg', 'images/entrance.jpg','images/entry-wide.webp', 'images/showroom.jpg', 'images/ivory.webp', 'images/line.webp','images/royal.webp', 'images/onyx.webp'];
const photos = {};
for (const name of resources) {
  const mime = name.endsWith('svg')?'svg+xml':name.endsWith('jpg')?'jpeg':'webp';
  photos[`/${name}`] = `data:image/${mime};base64,${(await readFile('public/'+name)).toString('base64')}`;
}
let fonts = '';
for (const face of ['vazirmatn','estedad']) {
  const dir = `node_modules/@fontsource-variable/${face}`;
  const source = await text(dir+'/index.css');
  for(const block of source.match(/@font-face\s*\{[^}]+\}/g) || []) {
    const item = block.match(/url\(\.\/(files\/[^)]+-(?:arabic|latin)-wght-normal\.woff2)\)/);
    if (item) fonts += block.replace(item[0], `url(data:font/woff2;base64,${(await readFile(dir+'/'+item[1])).toString('base64')})`);
  }
}
if (!fonts.includes('Estedad Variable') || !fonts.includes('Vazirmatn Variable')) throw Error('Local fonts missing');
const licenses = (await Promise.all(['react','react-dom','scheduler','lucide-react','@fontsource-variable/estedad','@fontsource-variable/vazirmatn','tailwindcss'].map(async name=>name+'\n'+await text(`node_modules/${name}/LICENSE`)))).join('\n').replaceAll('--','—');
const aliases = new Map([
  ['next/link','navigation.mjs'],['next/navigation','navigation.mjs'],['standalone/jsx-runtime','local-jsx.mjs'],['standalone','local-jsx.mjs'],
  ['@/lib/client','model.mjs'],['@/lib/server/content','model.mjs'],['@/lib/server/identity','model.mjs'],
  ['@/components/member','accounts.jsx'],['../member','accounts.jsx'],['./security','accounts.jsx'],
]);
const sandbox = {
  name:'isolated-preview',
  setup(builder) {
    builder.onResolve({filter:/.*/}, args=>{
      if (aliases.has(args.path)) return {path:file(aliases.get(args.path))};
      if (/^@\/(?:lib\/server|db)/.test(args.path)) throw Error('Server dependencies are not allowed in a preview');
    });
    // Change only the copy and opening tab in the exported render, never the live components.
    builder.onLoad({filter:/src\/components\/(?:office\/(?:office|editor)|survey)\.tsx$/}, async args=>{
      let source=await text(args.path);
      if (args.path.endsWith('/office.tsx')) {
        source = `import {session as fixture} from '@/lib/client';\n` + source
          .replace('useState<Tab>("inbox")','useState<Tab>("website")')
          .replace('useState<Account|null>(null)','useState<Account|null>(fixture.profile)')
          .replaceAll('<Logout url="/api/manage/auth" destination="/daftar-kd"/>','<Logout/>')
          .replace('تغییرات ذخیره و در سایت منتشر شد.','تغییرات فقط در این پیش‌نمایش اعمال شد.')
          .replace('تغییرات منتشرنشده دارید.','تغییرات ذخیره‌نشده دارید.');
      }
      return {loader:'tsx',contents:source.replaceAll('ذخیره و انتشار تغییرات','ذخیره تغییرات در نمونه').replaceAll('ذخیره و انتشار فایل','اعمال فایل در نمونه').replaceAll('ذخیره و انتشار','ذخیره در نمونه').replace('نظر شما ثبت شد.','نظر شما در نمونه ثبت شد.').replace('از وقتی که برای بهتر شدن خدمات ما گذاشتید سپاسگزاریم.','در این پیش‌نمایش، دیدگاه شما برای سایت ارسال نمی‌شود.')};
    });
  },
};
async function bundle(office) {
  const entry = office ? `import {Office} from '@/components/office/office'; import {simulate} from './office-data.mjs'; import {useDemoDesk} from './model.mjs'; useDemoDesk(simulate); start(Office);` : `start();`;
  const result = await build({
    stdin:{contents:`import {start} from './pages.jsx';${entry}`, resolveDir:root,loader:'jsx'},
    bundle:true, minify:true, write:false, platform:'browser',format:'iife',target:['es2020'],charset:'utf8',
    legalComments:'inline',metafile:true,jsx:'automatic',jsxImportSource:'standalone',loader:{'.css':'empty'},
    define:{'process.env.NODE_ENV':'"production"'},plugins:[sandbox],
  });
  if(Object.keys(result.metafile.inputs).some(name=>/src\/(?:db|lib\/server|lib\/client|app\/api)/.test(name))) throw Error('Unwanted dependency in preview');
  const script = result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script').replace(/\r\n?/g,'\n');
  if(script.includes('/daftar-kd') || script.includes('fetch(') || script.includes('DATABASE_URL') || script.includes('XMLHttpRequest')) throw Error('Unexpected network or office dependency');
  if (!office && script.includes('مدیریت محصولات')) throw Error('Admin code in storefront');
  return script;
}
async function styles(office) {
  const paths=['node_modules/tailwindcss/preflight.css','src/app/shop.css','src/app/home.css','src/app/catalog.css','src/app/globals.css','src/app/forms.css','src/app/information.css','src/components/chat.css'];
  if (office) paths.push('src/app/daftar-kd/office.css');
  paths.push(file('role.css'));
  const css=(await Promise.all(paths.map(text))).join('\n').replace(/@import\s+[^;]*;/g,'');
  return fonts+(await transform(css,{loader:'css',minify:true,charset:'utf8'})).code;
}
const icon = (el,size=16)=>renderToStaticMarkup(createElement(el,{size,'aria-hidden':true,strokeWidth:1.9}));
async function exportView({office,role,name},browser) {
  const [script,css]=await Promise.all([bundle(office),styles(office)]);
  const hash=createHash('sha256').update(script,'utf8').digest('base64');
  const html=`<!doctype html><html dir="rtl" lang="fa"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; object-src 'none';">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#17110b"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer">
<title>${role} | کلاسیک درب</title><link rel="icon" href="${photos['/emblem.svg']}"><style id="preview-styles">${css}</style></head>
<body><header class="preview-strip">
<h1>${icon(office?ShieldCheck:UserRound,23)}<span>${role}</span></h1>
<p class="large-note">پیش‌نمایش تعاملی کلاسیک درب · تغییرات در سایت اصلی ثبت نمی‌شوند.</p><p class="small-note">نسخهٔ نمایشی</p>
<div class="strip-actions">
${office?`<a id="return" href="#office" hidden>${icon(ArrowRight)}بازگشت به پنل</a>`:''}
<button type="button" id="reset" title="شروع دوباره" aria-label="شروع دوباره">${icon(RotateCcw,17)}</button>
<a id="download" href="/previews/${name}.html?download=1" download="${role}.html">${icon(Download)}دانلود فایل</a>
</div></header>
<div id="panel" hidden></div><div id="storefront"></div><!-- fallback -->
<template id="preview-licenses"><!-- ${licenses} --></template>
<script type="application/json" id="photos">${JSON.stringify(photos)}</script><script id="preview-script">${script}</script>
</body></html>`;
  let fallback='<noscript><div class="static-view"><p>برای مشاهدهٔ بخش‌ها این فایل را در مرورگر باز کنید.</p></div></noscript>';
  if(browser) {
    const page = await browser.newPage({offline:true});
    const issues=[];
    page.on('pageerror',err=>issues.push(err.message));
    page.on('request',req=>{if (/^https?:/.test(req.url())) issues.push('External request: '+req.url().slice(0,80));});
    page.on('console',m=>{if (m.type()==='error') issues.push(m.text().slice(0,230));});
    await page.setContent(html);
    const ready=office?'.settings-pictures':'.hero-art';
    await page.waitForSelector(ready,{timeout:6000}).catch(e=>{throw Error([e.message,...issues].join(' '))});
    await page.evaluate(async()=>{await document.fonts.ready;document.querySelector('.preview-strip').hidden=true;document.documentElement.style.setProperty('--strip','0px');});
    const images=[];
    for (const [width,height] of [[1280,850],[440,900]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
      await page.waitForTimeout(90);
      images.push((await page.screenshot({type:'jpeg',quality:85,fullPage:true})).toString('base64'));
    }
    await page.close();
    if(issues.length) throw Error(issues.join('; '));
    fallback=`<noscript><style>#reset{display:none}</style><div class="static-view"><p>برای استفاده از دکمه‌ها، فایل را در مرورگر باز کنید.</p><picture><source media="(max-width:700px)" srcset="data:image/jpeg;base64,${images[1]}"><img src="data:image/jpeg;base64,${images[0]}" alt="نمای ${role} کلاسیک درب"></picture></div></noscript>`;
  }
  const documentText=html.replace('<!-- fallback -->',()=>fallback);
  const dest=resolve('public/previews',name+'.html');
  await writeFile(dest,documentText);
  console.log(role,name+'.html',Math.round(Buffer.byteLength(documentText)/1024)+' KiB');
}
await mkdir('public/previews',{recursive:true});
const browser=process.argv.includes('--covers') ? await createRequire(import.meta.url)('playwright').chromium.launch({args:['--no-sandbox']}) : null;
try {
  if (!process.argv.includes('--admin-only')) await exportView({office:false,role:'مشتری',name:'customer'},browser);
  await exportView({office:true,role:'ادمین',name:'admin'},browser);
} finally {await browser?.close();}
