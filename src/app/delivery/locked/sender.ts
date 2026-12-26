import {randomBytes} from 'node:crypto';
import {request as httpsRequest} from 'node:https';
import {isPending,protectedName,sourceProtectedName,waitSeconds,type Phase,type Report} from './protocol';

// A channel is only opened by the explicit consent POST in the workspace.
// Never accept a host, a path or upload data from a visitor. Only an encrypted
// ZIP enters this function. The relay is never given any password or cookie.
const base='https://ppng.io/';
const maxTransferMs=15*60*1000;
const maxWaitingMs=waitSeconds*1000;
const retainReportMs=10*60*1000;
const timeoutMs=15000;

type Job = { phase:Phase; until:number; cancel:()=>void };
const holder=globalThis as typeof globalThis & {classicTransfers?: Map<string,Job>};
const jobs=holder.classicTransfers ??= new Map<string,Job>();

export function report(id:string, stop=false):Report {
  const job=jobs.get(id);
  if (!job) return {phase:'expired',secondsLeft:0};
  if (stop && isPending(job.phase)) job.cancel();
  return {phase:job.phase,secondsLeft: Math.max(0,Math.ceil((job.until-Date.now())/1000))};
}
export function available() {
  return Array.from(jobs.values()).filter(job=>isPending(job.phase)).length < 3;
}

export async function connect(encrypted:Buffer, signal:AbortSignal, purpose:'owner'|'installer'|'source'='owner') {
  signal.throwIfAborted();
  if(!available()) throw new Error('busy');
  const id=randomBytes(24).toString('hex');
  const filename=purpose==='installer'?'classic-door-installer.zip':purpose==='source'?sourceProtectedName:protectedName;
  const url=base+randomBytes(24).toString('base64url')+'/'+filename;
  const job:Job={phase:'waiting',until:0,cancel:()=>{}};
  let ready=false;
  let finished=false;
  let responseText='';
  let payload:Buffer | null=encrypted;
  let indicateReady!: (success:boolean)=>void;
  let indicateClosed!: ()=>void;
  const opened=new Promise<boolean>(resolve=>{indicateReady=resolve;});
  const closed=new Promise<void>(resolve=>{indicateClosed=resolve;});

  const connection=httpsRequest(url,{
    method:'POST',agent:false,
    headers:{
      'Content-Type':'application/zip',
      'Content-Length':encrypted.byteLength,
      'Content-Disposition':`attachment; filename="${filename}"`,
      'Cache-Control':'no-store',
    },
  });
  let timer=setTimeout(()=>finish('failed'),timeoutMs);
  const cancel=()=>finish('cancelled');
  function finish(phase:Phase) {
    if(finished) return;
    finished=true;
    payload=null;
    clearTimeout(timer);
    signal.removeEventListener('abort',cancel);
    job.phase=phase;
    job.until=0;
    job.cancel=()=>{};
    if (!ready) {
      jobs.delete(id);
      indicateReady(false);
    } else setTimeout(()=>jobs.delete(id),retainReportMs).unref();
    if(!connection.destroyed) connection.destroy();
    indicateClosed();
  }
  function deadline(ms:number) {
    clearTimeout(timer);
    job.until=Date.now()+ms;
    timer=setTimeout(()=>finish(job.phase==='waiting'?'expired':'failed'),ms);
    timer.unref();
  }
  jobs.set(id,job);
  job.cancel=cancel;
  signal.addEventListener('abort',cancel,{once:true});
  connection.on('error',()=>finish('failed'));
  connection.once('response',res=>{
    if (res.statusCode!==200) {res.resume();finish('failed');return;}
    res.on('error',()=>finish('failed'));
    res.on('aborted',()=>finish('failed'));
    res.setEncoding('utf8');
    res.on('data',(chunk:string)=>{
      if(finished) return;
      responseText+=chunk;
      if(responseText.length>4096 || responseText.includes('[ERROR]') || responseText.includes('aborted')) {
        finish('failed');return;
      }
      if (!ready && responseText.includes('Waiting for 1 receiver')) {
        ready=true;
        deadline(maxWaitingMs);
        indicateReady(true);
      }
      // Wait for one receiver, then send the body. A cancelled or unused link
      // transmits no archive bytes; only a fresh random path was registered.
      if (ready && payload && responseText.includes('Start sending to 1 receiver')) {
        job.phase='receiving';
        deadline(maxTransferMs);
        connection.end(payload);
        payload=null;
      }
    });
    res.once('end',()=>finish(job.phase==='receiving' && responseText.includes('Sent successfully') && responseText.includes('received successfully') ? 'sent':'failed'));
    res.once('close',()=>{if(!res.complete) finish('failed');});
  });
  connection.once('close',()=>{if(!finished)finish('failed');});
  connection.flushHeaders();
  const ok=await opened;
  // The opening request ends now. The channel is independently cancellable
  // by its own unguessable control ID, or by the bounded deadline.
  signal.removeEventListener('abort',cancel);
  if(!ok || finished) throw new Error('offline');
  return {id,url,closed};
}
