import {randomBytes} from 'node:crypto';

// A single-use form ticket permits ordinary form posts without JS or cookies.
// Nothing is sent to an external service when this ticket is rendered.
const bucket=globalThis as typeof globalThis & {classicInstallerForms?:Map<string,number>};
const tickets=bucket.classicInstallerForms??=new Map<string,number>();
const lifetime=60*60*1000;
export function issueTicket() {
  const now=Date.now();
  for(const [id,until] of tickets) {
    if(until>now && tickets.size<512) break;
    tickets.delete(id);
  }
  const id=randomBytes(24).toString('hex');
  tickets.set(id,now+lifetime);
  return id;
}
export function takeTicket(id:string|null) {
  if (!id || !/^[a-f\d]{48}$/.test(id)) return false;
  const until=tickets.get(id);
  tickets.delete(id);
  return !!until && until>Date.now();
}
