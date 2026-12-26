import {messagePath,type InstallerMessage} from './message';

function safe(text:string){
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}

// Fallback for a browser that cannot hydrate the app or open an iframe dialog.
// This document never contacts a relay, downloads a file or opens another tab.
export function paperResponse(headers:Record<string,string>,data:InstallerMessage|null,note='',status=200){
  const title=data?'پیام نصب آماده است':status===200?'وضعیت انتقال':'پیام ساخته نشد';
  const content=data?`<p>این متن را فقط در گفت‌وگوی خصوصی با پشتیبان هاست کپی کنید. خودتان لینک را باز نکنید. مهلت شروع دریافت تا ساعت <strong>${safe(data.until)}</strong> به وقت ایران است.</p>
    <label for="message">متن برای پشتیبانی هاست</label>
    <textarea id="message" readonly rows="13" dir="rtl" spellcheck="false">${safe(data.message)}</textarea>
    <p>برای کپی، متن را نگه دارید و «انتخاب همه» و بعد «کپی» را بزنید. در رایانه از کلیدهای <bdi>Ctrl+A</bdi> و <bdi>Ctrl+C</bdi> استفاده کنید.</p>
    <p>کلید مدیر داخل پیام نیست. بعد از نصب، آن را در پوشهٔ خصوصی هاست، فایل <bdi dir="ltr">private/owner-key.txt</bdi> بخوانید.</p>
    <form method="post" action="${messagePath}"><input type="hidden" name="action" value="cancel"><input type="hidden" name="id" value="${safe(data.id)}"><button type="submit">لغو انتقال</button></form>`:
    `<p role="status">${safe(note)}</p>`;
  return new Response(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>${title} | کلاسیک درب</title><style>
  *{box-sizing:border-box}body{margin:0;background:linear-gradient(145deg,#302012,#110d09 60%);color:#efe2cc;min-height:100svh;padding:24px 15px;font:15px/2.05 Tahoma,Arial,sans-serif}main{margin:auto;max-width:650px;padding:clamp(16px,4vw,35px);background:#201812;border:1px solid #7f633b;border-radius:20px}h1{font-size:23px;line-height:1.8;margin:6px 0 10px;color:#ffdc81}p{overflow-wrap:anywhere}strong,label{color:#ffdb82}textarea{display:block;resize:vertical;font:16px/1.95 Tahoma,sans-serif;width:100%;margin:7px 0;padding:14px;color:#faf5ed;background:#120f0d;border:1px solid #866837;border-radius:13px;overflow-wrap:anywhere;user-select:all}button,a{display:block;text-align:center;font:inherit;font-weight:700;cursor:pointer;border-radius:12px;width:100%;padding:9px;margin-top:14px}button{color:#fae4bc;border:1px solid #87663c;background:#271c12}a{background:#ffcf6e;color:#211608;text-decoration:none}bdi{unicode-bidi:isolate}</style></head>
  <body><main><strong>کلاسیک درب</strong><h1>${title}</h1>${content}<a href="/delivery">بازگشت به صفحهٔ تحویل</a></main></body></html>`,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; base-uri 'none'; form-action 'self'; style-src 'unsafe-inline'"}});
}
