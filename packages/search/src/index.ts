/** A local grammar and dictionary. It performs no network, geocoding, AI or listing lookup. */
import {TYPE_LABELS, TYPES, PURPOSES, AMENITIES, DIRECTIONS, FURNITURE, CITIES, DISTRICTS} from './lexicon.ts';
import type {PropertyType,Geography} from './lexicon.ts';
export {TYPE_LABELS, AMENITIES, FURNITURE, DIRECTIONS, CITIES, DISTRICTS};
export type {PropertyType,Geography};
export {loanEstimate} from './loan.ts';
export type {LoanInput,LoanEstimate} from './loan.ts';

export interface SearchFilters {
 type?:PropertyType; purpose?:'sale'|'rent'; city?:string;district?:string;
 minPrice?:number;maxPrice?:number;minArea?:number;maxArea?:number;
 minPriceExclusive?:boolean;maxPriceExclusive?:boolean;minAreaExclusive?:boolean;maxAreaExclusive?:boolean;
 bedrooms?:number;bathrooms?:number;direction?:string;furniture?:string;amenities?:string[];q?:string;
}
export interface FilterChip {key:keyof SearchFilters;value:string|number;label:string;}
export interface ParsedQuery {filters:SearchFilters;chips:FilterChip[];remainder:string;}
export function normalizeVietnamese(s:string):string {
 return s.normalize('NFKD').replace(/\p{M}+/gu,'').toLowerCase().replace(/đ/g,'d').replace(/[–—]/gu,'-').replace(/\s+/gu,' ').trim();
}
function lex(s:string) {
 return Array.from(s.matchAll(/[\p{L}\p{M}]+|\d+(?:[.,]\d+)*|[^\s]/gu), m=>({raw:m[0],key:normalizeVietnamese(m[0]),start:m.index!,end:m.index!+m[0].length}));
}
type RuleKey='type'|'purpose'|'direction'|'furniture'|'city'|'district'|'amenities';
type Rule = {key:RuleKey; value:string; words:string[]};
function rules(key:RuleKey, entries:ReadonlyArray<readonly [string,string]>):Rule[] {
 return entries.flatMap(([v,a])=>Array.from(new Set(a.split('|'))).map(phrase=>({key,value:v,words:lex(phrase).map(t=>t.key)})));
}
function indexed(rs:Rule[]) {const m=new Map<string,Rule[]>();for(const r of rs.sort((a,b)=>b.words.length-a.words.length)){const first=r.words[0];const list=m.get(first)||[];list.push(r);m.set(first,list);}return m;}
const commonRules=[...rules('type',TYPES),...rules('purpose',PURPOSES),...rules('direction',DIRECTIONS),...rules('furniture',FURNITURE),...rules('amenities',AMENITIES)];
const defaultRules=indexed([...commonRules,...rules('city',CITIES),...rules('district',DISTRICTS)]);
const numberFormat=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:6});
export function formatVND(value:number):string {return value>=1e9?numberFormat.format(value/1e9)+' tỷ':value>=1e6?numberFormat.format(value/1e6)+' triệu':numberFormat.format(value)+' đ';}
const excluded={minPrice:'minPriceExclusive',maxPrice:'maxPriceExclusive',minArea:'minAreaExclusive',maxArea:'maxAreaExclusive'} as const;
export function buildChips(f:SearchFilters):FilterChip[] {
 const chips:FilterChip[]=[];
 const append=(key:keyof SearchFilters,value:string|number|undefined,label:string)=>{if(value!==undefined&&value!=='')chips.push({key,value,label});};
 if (f.purpose) append('purpose',f.purpose,f.purpose==='rent'?'Cho thuê':'Mua bán');
 if (f.type) append('type',f.type,TYPE_LABELS[f.type]);
 for (const k of ['city','district'] as const)if(f[k])append(k,f[k],f[k]!);
 for(const k of Object.keys(excluded) as (keyof typeof excluded)[]) {
  const n=f[k]; if(n===undefined)continue;
  const currency=k.endsWith('Price'), lower=k.startsWith('min');
  const relation=f[excluded[k]]?(lower?'trên':'dưới'):(lower?'từ':'đến');
  append(k,n,(currency?'Giá ':'Diện tích ')+relation+' '+(currency?formatVND(n)+(f.purpose==='rent'?'/tháng':''):numberFormat.format(n)+' m²'));
 }
 if(f.bedrooms!==undefined)append('bedrooms',f.bedrooms,'Từ '+f.bedrooms+' phòng ngủ');
 if(f.bathrooms!==undefined)append('bathrooms',f.bathrooms,'Từ '+f.bathrooms+' phòng tắm');
 if(f.direction)append('direction',f.direction,'Hướng '+f.direction);
 if(f.furniture)append('furniture',f.furniture,'Nội thất: '+f.furniture);
 for(const a of new Set(f.amenities||[]))append('amenities',a,a);
 if(f.q)append('q',f.q,'Từ khóa: '+f.q);
 return chips;
}
export function removeChip(f:SearchFilters,c:Pick<FilterChip,'key'|'value'>):SearchFilters {
 const next={...f};
 if(c.key==='amenities'){const kept=(next.amenities||[]).filter(a=>a!==c.value);if(kept.length)next.amenities=kept;else delete next.amenities;}
 else {delete next[c.key];if(Object.hasOwn(excluded,c.key)) delete next[excluded[c.key as keyof typeof excluded]];}
 return next;
}
export function toSearchParams(f:SearchFilters):URLSearchParams {
 const p=new URLSearchParams();
 for(const [key,v] of Object.entries(f))if(v!==undefined&&v!==''&&v!==false&&(!Array.isArray(v)||v.length))p.set(key,Array.isArray(v)?v.join(','):String(v));
 return p;
}

const modifiers=[
 ['khong qua','max',false],['khong vuot qua','max',false],['khong vuot','max',false],['khong qua muc','max',false],
 ['toi da','max',false],['cao nhat','max',false],['tro xuong','max',false],['duoi','max',true],['nho hon','max',true],['thap hon','max',true],
 ['it nhat','min',false],['toi thieu','min',false],['khong duoi','min',false],['khong nho hon','min',false],
 ['tren','min',true],['hon','min',true],['lon hon','min',true],['cao hon','min',true],['tu','min',false],['den','max',false],
 ['< =','max',false],['> =','min',false],['≤','max',false],['≥','min',false],['<','max',true],['>','min',true]
] as const;
type Measure={kind:'Price'|'Area';mult:number};
function numeric(token:string|undefined):number|null {
 if(!token||!/^\d+(?:[.,]\d+)*$/.test(token))return null;
 // Vietnamese thousands separators: 3.500 triệu; a single decimal place: 3,5 tỷ.
 const parts=token.split(/[.,]/);
 let v:number;
 if(parts.length>1&&parts[0]!=='0'&&parts.slice(1).every(x=>x.length===3))v=Number(parts.join(''));
 else if(parts.length===2)v=Number(parts[0]+'.'+parts[1]);
 else if(parts.length===1)v=Number(token);else return null;
 return Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER?v:null;
}
type BoundKey=keyof typeof excluded;
const leadingGlue=[['tim','kiem'],['toi','muon'],['toi','can'],['khu','vuc'],['dien','tich'],['nhu','cau'],['loai','hinh'],...['tim','can','mot','muon','voi','co','va','o','tai','gia','la'].map(w=>[w])];
const trailingGlue=new Set(['va','tai','voi']);
/** Use a tenant-specific geography vocabulary when available. Unknown text is kept in its original case and accents.
 * Contradictory scalar terms and unsupported alternatives are not silently chosen for the user. */
export function parseQuery(input:string,geography?:Geography):ParsedQuery {
 if(typeof input!=='string') throw new TypeError('Từ khóa tìm kiếm phải là chuỗi.');
 const raw=input.trim(),tokens=lex(raw.slice(0,2048)),keys=tokens.map(t=>t.key),n=keys.length,used=new Set<number>(),f:SearchFilters={};
 const seq=(i:number,words:readonly string[])=>words.every((w,j)=>keys[i+j]===w);
 const mark=(i:number,j:number)=>{for(let k=i;k<j;k++)used.add(k);};
 const custom=geography?indexed([...commonRules,...rules('city',geography.cities??CITIES),...rules('district',geography.districts??DISTRICTS)]):defaultRules;
 const fallback=()=>({filters:raw?{q:raw}:{},chips:buildChips(raw?{q:raw}:{}),remainder:raw});
 // A single REST request represents AND, not OR. Avoid turning alternatives into AND filters.
 if(keys.includes('hoac')||keys.includes('hay'))return fallback();
 const conflicts=new Set<string>();
 const setScalar=(key:Exclude<RuleKey,'amenities'>|'bedrooms'|'bathrooms',v:string|number)=>{
  const dst=f as Record<string,unknown>;if(dst[key]===undefined){dst[key]=v;return true;}
  if(dst[key]===v)return true;conflicts.add(key);return false;
 };
 const setBound=(key:BoundKey,value:number,exclusive=false)=>{
  const v=f[key];
  if(v===undefined||(key.startsWith('min')?value>v:value<v)){
    f[key]=value;if(exclusive)f[excluded[key]]=true;else delete f[excluded[key]];
  }else if(v===value&&exclusive)f[excluded[key]]=true;
 };
 const unit=(i:number):{measure:Measure;end:number}|null=>{
  const a=keys[i],b=keys[i+1];
  if(a==='m'&&b==='2')return {measure:{kind:'Area',mult:1},end:i+2};
  if((a==='met'||a==='m')&&b==='vuong')return {measure:{kind:'Area',mult:1},end:i+2};
  const m=a==='ty'||a==='ti'?1e9:a==='trieu'||a==='tr'?1e6:a==='nghin'||a==='ngan'||a==='k'?1e3:a==='dong'||a==='vnd'||a==='d'?1:0;
  return m?{measure:{kind:'Price',mult:m},end:i+1}:null;
 };
 const measureValue=(num:number,u:Measure)=>{let v=num*u.mult;if(u.kind==='Price'){v=Math.round(v);if(!Number.isSafeInteger(v))return null;}return v;};
 function readQuantity(start:number):number|null {
  let i=start,rel:'min'|'max'|null=null,strict=false;
  for(const [phrase,m,isStrict] of modifiers){const words=phrase.split(' ');if(seq(i,words)){rel=m;strict=isStrict;i+=words.length;break;}}
  const a=numeric(keys[i]);if(a===null)return null;i++;
  const u1=unit(i);if(u1)i=u1.end;
  const sep=keys[i]==='den'||keys[i]==='toi'||keys[i]==='-';
  if(sep){
   const b=numeric(keys[i+1]),u2=unit(i+2);
   if(b!==null && (u1||u2) && (!u1||!u2||u1.measure.kind===u2.measure.kind)){
    const ua=(u1||u2)!.measure,ub=(u2||u1)!.measure,v1=measureValue(a,ua),v2=measureValue(b,ub);
    if(v1===null||v2===null||v1>v2){conflicts.add('range');return null;}
    const j=u2?u2.end:i+2;const extension=suffix(j,ua.kind);if(extension===null)return null;
    setBound(('min'+ua.kind) as BoundKey,v1);setBound(('max'+ua.kind) as BoundKey,v2);return extension;
   }
  }
  if(!u1)return null;const u=u1.measure;
  let v=measureValue(a,u);if(v===null)return null;
  // Mixed money units: “3 tỷ 500 triệu”; don't confuse following “80 m²” for an amount.
  if(u.kind==='Price'){const b=numeric(keys[i]),u2=unit(i+1);if(b!==null&&u2?.measure.kind==='Price'&&u2.measure.mult<u.mult){v+=b*u2.measure.mult;i=u2.end;if(!Number.isSafeInteger(v))return null;}}
  if(seq(i,['tro','len'])){rel='min';strict=false;i+=2;}else if(seq(i,['tro','xuong'])){rel='max';strict=false;i+=2;}
  const extension=suffix(i,u.kind);if(extension===null)return null;
  if(rel)setBound((rel+u.kind) as BoundKey,v,strict);
  else {setBound(('min'+u.kind) as BoundKey,v);setBound(('max'+u.kind) as BoundKey,v);}
  return extension;
 }
 function suffix(end:number,kind:Measure['kind']):number|null {
  if(kind!=='Price')return end;
  if(keys[end]==='vnd'||keys[end]==='dong')end++;
  if(seq(end,['/','thang'])||seq(end,['moi','thang'])){setScalar('purpose','rent');return end+2;}
  // Per-m² / daily prices are not total property price or monthly rent.
  if(keys[end]==='/') {conflicts.add('unsupported price unit');return null;}
  return end;
 }
 for(let i=0;i<n;){
  const nearby=custom.get(keys[i])||[];
  // The one supported negative phrase is an explicit furniture category.
  if(keys[i]==='khong'&&!seq(i,['khong','gian'])&&!seq(i,['khong','noi','that'])&&!seq(i,['khong','co','noi','that'])&&!modifiers.some(x=>x[0].startsWith('khong ')&&seq(i,x[0].split(' '))))return fallback();
  const end=readQuantity(i);
  if(end!==null){mark(i,end);i=end;continue;}
  const rooms=numeric(keys[i]);if(rooms!==null&&Number.isInteger(rooms)&&rooms<=100) {
   let roomEnd=i+1,key:'bedrooms'|'bathrooms'|null=null;
   if(keys[roomEnd]==='pn'){key='bedrooms';roomEnd++;}else if(seq(roomEnd,['phong','ngu'])){key='bedrooms';roomEnd+=2;}
   else if(['wc','vs','pt'].includes(keys[roomEnd])){key='bathrooms';roomEnd++;}else if(seq(roomEnd,['phong','tam'])||seq(roomEnd,['nha','tam'])){key='bathrooms';roomEnd+=2;}
   else if(seq(roomEnd,['phong','ve','sinh'])||seq(roomEnd,['nha','ve','sinh'])){key='bathrooms';roomEnd+=3;}
   if(key){setScalar(key,rooms);mark(i,roomEnd);i=roomEnd;continue;}
  }
  const rule=nearby.find(r=>seq(i,r.words));if(rule){if(rule.key==='amenities'){if(!f.amenities)f.amenities=[];if(!f.amenities.includes(rule.value))f.amenities.push(rule.value);}
    else setScalar(rule.key,rule.value);mark(i,i+rule.words.length);i+=rule.words.length;continue;}
  i++;
 }
 if(conflicts.size||!used.size)return fallback();
 for(const kind of ['Price','Area'] as const){const lo=f[('min'+kind) as BoundKey],hi=f[('max'+kind) as BoundKey];if(lo!==undefined&&hi!==undefined&&(lo>hi||(lo===hi&&(f[excluded[('min'+kind) as BoundKey]]||f[excluded[('max'+kind) as BoundKey]]))))return fallback();}
 // Retain contiguous unknown spans verbatim, including accents and punctuation inside them.
 const spans:string[]=[];
 for(let i=0;i<n;){if(used.has(i)){i++;continue;}const start=i;while(i<n&&!used.has(i))i++;
  let left=start,right=i;
  const punct=(j:number)=>/^[.,:;!?/–—-]$/.test(keys[j]);
  while(left<right){if(punct(left)){left++;continue;}const words=leadingGlue.find(w=>left+w.length<=right&&seq(left,w));if(!words)break;left+=words.length;}
  while(right>left&&(punct(right-1)||trailingGlue.has(keys[right-1])))right--;
  // Bare “nhà” between a transaction verb and a filter means property generically, not a house-only type or a keyword.
  const genericHome=keys[left]==='nha'&&(right-left===1||(right-left===2&&['o','tai'].includes(keys[left+1])));
  if(right>left&&!genericHome)spans.push(raw.slice(tokens[left].start,tokens[right-1].end));
 }
 if(raw.length>2048)spans.push(raw.slice(2048));const remainder=spans.join(' ').trim();
 if(remainder)f.q=remainder;
 return {filters:f,chips:buildChips(f),remainder};
}
