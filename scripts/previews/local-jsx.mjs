import { jsx as render, jsxs as many, Fragment } from 'react/jsx-runtime';
import { picture } from './model.mjs';

// All asset paths in a preview resolve to embedded photos, never to the site.
function local(make) {
  return (tag, attrs, key) => {
    if (tag === 'img' && attrs.src) attrs = {...attrs, src:picture(attrs.src)};
    if (tag === 'a' && typeof attrs.href === 'string') {
      const url = attrs.href;
      if (url.startsWith('/api/media/')) {
        attrs = {...attrs, href:picture(url), target:undefined, download:'تصویر'};
      } else if (url.startsWith('/')) {
        attrs = {...attrs,href:`#${url}`,target:undefined};
      } else if (url.startsWith('tel:') && url.includes('•')) {
        tag = 'span'; attrs={...attrs,href:undefined};
      }
    }
    return make(tag,attrs,key);
  };
}
export const jsx = local(render);
export const jsxs = local(many);
export {Fragment};
export {createElement} from 'react';
