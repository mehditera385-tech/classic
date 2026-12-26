import hljs from 'highlight.js/lib/core';
import ts from 'highlight.js/lib/languages/typescript';
import js from 'highlight.js/lib/languages/javascript';
import html from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import json from 'highlight.js/lib/languages/json';
import yaml from 'highlight.js/lib/languages/yaml';
import bash from 'highlight.js/lib/languages/bash';
import sql from 'highlight.js/lib/languages/sql';
import md from 'highlight.js/lib/languages/markdown';
import ini from 'highlight.js/lib/languages/ini';

const code=hljs.newInstance();
for (const [name,grammar] of Object.entries({xml:html,typescript:ts,javascript:js,css,json,yaml,bash,sql,markdown:md,ini})) {
  code.registerLanguage(name,grammar);
}

// Only use Highlight.js output for trusted, allowlisted code. Very large files
// remain fully rendered as plain escaped text to keep scrolling inexpensive.
export function colorize(text:string,syntax:string) {
  if(text.length>60000) return null;
  const language=syntax==='tsx'?'typescript':syntax==='html'?'xml':syntax;
  if(!code.getLanguage(language)) return null;
  try {
    const highlighted=code.highlight(text,{language,ignoreIllegals:true}).value;
    // Empty, nonselectable markers retain the original line numbers even when a
    // line wraps. All original newlines remain in the code's textContent.
    let n=0;
    return highlighted.replace(/^(?=[\s\S])/gm,()=>`<span aria-hidden="true" class="s-line-tag" data-number="${++n}"></span>`);
  } catch {return null;}
}
