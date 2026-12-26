import { createRoot } from 'react-dom/client';
import { pathInFile } from './navigation.mjs';
import { picture, session } from './model.mjs';
import { Header, Footer, HelpLink } from '@/components/shell';
import Home from '@/app/(store)/page';
import About from '@/app/(store)/about/page';
import Contact from '@/app/(store)/contact/page';
import Survey from '@/app/(store)/survey/page';
import Products from '@/app/(store)/products/page';
import Support from '@/app/(store)/support/page';
import Login from '@/app/(store)/login/page';
import Register from '@/app/(store)/register/page';
import Account from '@/app/(store)/account/page';

const views = new Map([['/',Home],['/products',Products],['/about',About],['/contact',Contact],['/survey',Survey],['/support',Support],['/register',Register],['/login',Login],['/account',Account]]);

// Snapshot only the static, bundled parts before React renders any editable data.
// No host URL, runtime scripts, cookies, user input or follow-up request is needed.
function prepareDownload() {
  const download = document.getElementById('download');
  if (location.protocol === 'file:') {
    download.hidden = true;
    return;
  }
  const pieces = selector => Array.from(document.querySelectorAll(selector), el => el.outerHTML).join('\n');
  const file = new Blob([
    '<!doctype html><html dir="rtl" lang="fa"><head><meta charset="utf-8">',
    pieces('head > meta[http-equiv="Content-Security-Policy"], head > meta[name="viewport"], head > meta[name="referrer"], head > meta[name="theme-color"], head > meta[name="robots"], head > title, head > link[rel="icon"][href^="data:"], #preview-styles'),
    '</head><body>', pieces('body > .preview-strip'),
    '<div id="panel" hidden></div><div id="storefront"></div>',
    pieces('body > noscript, #preview-licenses, #photos, #preview-script'),
    '</body></html>',
  ], {type:'text/html;charset=utf-8'});
  download.href = URL.createObjectURL(file);
}

export function start(Desk) {
  prepareDownload();
  const panel=document.getElementById('panel');
  const container=document.getElementById('storefront');
  const returnButton=document.getElementById('return');
  const root=createRoot(container);
  let version=0;
  if (Desk) createRoot(panel).render(<Desk initial={session.store} username="مدیر نمونه" factorEnabled={false}/>);
  document.getElementById('reset').addEventListener('click',()=>{
    if(location.hash) history.replaceState(null,'',location.href.split('#')[0]);
    location.reload();
  });
  async function openPage() {
    const turn=++version;
    const full=pathInFile();
    const desk=Boolean(Desk && !full);
    panel.hidden=!desk;
    container.hidden=desk;
    if (returnButton) returnButton.hidden=desk;
    if (location.hash!=='#models') window.scrollTo({top:0,behavior:'instant'});
    if (desk) {root.render(null);return;}
    const [route,query]=(full||'/').split('?');
    const page=views.get(route) || Home;
    if(route==='/account' && !session.member){ location.hash='/login';return; }
    if((route==='/login'||route==='/register')&&session.member){location.hash='/account';return;}
    const content=await page({searchParams:Promise.resolve(Object.fromEntries(new URLSearchParams(query)))});
    if(turn!==version) return;
    const {settings}=session.store;
    root.render(<div className="site" style={{'--backdrop':`url("${picture(settings.background)}")`}}>
      <Header settings={settings} member={session.member?.firstName || ''}/>
      <main id="page" key={full}>{content}</main>
      <Footer settings={settings}/><HelpLink/>
    </div>);
    if (location.hash==='#models') requestAnimationFrame(()=>document.getElementById('models')?.scrollIntoView());
  }
  window.addEventListener('hashchange',openPage);
  openPage();
}
