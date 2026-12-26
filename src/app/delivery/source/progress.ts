"use client";

import {useCallback, useSyncExternalStore} from 'react';

// Progress is only a set of file indices. No source text, credentials, or
// GitHub account information is written into browser storage or sent anywhere.
const empty:number[]=[];
let progress:number[]|undefined;
let lastKey='';
const subscribers=new Set<()=>void>();
function subscribe(callback:()=>void) {
  subscribers.add(callback);
  return ()=>{subscribers.delete(callback);};
}
function load(key:string) {
  if(progress && key===lastKey)return progress;
  lastKey=key;
  try {
    const values=JSON.parse(localStorage.getItem(key) || '[]');
    progress=Array.isArray(values)?Array.from(new Set(values.filter(id=>Number.isInteger(id)&&id>0))):[];
  } catch {progress=[];}
  return progress;
}
function save(key:string, values:number[]) {
  lastKey=key;progress=values;
  try {localStorage.setItem(key,JSON.stringify(values));}catch { /* Session-only in private frames. */ }
  subscribers.forEach(update=>update());
}
export function useCopied(revision:string) {
  const key=`classic.copy.${revision}`;
  const current=useSyncExternalStore(subscribe,()=>load(key),()=>empty);
  const mark=useCallback((id:number,done:boolean)=>{
    const before=load(key);
    if(done !== before.includes(id)) save(key,done?[...before,id]:before.filter(n=>n!==id));
  },[key]);
  return {current,mark,reset:()=>save(key,[])};
}

