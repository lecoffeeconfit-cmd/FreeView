import React, { useEffect, useRef, useState } from 'react';
import { Image } from 'react-native';
import { colors } from '../theme';
import { WORLD_COUNTRIES } from '../data/worldCatalog';
import earthPolygons from '../data/earthPolygons.json';
import type { GlobeProps } from './SignalGlobe';
import type { Country, RadioStation } from '../types';

const RAD = Math.PI / 180;
const coords = new Map(WORLD_COUNTRIES.map(c => [c.code, c]));
const SIZE = 480, TW = 1440, TH = 720;
type Mode = 'cinematic' | 'radar' | 'friendly' | 'map';
type Point = { x: number; y: number; country?: Country; station?: RadioStation };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (v: number) => ((v + 180) % 360 + 360) % 360 - 180;
const styles = {
  cinematic: { water: '#10243D', land: '#267CA9', border: '#77D7ED', grid: '#2E4566' },
  radar: { water: '#071d30', land: '#123d4c', border: '#2c9bb5', grid: '#24617b' },
  friendly: { water: '#235D93', land: '#64B7DF', border: '#D1F0FA', grid: '#529DBA' },
  map: { water: '#103652', land: '#326D9A', border: '#79B8D3', grid: '#28536B' },
};
function texture(mode: Mode) {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH;
  const ctx = c.getContext('2d')!;
  const palette = styles[mode];
  ctx.fillStyle = palette.water; ctx.fillRect(0, 0, TW, TH);
  ctx.strokeStyle = palette.grid; ctx.lineWidth = 0.7; ctx.beginPath();
  for (let x=0;x<TW;x+=TW/12) {ctx.moveTo(x,0);ctx.lineTo(x,TH);}
  for (let y=0;y<TH;y+=TH/6) {ctx.moveTo(0,y);ctx.lineTo(TW,y);}
  ctx.stroke();
  ctx.fillStyle=palette.land;ctx.strokeStyle=palette.border;ctx.lineWidth=0.85;
  for (const polygon of earthPolygons) {
    ctx.beginPath();
    for (const ring of polygon) {
      ring.forEach(([lon,lat],i) => {const x=(lon+180)/360*TW,y=(90-lat)/180*TH;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
      ctx.closePath();
    }
    ctx.fill('evenodd');ctx.stroke();
  }
  return ctx.getImageData(0,0,TW,TH);
}

export function SignalGlobe({countries, selectedCode, onSelect, diameter, stations = [], onStation, activeStation, presentation='explore', onOpen}: GlobeProps) {
  const hero = presentation === 'hero';
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [mode,setMode] = useState<Mode>('cinematic');
  const [quality,setQuality] = useState<'balanced'|'high'|'battery'>('balanced');
  const [spin,setSpin] = useState(false);
  const [zoom,setZoom] = useState(1);
  const [camera,setCamera] = useState({lon: hero ? -25 : -98,lat: hero ? 20 : 26});
  const [ready,setReady] = useState(true);
  const [hover,setHover] = useState('');
  const [visible,setVisible] = useState(true);
  const hovering = useRef(false);
  const hits = useRef<Point[]>([]);
  const drag = useRef<{x:number;y:number;lon:number;lat:number;moved:boolean}|null>(null);
  const pointers = useRef(new Map<number,{x:number;y:number}>());
  const pinch = useRef(0);
  const mapImage=useRef<ImageData|null>(null);
  useEffect(() => {
    if(hero){
      const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
      setSpin(!motion.matches);
      const stopIfReduced=()=>{if(motion.matches)setSpin(false);};
      motion.addEventListener?.('change',stopIfReduced);
      const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>setVisible(entries[0]?.isIntersecting??false)):null;
      if(frame.current)observer?.observe(frame.current);
      return ()=>{observer?.disconnect();motion.removeEventListener?.('change',stopIfReduced);};
    }
    try {
      const prefs=JSON.parse(localStorage.getItem('freeview.globe')||'{}');
      if (prefs.mode in styles) setMode(prefs.mode);
      if (['high','balanced','battery'].includes(prefs.quality)) setQuality(prefs.quality);
      setSpin(!window.matchMedia('(prefers-reduced-motion: reduce)').matches && prefs.spin===true);
    } catch {}
  }, [hero]);
  const savePrefs = (next: Mode, q: typeof quality, rotating: boolean) => {
    if(hero)return;
    try { localStorage.setItem('freeview.globe',JSON.stringify({mode:next,quality:q,spin:rotating})); } catch {}
  };
  useEffect(() => {
    const loc=coords.get(selectedCode||'');
    if (loc?.longitude!=null && loc.latitude!=null) setCamera({lon:loc.longitude,lat:clamp(loc.latitude,-75,75)});
  },[selectedCode]);
  useEffect(() => {
    try { mapImage.current=texture(mode); setReady(true); } catch { setReady(false); }
  },[mode]);
  useEffect(() => {
    if (!spin || !visible || mode==='map' || quality==='battery') return;
    const timer=window.setInterval(() => {if(!document.hidden&&!drag.current&&!(hero&&hovering.current)) setCamera(c=>({...c,lon:wrap(c.lon+(hero?.55:.65))}));},hero?100:90);
    return ()=>clearInterval(timer);
  },[spin,mode,quality,visible,hero]);
  useEffect(() => {
    const el=canvas.current, tex=mapImage.current;
    const context=el?.getContext('2d'); if(!el||!tex)return; if(!context){setReady(false);return;}
    const ctx: CanvasRenderingContext2D=context;
    const w=SIZE, h=SIZE, radius=SIZE*(hero?.403:.432)*zoom, cx=w/2,cy=h/2;
    const cosLat=Math.cos(camera.lat*RAD),sinLat=Math.sin(camera.lat*RAD),lon=camera.lon*RAD;
    const marks: Point[]=[];
    ctx.clearRect(0,0,w,h);
    const bg=ctx.createRadialGradient(cx,cy,25,cx,cy,320);bg.addColorStop(0,hero?'rgba(51,112,185,.24)':'#182D47');bg.addColorStop(1,hero?'rgba(12,21,39,0)':'#101827');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    for(let i=0;i<(hero?48:90);i++){let x=(i*137.53)%w,y=(i*i*17.33)%h;ctx.fillStyle=i%7===0?'#91b9d0':'#344e67';ctx.fillRect(x,y,i%7===0?1.6:0.8,i%7===0?1.6:0.8);}
    if(hero){
      ctx.save();ctx.translate(cx,cy);ctx.rotate(-.32);
      ctx.strokeStyle='rgba(255,209,140,.36)';ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(0,0,radius+35,radius*.77,0,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle='rgba(131,228,237,.18)';ctx.beginPath();ctx.arc(0,0,radius+19,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if(mode==='map'){
      const map=document.createElement('canvas');map.width=TW;map.height=TH;map.getContext('2d')?.putImageData(tex,0,0);
      ctx.drawImage(map,12,120,w-24,228);
    }else{
      const n=hero?320:quality==='high'?480:quality==='battery'?240:360;
      const temp=document.createElement('canvas');temp.width=n;temp.height=n;
      const tc=temp.getContext('2d')!;const pixels=tc.createImageData(n,n);
      const data=pixels.data,src=tex.data;
      for(let y=0;y<n;y++){
        const sy=(y+.5)/n*2-1;
        for(let x=0;x<n;x++){
          const sx=(x+.5)/n*2-1;const d=sx*sx+sy*sy;if(d>1)continue;
          const z=Math.sqrt(1-d);
          const latitude=Math.asin(clamp(z*sinLat-sy*cosLat,-1,1));
          const longitude=lon+Math.atan2(sx,z*cosLat+sy*sinLat);
          const u=((longitude/(2*Math.PI)+.5)%1+1)%1;
          const v=.5-latitude/Math.PI;
          const ti=(Math.min(TH-1,Math.floor(v*TH))*TW+Math.min(TW-1,Math.floor(u*TW)))*4;
          const oi=(y*n+x)*4;
          const light=mode==='radar'?0.85+0.17*z:0.48+0.52*clamp(z*.85-sx*.35-sy*.28,0,1);
          const rim=Math.pow(1-z,4)*0.7;
          data[oi]=Math.min(255,src[ti]*light+rim*36);data[oi+1]=Math.min(255,src[ti+1]*light+rim*112);data[oi+2]=Math.min(255,src[ti+2]*light+rim*161);data[oi+3]=255;
        }
      }
      tc.putImageData(pixels,0,0);
      ctx.save();ctx.shadowColor='#62C9F4';ctx.shadowBlur=22;ctx.strokeStyle=colors.accent;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.stroke();ctx.restore();
      ctx.drawImage(temp,cx-radius,cy-radius,radius*2,radius*2);
    }
    function project(lat:number,longitude:number) {
      if(mode==='map')return {x:12+(longitude+180)/360*(w-24),y:120+(90-lat)/180*228};
      const a=lat*RAD,b=(longitude-camera.lon)*RAD,c=Math.cos(a),s=Math.sin(a);
      const z=s*sinLat+c*Math.cos(b)*cosLat;
      if(z<0.03)return null;
      return {x:cx+radius*c*Math.sin(b),y:cy-radius*(s*cosLat-c*Math.cos(b)*sinLat)};
    }
    function dot(point:Point, color:string, size:number, halo:boolean) {
      if(point.x<0||point.y<0||point.x>w||point.y>h)return;
      if(halo){ctx.beginPath();ctx.arc(point.x,point.y,size+6,0,Math.PI*2);ctx.strokeStyle=color;ctx.globalAlpha=.4;ctx.stroke();ctx.globalAlpha=1;}
      ctx.shadowColor=color;ctx.shadowBlur=halo?13:4;ctx.fillStyle=color;ctx.beginPath();ctx.arc(point.x,point.y,size,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;marks.push(point);
    }
    for(const country of countries){
      const c=coords.get(country.iso_3166_1);if(c?.latitude==null||c.longitude==null)continue;
      const p=project(c.latitude,c.longitude);if(!p)continue;
      const active=country.iso_3166_1===selectedCode;
      dot({...p,country},active?'#ffd18c':hero?colors.accent:country.stationcount>0?'#79cfe6':'#9AADC0',active?5:hero?3.4:2.5,active||hero);
    }
    // Plot only coordinates returned by the station directory. Country markers are regional reference points.
    const stationGroups=new Map<string,{point:Point;count:number}>();
    if(zoom>=1.25||mode==='map') for(const station of stations){
      if(typeof station.geo_lat!=='number'||typeof station.geo_long!=='number'||!Number.isFinite(station.geo_lat)||!Number.isFinite(station.geo_long))continue;
      const p=project(station.geo_lat,station.geo_long);if(!p)continue;
      const key=Math.round(p.x/13)+':'+Math.round(p.y/13);
      const old=stationGroups.get(key);if(old)old.count++;else stationGroups.set(key,{point:{...p,station},count:1});
    }
    for(const group of stationGroups.values()){
      dot(group.point,colors.violet,group.count>1?5:3.5,false);
      if(group.count>1){ctx.fillStyle='#071c28';ctx.font='bold 8px sans-serif';ctx.textAlign='center';ctx.fillText(String(group.count),group.point.x,group.point.y+3);}
    }
    if(activeStation&&typeof activeStation.geo_lat==='number'&&typeof activeStation.geo_long==='number'){
      const p=project(activeStation.geo_lat,activeStation.geo_long);
      if(p)dot({...p,station:activeStation},'#ffd18c',5,true);
    }
    hits.current=marks;
    if(!hero&&mode!=='map'){ctx.fillStyle='#72a7c2';ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillText('NORTH',cx,16);}
  },[camera,mode,quality,zoom,countries,selectedCode,stations,activeStation,hero]);
  function nearest(e:React.PointerEvent<HTMLCanvasElement>){
    const box=e.currentTarget.getBoundingClientRect(),x=(e.clientX-box.left)*SIZE/box.width,y=(e.clientY-box.top)*SIZE/box.height;
    return [...hits.current].reverse().map(p=>({p,d:(p.x-x)**2+(p.y-y)**2})).filter(a=>a.d<15**2).sort((a,b)=>a.d-b.d)[0]?.p;
  }
  const changeZoom=(delta:number)=>setZoom(z=>clamp(z+delta,.8,hero?1.12:2.1));
  const button:React.CSSProperties={background:'#25292c',border:'1px solid #363c3f',borderRadius:10,color:'#f5f7f6',padding:'9px 12px',fontWeight:700,cursor:'pointer',fontSize:13};
  return <div ref={frame} style={{width:'100%',maxWidth:hero?diameter:diameter+160,margin:hero?'0 auto':'16px auto',color:'#a9b3b6',fontFamily:'system-ui, sans-serif'}}>
    {!hero&&<div style={{display:'flex',justifyContent:'center',gap:6,flexWrap:'wrap',marginBottom:10}}>
      {(['cinematic','radar','friendly','map'] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>{setMode(m);savePrefs(m,quality,spin);}} style={{...button,borderColor:mode===m?colors.accent:'#363c3f',color:mode===m?colors.accent:'#f5f7f6'}}>{{cinematic:'Cinematic Earth',radar:'Signal radar',friendly:'Friendly Earth',map:'2D map'}[m]}</button>)}
    </div>}
    {ready?<canvas ref={canvas} width={SIZE} height={SIZE} aria-label={hero?'Interactive globe. Drag or use arrow keys to rotate, tap a country marker, or press Enter to explore all countries.':'Interactive world map; drag or use arrow keys to rotate, select a location marker. The country list below is a keyboard accessible alternative.'} tabIndex={0} style={{width:'100%',maxHeight:hero?diameter:diameter+80,objectFit:'contain',display:'block',borderRadius:22,touchAction:hero?'pan-y':'none',cursor:'grab',background:hero?'transparent':'#101827'}}
      onPointerEnter={()=>{hovering.current=true;}}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.current.size===2){const [a,b]=[...pointers.current.values()];pinch.current=Math.hypot(a.x-b.x,a.y-b.y);}drag.current={x:e.clientX,y:e.clientY,lon:camera.lon,lat:camera.lat,moved:false};}}
      onPointerMove={e=>{if(pointers.current.has(e.pointerId))pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(pointers.current.size===2){const[a,b]=[...pointers.current.values()];const distance=Math.hypot(a.x-b.x,a.y-b.y);if(pinch.current)changeZoom((distance-pinch.current)/120);pinch.current=distance;if(drag.current)drag.current.moved=true;return;}
        const d=drag.current;if(d&&mode!=='map'){const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>4)d.moved=true;if(d.moved){setSpin(false);setCamera({lon:wrap(d.lon-dx*.55/zoom),lat:clamp(d.lat+dy*.55/zoom,-85,85)});}}else if(!d){const p=nearest(e);setHover(p?.station?.name||p?.country?.name||'');}}}
      onPointerUp={e=>{const d=drag.current;pointers.current.delete(e.pointerId);if(d&&!d.moved&&!pointers.current.size){const p=nearest(e);if(p?.station)onStation?.(p.station);else if(p?.country)onSelect(p.country);else if(hero)onOpen?.();}drag.current=null;pinch.current=0;}}
      onPointerCancel={()=>{drag.current=null;pointers.current.clear();pinch.current=0;}}
      onPointerLeave={()=>{hovering.current=false;setHover('');}}
      onKeyDown={e=>{if(hero&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onOpen?.();return;}if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key)){e.preventDefault();setSpin(false);if(e.key==='+'||e.key==='-')changeZoom(e.key==='+'?.2:-.2);else setCamera(c=>({lon:wrap(c.lon+(e.key==='ArrowLeft'?-12:e.key==='ArrowRight'?12:0)),lat:clamp(c.lat+(e.key==='ArrowUp'?12:e.key==='ArrowDown'?-12:0),-85,85)}));}}}
    />:hero?<button onClick={onOpen} aria-label="Explore the world map" style={{background:'transparent',border:0,width:'100%',padding:0,cursor:'pointer'}}><Image source={require('../assets/home-earth.png')} resizeMode="contain" style={{width:'100%',aspectRatio:1}}/></button>:<div style={{padding:32,textAlign:'center'}}>Map rendering is unavailable. Use the country directory below.</div>}
    {hero?<div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,minHeight:36,flexWrap:'wrap'}}>
      <span style={{color:'#a9b3b6',fontSize:12}}>{ready?(hover||'Drag to rotate · Tap a country'):'Explore the world map'}</span>
      {ready&&<button style={{...button,padding:'6px 10px',fontSize:12,background:colors.tint}} onClick={()=>setSpin(s=>!s)} aria-label={spin?'Pause globe rotation':'Rotate globe'}>{spin?'Ⅱ Pause':'↻ Rotate'}</button>}
    </div>:<>
    <div style={{textAlign:'center',fontSize:13,minHeight:20,marginTop:8,color:colors.accent}}>{hover||'Drag to rotate · pinch or use + / − to zoom · tap a marker'}</div>
    <div style={{display:'flex',gap:7,flexWrap:'wrap',justifyContent:'center',marginTop:8}}>
      <button style={button} title="Zoom out" onClick={()=>changeZoom(-.2)}>−</button><button style={button} title="Zoom in" onClick={()=>changeZoom(.2)}>+</button>
      <button style={button} onClick={()=>{setZoom(1);setCamera({lon:0,lat:15});setSpin(false);}}>Reset</button>
      <button style={button} disabled={mode==='map'||quality==='battery'} onClick={()=>{setSpin(!spin);savePrefs(mode,quality,!spin);}}>{spin?'Pause rotation':'Rotate'}</button>
      <button style={button} onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen?.();else void frame.current?.requestFullscreen?.().catch(()=>{});}}>Fullscreen</button>
      <select aria-label="Graphics quality" style={button} value={quality} onChange={e=>{const q=e.target.value as typeof quality;setQuality(q);savePrefs(mode,q,spin);}}><option value="balanced">Balanced</option><option value="high">High quality</option><option value="battery">Battery saver</option></select>
    </div>
    <div style={{textAlign:'center',fontSize:11,marginTop:9,lineHeight:1.5}}>● Blue: country directory · ● Violet: station coordinates · Gold: selection / active station<br/>Made with Natural Earth · country markers are approximate references</div>
    </>}
  </div>;
}
