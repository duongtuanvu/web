"use client";
import {useEffect, useMemo, useRef, useState} from 'react';
import type {GeoJSONSource, Map as GLMap, Marker} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './realty-map.css';

export type RealtyMapPin={id:string;title:string;priceLabel:string;lat:number;lng:number;href:string;coverImage?:string};
type Props={pins:RealtyMapPin[];className?:string};
const sourceId='realty-listings';
const cities=[
 {name:'Hà Nội',at:[105.847,21.029] as [number,number]},
 {name:'Đà Nẵng',at:[108.203,16.058] as [number,number]},
 {name:'TP. Hồ Chí Minh',at:[106.698,10.776] as [number,number]},
];
const valid=(p:RealtyMapPin)=>Number.isFinite(p.lat)&&Math.abs(p.lat)<=85.05113&&Number.isFinite(p.lng)&&Math.abs(p.lng)<=180;
const collection=(pins:RealtyMapPin[])=>({type:'FeatureCollection' as const,features:pins.map(p=>({type:'Feature' as const,properties:{id:p.id},geometry:{type:'Point' as const,coordinates:[p.lng,p.lat]}}))});
function fit(map:GLMap,pins:RealtyMapPin[]){
 if(!pins.length)return;
 let west=Infinity,vSouth=Infinity,east=-Infinity,vNorth=-Infinity;
 for(const p of pins){west=Math.min(west,p.lng);east=Math.max(east,p.lng);vSouth=Math.min(vSouth,p.lat);vNorth=Math.max(vNorth,p.lat);}
 if(east===west&&vNorth===vSouth){map.jumpTo({center:[west,vSouth],zoom:13});return;}
 const pad=Math.min(64,Math.max(28,Math.round(map.getContainer().clientWidth*.11)));
 map.fitBounds([[west,vSouth],[east,vNorth]],{padding:pad,maxZoom:14,duration:0});
}
function safeLink(href:string){return /^\/(?!\/)/.test(href)&&!/[\\\u0000-\u001f]/.test(href)?href:null;}
function PinSummary({pin,close}:{pin:RealtyMapPin;close:()=>void}){
 const href=safeLink(pin.href);
 return <aside className="rmap-summary" aria-label="Thông tin bất động sản đã chọn"><div><span className="rmap-kicker">Bất động sản đã chọn</span><strong>{pin.title}</strong><b>{pin.priceLabel}</b>{href&&<a href={href}>Xem chi tiết →</a>}</div><button type="button" aria-label="Đóng thông tin bất động sản" onClick={close}>×</button></aside>;
}
export function RealtyMap({pins,className=''}:Props){
 const eligible=useMemo(()=>pins.filter(valid),[pins]);
 const [state,setState]=useState<'loading'|'ready'|'unavailable'>('loading');
 const [selected,setSelected]=useState<string|null>(null),[street,setStreet]=useState(false),[streetError,setStreetError]=useState(false),[expanded,setExpanded]=useState(false);
 const host=useRef<HTMLDivElement>(null),mapRef=useRef<GLMap|null>(null),current=useRef(eligible),currentById=useRef(new Map(eligible.map(p=>[p.id,p])));
 const sync=useRef<()=>void>(()=>{}),streetIntent=useRef(false);
 useEffect(()=>{current.current=eligible;currentById.current=new Map(eligible.map(p=>[p.id,p]));const map=mapRef.current;
   if(map?.getSource(sourceId)){const source=map.getSource(sourceId) as GeoJSONSource;source.setData(collection(eligible));fit(map,eligible);sync.current();}
 },[eligible]);
 useEffect(()=>{
  let disposed=false,map:GLMap|undefined,ro:ResizeObserver|undefined,timer:ReturnType<typeof setTimeout>|undefined;
  const markers=new Map<string,Marker>(),cityMarkers:Marker[]=[];
  function clear(){for(const m of markers.values())m.remove();markers.clear();for(const c of cityMarkers)c.remove();cityMarkers.length=0;}
  (async()=>{
   try{
    const {default:m}=await import('maplibre-gl');if(disposed||!host.current)return;
    map=new m.Map({container:host.current,style:{version:8,sources:{
     'regional-land':{type:'geojson',data:'/map/regional-land.geojson',attribution:'<a href="https://www.naturalearthdata.com/">Natural Earth</a>'},
     'regional-rivers':{type:'geojson',data:'/map/regional-rivers.geojson'}
    },layers:[
     {id:'sea',type:'background',paint:{'background-color':'#dcebef'}},
     {id:'land',type:'fill',source:'regional-land',paint:{'fill-color':'#f0f1e4'}},
     {id:'coast',type:'line',source:'regional-land',paint:{'line-color':'#b4cdc8','line-width':1.1}},
     {id:'rivers',type:'line',source:'regional-rivers',paint:{'line-color':'#a7ccdc','line-width':['interpolate',['linear'],['zoom'],4,.8,11,3]}}
    ]},center:[107.8,16.1],zoom:4,minZoom:3,maxZoom:18,renderWorldCopies:false,attributionControl:false,
    maxBounds:[[95,3],[119,29]],scrollZoom:false});
    const instance=map;mapRef.current=instance;
    instance.addControl(new m.NavigationControl({showCompass:false}),'top-right');
    const refresh=()=>{
     if(disposed||!instance.getSource(sourceId))return;
     const present=new Set<string>();
     for(const feature of instance.querySourceFeatures(sourceId)){
      if(feature.geometry.type!=='Point')continue;
      const props=feature.properties||{},isCluster=Boolean(props.cluster),id=isCluster?'c'+props.cluster_id:'p'+props.id;
      if(present.has(id))continue;
      present.add(id);
      const coords=feature.geometry.coordinates as [number,number];
      const pin=isCluster?undefined:currentById.current.get(String(props.id));if(!isCluster&&!pin)continue;
      const label=isCluster?String(props.point_count):pin!.priceLabel;
      const desc=isCluster?'Phóng to cụm '+props.point_count+' bất động sản':pin!.title+' • '+pin!.priceLabel;
      const existing=markers.get(id);if(existing){
       const pos=existing.getLngLat(),el=existing.getElement();if(pos.lng!==coords[0]||pos.lat!==coords[1])existing.setLngLat(coords);
       if(el.textContent!==label)el.textContent=label;if(el.title!==desc){el.title=desc;el.setAttribute('aria-label',desc);}continue;
      }
      const e=document.createElement('button');e.type='button';
      e.className=isCluster?'rmap-cluster':'rmap-price';e.textContent=label;
      e.setAttribute('aria-label',desc);e.title=desc;
      if(isCluster){const clusterID=Number(props.cluster_id);
       e.addEventListener('click',async ev=>{ev.stopPropagation();try{const source=instance.getSource(sourceId) as GeoJSONSource;const z=await source.getClusterExpansionZoom(clusterID);const updated=markers.get(id);if(!disposed&&updated)instance.easeTo({center:updated.getLngLat(),zoom:Math.min(z+.1,18),duration:window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:240});}catch{/* The filtered source may have changed. */}});
      }else{const propertyId=pin!.id;e.addEventListener('click',ev=>{ev.stopPropagation();setSelected(propertyId);});}
      markers.set(id,new m.Marker({element:e,anchor:'center'}).setLngLat(coords).addTo(instance));
     }
     for(const [id,marker] of markers)if(!present.has(id)){marker.remove();markers.delete(id);}
     for(const c of cityMarkers)c.getElement().style.display=instance.getZoom()>8?'none':'';
    };
    sync.current=refresh;
    instance.on('error',e=>{if(disposed)return;
      const err=e as unknown as {sourceId?:string;error?:{url?:string}};
      if(streetIntent.current&&(err.sourceId==='osm-streets'||err.error?.url?.includes('tile.openstreetmap.org'))){setStreetError(true);}
      if(err.sourceId==='regional-land'||err.sourceId==='regional-rivers'){setState('unavailable');}
    });
    instance.on('load',()=>{
     if(disposed)return;if(timer)clearTimeout(timer);
     instance.addSource(sourceId,{type:'geojson',data:collection(current.current),cluster:true,clusterMaxZoom:14,clusterRadius:48});
     // Invisible paint keeps this tiled source active. Labels are HTML buttons: no remote glyphs or sprites.
     instance.addLayer({id:'realty-marker-source',type:'circle',source:sourceId,paint:{'circle-radius':2,'circle-opacity':0}});
     for(const c of cities){const e=document.createElement('span');e.className='rmap-city';e.textContent=c.name;e.setAttribute('aria-hidden','true');cityMarkers.push(new m.Marker({element:e,offset:[0,23]}).setLngLat(c.at).addTo(instance));}
     fit(instance,current.current);setState('ready');instance.on('moveend',refresh);instance.on('sourcedata',evt=>{if(evt.sourceId===sourceId&&evt.isSourceLoaded)refresh();});instance.on('idle',refresh);refresh();
    });
    instance.on('webglcontextlost',()=>{if(!disposed)setState('unavailable');});
    instance.on('webglcontextrestored',()=>{if(!disposed){setState('ready');refresh();}});
    if(typeof ResizeObserver!=='undefined'){ro=new ResizeObserver(()=>{if(!disposed&&instance.getContainer().clientWidth>0)instance.resize();});ro.observe(host.current);}
    timer=setTimeout(()=>{if(!disposed&&!instance.isStyleLoaded())setState('unavailable');},11000);
   }catch{if(!disposed)setState('unavailable');}
  })();
  return ()=>{disposed=true;if(timer)clearTimeout(timer);ro?.disconnect();sync.current=()=>{};clear();map?.remove();mapRef.current=null;};
 },[]);
 useEffect(()=>{
  streetIntent.current=street;const map=mapRef.current;if(!map||state!=='ready')return;
  if(street){
   if(!map.getSource('osm-streets'))map.addSource('osm-streets',{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'});
   if(!map.getLayer('osm-basemap'))map.addLayer({id:'osm-basemap',source:'osm-streets',type:'raster'},'realty-marker-source');
  }else{if(map.getLayer('osm-basemap'))map.removeLayer('osm-basemap');if(map.getSource('osm-streets'))map.removeSource('osm-streets');}
 },[street,state]);
 const active=eligible.find(p=>p.id===selected);
 return <section className={'rmap '+className} aria-label="Bản đồ bất động sản">
  <div className="rmap-head"><div><span className="rmap-kicker">BẢN ĐỒ KHU VỰC</span><h3>Vị trí của {eligible.length} bất động sản</h3></div>{state==='ready'&&eligible.length>0&&<button type="button" className="rmap-fit" onClick={()=>{setSelected(null);if(mapRef.current)fit(mapRef.current,eligible);}}>Xem toàn bộ</button>}</div>
  <div className="rmap-stage"><div ref={host} className="rmap-host" role="region" aria-label="Bản đồ kéo và phóng to để chọn bất động sản"/>
  {state!=='ready'&&<div className="rmap-status" role="status"><strong>{state==='loading'?'Đang mở bản đồ…':'Không hiển thị được bản đồ tương tác'}</strong>{state==='unavailable'&&<span>Chọn bất động sản trong danh sách vị trí bên dưới.</span>}</div>}
  {state==='ready'&&!eligible.length&&<div className="rmap-status">Chưa có vị trí phù hợp với bộ lọc này.</div>}
  {street&&<div className="rmap-imprint">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="external noopener">OpenStreetMap contributors</a></div>}
  {active&&<PinSummary pin={active} close={()=>setSelected(null)}/>}
  </div>
  <div className="rmap-tools"><span>{street?'Đường phố · vị trí tin minh họa':'Nền địa hình khái quát · vị trí minh họa'}</span>{state==='ready'&&<button type="button" aria-pressed={street} onClick={()=>{setStreetError(false);setStreet(s=>!s);}}>{street?'Dùng bản đồ ngoại tuyến':'Xem đường phố (trực tuyến)'}</button>}</div>
  {street&&streetError&&<p role="status" className="rmap-notice">Không tải được một số ô bản đồ. Bạn có thể dùng lại bản đồ ngoại tuyến.</p>}
  <div className="rmap-attrib">Dữ liệu nền: <a href="https://www.naturalearthdata.com/" rel="external noopener" target="_blank">Natural Earth</a>{street&&<> · © <a href="https://www.openstreetmap.org/copyright" rel="external noopener" target="_blank">OpenStreetMap contributors</a></>}</div>
  {(eligible.length>0)&&(state==='unavailable'||expanded?<div className="rmap-list"><div><strong>Danh sách vị trí</strong>{state!=='unavailable'&&<button type="button" onClick={()=>setExpanded(false)}>Thu gọn</button>}</div><ul>{eligible.map(p=><li key={p.id}>{safeLink(p.href)?<a href={p.href}>{p.title}</a>:p.title}<span>{p.priceLabel}</span></li>)}</ul></div>
  :<button type="button" className="rmap-list-toggle" onClick={()=>setExpanded(true)} aria-expanded={false}>Xem danh sách {eligible.length} vị trí</button>)}
 </section>;
}
export default RealtyMap;
