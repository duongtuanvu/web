/** Run against a locally seeded Next + Wrangler. ES module, no third-party tile downloads. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=new URL(process.env.REALTY_TEST_ORIGIN||'http://127.0.0.1:3000');assert.ok(['127.0.0.1','localhost','[::1]'].includes(base.hostname));
const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
 const p=await b.newPage({viewport:{width:375,height:812}});p.setDefaultTimeout(18000);
 const remoteTiles=[];p.on('request',r=>{if(r.url().includes('tile.openstreetmap.org'))remoteTiles.push(r.url())});
 await p.goto(new URL('/bat-dong-san?view=map',base).href);
 await p.locator('.rmap-cluster').first().waitFor();await p.locator('.rmap-cluster').first().click();
 // Two close neighborhoods can remain a cluster after the first expansion.
 for(let attempt=0;attempt<5;attempt++){await p.waitForTimeout(350);if(await p.locator('.rmap-price:visible').count())break;await p.locator('.rmap-cluster').first().click();}
 const price=p.locator('.rmap-price:visible').first();await price.click();const href=await p.locator('.rmap-summary a').getAttribute('href');assert.match(href,/^\/bat-dong-san\//);
 await p.getByRole('button',{name:'Đóng thông tin bất động sản'}).click();
 assert.equal(await p.locator('.rmap-summary').count(),0);await p.locator('.rmap-list-toggle').click();
 assert.ok(await p.locator('.rmap-list li a').count()>=1);assert.equal(remoteTiles.length,0);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
 await p.goto(new URL('/bat-dong-san?city='+encodeURIComponent('Đà Nẵng')+'&view=map',base).href);
 const response=await p.request.get(new URL('/api/properties?city='+encodeURIComponent('Đà Nẵng')+'&limit=100',base).href);assert.ok(response.ok());const data=await response.json();
 assert.ok(data.items.length);await p.getByRole('heading',{name:'Vị trí của '+data.items.length+' bất động sản'}).waitFor();
 await p.getByText('Xem toàn bộ',{exact:true}).waitFor();
 const fallback=await b.newContext({viewport:{width:390,height:844}});await fallback.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...more){if(/^webgl/.test(name))return null;return original.call(this,name,...more);};
 });
 const f=await fallback.newPage();await f.goto(new URL('/bat-dong-san?view=map',base).href);await f.getByText('Không hiển thị được bản đồ tương tác').waitFor();
 assert.ok(await f.locator('.rmap-list li a').count()>=1);console.log('PASS: real WebGL cluster → marker → listing details; filtered API/markers, mobile width, no external basemap by default, no-WebGL accessible fallback.');
}finally{await b.close();}
