// Next standalone does not copy public/ or the static chunks. Assemble them before serving.
import {cpSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
const file=['.next/standalone/apps/web/server.js','.next/standalone/server.js'].map(x=>resolve(x)).find(x=>existsSync(x));
if(!file)throw Error('Chưa có bản build. Chạy pnpm build trước.');
const folder=dirname(file);
cpSync('public',resolve(folder,'public'),{recursive:true});
cpSync('.next/static',resolve(folder,'.next/static'),{recursive:true});
process.env.HOSTNAME=process.env.REALTY_LISTEN_HOST||'127.0.0.1';
process.env.PORT=process.env.PORT||'3000';
await import(pathToFileURL(file).href);
