// Non-destructive local demo refresh. No D1 remote commands, no recursive deletion.
import {existsSync,lstatSync,mkdirSync,readFileSync,renameSync} from 'node:fs';
import {resolve} from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url)),app=resolve(root,'apps/api'),state=resolve(app,'.wrangler/state'),envFile=resolve(app,'.dev.vars');
if(!process.argv.includes('--apply-local')){
 console.log('Chưa thay đổi dữ liệu. Dừng cả hai máy chủ rồi chạy: pnpm demo:reset --apply-local. Bản dữ liệu local cũ sẽ được giữ lại trong apps/api/.demo-backups/.');process.exit(0);
}
if(!existsSync(envFile)||!/^REALTY_DEMO\s*=\s*(?:true|"true"|'true')\s*$/m.test(readFileSync(envFile,'utf8')))throw Error('Chỉ cho phép đặt lại bản local có REALTY_DEMO=true.');
if(process.env.REALTY_TEST_PERSIST||process.env.CLOUDFLARE_ENV)throw Error('Không đặt lại khi có môi trường thay thế.');
if([resolve(app,'.wrangler'),state].some(p=>existsSync(p)&&lstatSync(p).isSymbolicLink()))throw Error('Từ chối đường dẫn liên kết.');
const backup=resolve(app,'.demo-backups',new Date().toISOString().replaceAll(':','-'));mkdirSync(backup,{recursive:true,mode:0o700});
if(existsSync(state))renameSync(state,resolve(backup,'state'));
const res=spawnSync(process.execPath,[resolve(app,'scripts/setup-local.mjs')],{cwd:app,stdio:'inherit'});
if(res.status!==0){
 if(existsSync(state))renameSync(state,resolve(backup,'incomplete-new-state'));
 if(existsSync(resolve(backup,'state')))renameSync(resolve(backup,'state'),state);
 throw Error('Khởi tạo không thành công. Dữ liệu cũ đã được đặt lại đúng chỗ nếu có.');
}
console.log('Đã khôi phục dữ liệu minh họa local. Bản trước được lưu tại '+backup+' nếu có; không chia sẻ thư mục này.');
