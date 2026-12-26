import { createElement } from 'react';

export function pathInFile() {
  if (location.hash === '#models') return '/';
  return location.hash.startsWith('#/') ? location.hash.slice(1) : '';
}
export function usePathname() { return pathInFile().split('?')[0] || '/'; }
export default function Link({href, ...props}) {
  return createElement('a',{...props,href:`#${href}`});
}
export function redirect(href) { location.hash = href; }
