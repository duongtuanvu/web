/**
 * Runs *only* against two loopback HTTP servers and the local D1/R2 emulator.
 * Supports both ordinary developer machines and CI sandboxes with per-process loopback.
 * pnpm setup:local should already have been run in the same checkout.
 */
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {createWriteStream,mkdirSync} from 'node:fs';
const flags=new Set(process.argv.slice(2)),root=new URL('../',import.meta.url),pids=[];
const out=process.env.TEST_OUTPUT||'test-results';mkdirSync(out,{recursive:true});
const win=process.platform==='win32',pkg=win?'pnpm.cmd':'pnpm';
const env={...process.env,NEXT_TELEMETRY_DISABLED:'1',WRANGLER_SEND_METRICS:'false',NO_PROXY:[process.env.NO_PROXY,'localhost','127.0.0.1','::1'].filter(Boolean).join(','),no_proxy:[process.env.no_proxy,'localhost','127.0.0.1','::1'].filter(Boolean).join(','),REALTY_TEST_ORIGIN:'http://localhost:3000'};
const start=(name,cmd,args)=>{const log=createWriteStream(out+'/'+name+'.log'),p=spawn(cmd,args,{cwd:root,env,detached:!win,shell:win,stdio:['ignore','pipe','pipe']});pids.push(p);p.stdout.pipe(log,{end:false});p.stderr.pipe(log,{end:false});p.on('exit',()=>log.end());return p;};
const run=(cmd,args)=>new Promise((res,rej)=>{const p=spawn(cmd,args,{cwd:root,env,stdio:'inherit',shell:win});p.on('error',rej);p.on('exit',c=>c===0?res():rej(Error(cmd+' '+args.join(' ')+' exited '+c)));});
async function wait(url,p,name,timeout=180000){const end=Date.now()+timeout;while(Date.now()<end){if(p.exitCode!==null)throw Error(name+' exited; see '+out+'/'+name+'.log');try{const r=await fetch(url,{signal:AbortSignal.timeout(6500)});if(r.ok){await r.arrayBuffer();return;}}catch{} await sleep(750);}throw Error('Timeout '+url+'; see '+out+'/'+name+'.log');}
function stop(){for(const p of pids.reverse()){try{if(win)spawn('taskkill',['/pid',String(p.pid),'/t','/f']);else process.kill(-p.pid,'SIGTERM');}catch{}}}
process.once('SIGINT',()=>{stop();process.exit(130);});process.once('SIGTERM',()=>{stop();process.exit(143);});
try{
 const api=start('worker',pkg,['--filter','@realty/api','exec','wrangler','dev','--local','--ip','127.0.0.1','--port','8787','--inspector-port','9244']);await wait('http://127.0.0.1:8787/api/settings',api,'worker');
 const task=flags.has('--workers')?'preview:cloudflare':flags.has('--dev')?'dev':'start';
 const web=start('web',pkg,['--filter','@realty/web',task]);await wait('http://localhost:3000/api/settings',web,'web');
 if(flags.has('--workers')){await run(process.execPath,['tests/worker-compat.mjs']);}
 else {
  let failed=false;
  const suites=flags.has('--links')?['tests/internal-links.mjs']:flags.has('--journeys')?['tests/journey.mjs','apps/web/tests/map.mjs']:['tests/smoke.mjs','tests/journey.mjs','apps/web/tests/map.mjs','tests/public-flows.mjs','tests/internal-links.mjs'];
  for(const s of suites){try{await run(process.execPath,[s]);}catch(e){failed=true;console.error(e.message);}}
  if(failed)process.exitCode=1;
 }
}finally{stop();}
