/** Exercise same-origin navigation drawn by actual pages, never external contact links. */
import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdirSync,writeFileSync} from 'node:fs';
const origin=process.env.REALTY_TEST_ORIGIN||'http://localhost:3000',out=process.env.TEST_OUTPUT||'test-results';
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});const ctx=await b.newContext({viewport:{width:1440,height:960},locale:'vi-VN'}),p=await ctx.newPage();
const urls=new Set(),failed=[],badPhotos=[],pages=['/','/bat-dong-san','/du-an','/tin-tuc','/moi-gioi','/gioi-thieu','/lien-he','/chinh-sach-bao-mat','/yeu-thich','/da-xem','/so-sanh'];let unknownStatus;
try{
 for(const [table,route] of [['projects','/du-an'],['properties','/bat-dong-san'],['articles','/tin-tuc'],['agents','/moi-gioi']]){const r=await ctx.request.get(origin+'/api/'+table+'?limit=1');if(r.ok()){const d=await r.json();if(d.items[0])pages.push(route+'/'+d.items[0].slug);}}
 for(const path of pages){const r=await p.goto(origin+path,{waitUntil:'domcontentloaded'});if(!r?.ok()){failed.push(path);continue;}
 const links=await p.locator('a[href]').evaluateAll(a=>a.map(x=>x.href));for(const raw of links){const u=new URL(raw);if(u.origin!==new URL(origin).origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/_next'))continue;u.hash='';urls.add(u.pathname+u.search);}
 for(const val of await p.locator('img[src]').evaluateAll(els=>els.map(x=>x.getAttribute('src')).filter(Boolean))){const u=new URL(val,origin);if(u.origin===new URL(origin).origin)urls.add(u.pathname+u.search);}
 }
 const paths=[...urls];for(let i=0;i<paths.length;i+=5){await Promise.all(paths.slice(i,i+5).map(async path=>{try{const r=await ctx.request.get(origin+path);if(r.status()>=400)failed.push({path,status:r.status()});}catch(e){failed.push({path,error:e.message})}}));}
 const missing=await p.goto(origin+'/mat-trang-demo-khong-ton-tai',{waitUntil:'domcontentloaded'});unknownStatus=missing?.status();await p.getByText('Không tìm thấy trang này',{exact:true}).first().waitFor();
}finally{await b.close();}
const data={sections:pages.length,uniqueLocalLinksAndImages:urls.size,failures:failed,unknownStatus};mkdirSync(out,{recursive:true});writeFileSync(out+'/internal-links.json',JSON.stringify(data,null,2));console.log('INTERNAL LINKS',JSON.stringify(data));if(failed.length||unknownStatus!==404)process.exitCode=1;
