import assert from 'node:assert/strict';
const host='http://localhost:3000';
for(const p of ['/api/properties?limit=1','/api/settings','/robots.txt','/sitemap.xml','/bat-dong-san','/']){
 const r=await fetch(host+p);const data=await r.text();assert.equal(r.status,200,p+' '+data.slice(0,90));
 if(p.startsWith('/api/properties'))assert.ok(JSON.parse(data).total>=50);
 if(p.startsWith('/api/settings'))assert.ok(JSON.parse(data).brandName);
 if(p==='/robots.txt')assert.match(data,/Disallow: \//);
 if(p==='/bat-dong-san'||p==='/'){assert.match(data,/LinhSumi Realty/);assert.ok(!/Chưa tải được nội dung<\/h1>/.test(data));assert.match(data,/noindex/);}
 console.log('PASS worker HTTP + binding',p,r.status,data.length);
}

for(const path of ['/trang-khong-ton-tai-demo-qa','/du-an/slug-khong-ton-tai','/bat-dong-san/slug-khong-ton-tai','/moi-gioi/slug-khong-ton-tai','/tin-tuc/slug-khong-ton-tai']){
  const r=await fetch(host+path,{headers:{"User-Agent":"Mozilla/5.0 RealtyQA"}}),html=await r.text();assert.equal(r.status,404,path+' rendered '+r.status);assert.match(html,/Không tìm thấy trang này/);console.log('PASS hard 404 '+path);
}
