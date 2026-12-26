export const consent = 'one-encrypted-copy-via-ppng-v1';
export const sourceConsent = 'source-files-only-one-encrypted-copy-via-ppng-v1';
export const sourceProtectedName = 'classic-door-source-protected.zip';
export const protectedName='classic-door-protected.zip';
export const waitSeconds=5*60;
export type Phase = 'waiting' | 'receiving' | 'sent' | 'cancelled' | 'expired' | 'failed';
export type Transfer = {id:string;url:string;passphrase:string;size:number};
export type Report = {phase:Phase;secondsLeft:number};
export const isPending=(phase:Phase)=>phase==='waiting'||phase==='receiving';
