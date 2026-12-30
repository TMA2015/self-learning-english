// Test-only transport latency around the real local runtime. No fake tokens/results.
export * from '../../infrastructure/browser/client-services';
import {foundationRequest as actual} from '../../infrastructure/browser/client-services';
type Timing={startDelay:number;completeDelay:number;draftDelay:number;events:{kind:string;at:number;id?:string}[]};
const timing=()=>((window as any).__firstPlayTiming as Timing);
const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms));
export async function foundationRequest<T=any>(url:string,body?:unknown):Promise<T>{
 const b=body as any,t=timing();
 const kind=b?.action==='play'?(b.token===undefined?'start':'complete'):b?.action==='draft'?'draft':'';
 if(t&&kind){
  t.events.push({kind:kind+'-request',at:performance.now(),id:b.id});
  const delay=kind==='start'?t.startDelay:kind==='complete'?t.completeDelay:t.draftDelay;
  if(delay)await wait(delay);
  try{const result=await actual<T>(url,body);t.events.push({kind:kind+'-ack',at:performance.now(),id:b.id});return result}
  catch(e){t.events.push({kind:kind+'-reject',at:performance.now(),id:b.id});throw e}
 }
 return actual<T>(url,body);
}
