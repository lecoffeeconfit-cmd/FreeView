import React,{useEffect,useRef,useState} from 'react';

type Recognition = {
  lang:string; continuous:boolean; interimResults:boolean; processLocally:boolean;
  start(track:MediaStreamTrack):void; abort():void;
  onresult:((e:{resultIndex:number;results:ArrayLike<{isFinal:boolean;0:{transcript:string}}>})=>void)|null;
  onerror:((e:{error:string})=>void)|null; onend:(()=>void)|null;
};
type Engine = {new():Recognition; available(options:{langs:string[];processLocally:true;quality:string}):Promise<string>;install(options:{langs:string[];processLocally:true;quality:string}):Promise<boolean>};
type TranslatorInstance={translate(text:string):Promise<string>;destroy():void};
type TranslatorEngine={create(options:{sourceLanguage:string;targetLanguage:string}):Promise<TranslatorInstance>;availability(options:{sourceLanguage:string;targetLanguage:string}):Promise<string>};
const LANGUAGES=[['en-US','English'],['es-ES','Spanish'],['fr-FR','French'],['de-DE','German'],['ja-JP','Japanese'],['ko-KR','Korean'],['zh-CN','Chinese (Mandarin)'],['vi-VN','Vietnamese'],['ar-SA','Arabic'],['pt-BR','Portuguese'],['hi-IN','Hindi'],['it-IT','Italian'],['ru-RU','Russian'],['tr-TR','Turkish'],['id-ID','Indonesian'],['nl-NL','Dutch'],['pl-PL','Polish'],['th-TH','Thai'],['uk-UA','Ukrainian'],['fil-PH','Filipino']];
function apis(){
  const w=window as unknown as {SpeechRecognition?:Engine;webkitSpeechRecognition?:Engine;Translator?:TranslatorEngine};
  const chrome=Number(navigator.userAgent.match(/(?:Chrome|Edg)\/(\d+)/)?.[1]||0);
  // Audio-track start is not supported by older recognizers; never fall back to microphone input.
  const engine=w.SpeechRecognition||w.webkitSpeechRecognition;
  return {engine:chrome>=140&&engine&&'processLocally' in engine.prototype&&typeof engine.available==='function'&&typeof engine.install==='function'?engine:undefined,translator:w.Translator};
}
export function LiveCaptions(){
  const [source,setSource]=useState('en-US'),[target,setTarget]=useState('same');
  const [status,setStatus]=useState('Choose your recognition language and prepare the model.');
  const [prepared,setPrepared]=useState(false),[translationReady,setTranslationReady]=useState(false),[busy,setBusy]=useState(false),[running,setRunning]=useState(false),[supported,setSupported]=useState<boolean|null>(null);
  const [segments,setSegments]=useState<{id:number;original:string;translated?:string}[]>([]),[interim,setInterim]=useState('');
  const recognition=useRef<Recognition|null>(null),media=useRef<MediaStream|null>(null),translator=useRef<TranslatorInstance|null>(null),sequence=useRef(0),generation=useRef(0);
  const active=useRef(false),mounted=useRef(true);
  function cleanup(){
    active.current=false;generation.current++;
    const rec=recognition.current;recognition.current=null;
    if(rec){rec.onend=null;rec.onerror=null;rec.onresult=null;try{rec.abort();}catch{}}
    media.current?.getTracks().forEach(t=>t.stop());media.current=null;
  }
  useEffect(()=>{mounted.current=true;setSupported(Boolean(apis().engine&&navigator.mediaDevices?.getDisplayMedia));return()=>{mounted.current=false;cleanup();translator.current?.destroy();translator.current=null;};},[]);
  function stop(message='Captions stopped.'){
    cleanup();setRunning(false);setBusy(false);setInterim('');setStatus(message);
  }
  function resetModels(){
    cleanup();translator.current?.destroy();translator.current=null;
    setPrepared(false);setTranslationReady(false);setSegments([]);setInterim('');setStatus('Prepare the language model for the new selection.');
  }
  async function prepare(){
    const {engine}=apis();if(!engine)return;
    setBusy(true);setStatus('Checking on-device speech language pack…');
    try{
      const opts={langs:[source],processLocally:true as const,quality:'dictation'};
      const availability=await engine.available(opts);
      if(availability==='unavailable')throw new Error('This browser does not offer on-device recognition for the selected language.');
      if(availability!=='available'){setStatus('Downloading speech language pack…');if(!await engine.install(opts))throw new Error('Language pack could not be installed. Try again.');}
      if(!mounted.current)return;
      setPrepared(true);setStatus(target==='same'?'Language ready. Start captions and choose the playing media tab.':'Speech model ready. Prepare translation next.');
    }catch(e){if(mounted.current)setStatus(e instanceof Error?e.message:'Speech language unavailable.');}
    finally{if(mounted.current)setBusy(false);}
  }
  async function prepareTranslation(){
    const api=apis().translator;if(!api){setStatus('On-device translation is not available in this browser. Choose original-language captions or a supported browser.');return;}
    setBusy(true);setStatus('Preparing translation language pack…');
    try{
      const opts={sourceLanguage:source.split('-')[0],targetLanguage:target.split('-')[0]};
      if(opts.sourceLanguage===opts.targetLanguage){setTranslationReady(true);setStatus('Same language selected. Ready.');return;}
      if(await api.availability(opts)==='unavailable')throw new Error('This translation language pair is not supported.');
      const instance=await api.create(opts);
      if(!mounted.current){instance.destroy();return;}
      translator.current?.destroy();translator.current=instance;setTranslationReady(true);setStatus('Translation ready. Start captions.');
    }catch(e){if(mounted.current)setStatus(e instanceof Error?e.message:'Translation could not be prepared.');}
    finally{if(mounted.current)setBusy(false);}
  }
  async function start(){
    const {engine}=apis();if(!engine||!prepared||busy||running)return;
    setBusy(true);setStatus('Choose the media tab and enable Share tab audio.');
    const token=++generation.current;
    try{
      const stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});
      if(!mounted.current||token!==generation.current){stream.getTracks().forEach(t=>t.stop());return;}
      media.current=stream;const track=stream.getAudioTracks()[0];
      if(!track)throw new Error('No tab audio was shared. Select the media tab and enable Share tab audio.');
      // Only accept a browser tab, not desktop/window audio. Video frames are never read or saved.
      const surface=stream.getVideoTracks()[0]?.getSettings().displaySurface;
      if(surface!=='browser')throw new Error('Choose a browser tab rather than your screen or window.');
      const rec=new engine();recognition.current=rec;rec.lang=source;rec.processLocally=true;rec.continuous=true;rec.interimResults=true;
      active.current=true;setSegments([]);setInterim('');
      rec.onresult=e=>{
        if(!active.current||generation.current!==token)return;
        let temporary='';
        for(let i=e.resultIndex;i<e.results.length;i++){
          const result=e.results[i];const original=result[0]?.transcript.trim();if(!original)continue;
          if(!result.isFinal){temporary+=original+' ';continue;}
          const id=++sequence.current;setSegments(rows=>[...rows.slice(-29),{id,original}]);
          const t=translator.current;
          if(t&&target!=='same')void t.translate(original).then(translated=>{if(active.current&&generation.current===token)setSegments(rows=>rows.map(r=>r.id===id?{...r,translated}:r));}).catch(()=>{if(active.current&&generation.current===token)setStatus('Captions active; translation could not complete for a segment.');});
        }
        setInterim(temporary);
      };
      rec.onerror=e=>{if(generation.current===token)stop('Speech recognition stopped: '+e.error+'. Check language and browser support, then retry.');};
      rec.onend=()=>{if(active.current&&generation.current===token)stop('Recognition ended. Start again to resume.');};
      for(const t of stream.getTracks())t.addEventListener('ended',()=>{if(generation.current===token)stop('Tab sharing ended.');},{once:true});
      rec.start(track);setRunning(true);setBusy(false);setStatus('Live captions active · processing on this device');
    }catch(e){if(mounted.current&&generation.current===token)stop(e instanceof Error?e.message:'Could not start captions.');}
  }
  const panel:React.CSSProperties={background:'#152638',border:'1px solid #365368',borderRadius:20,padding:20,color:'#edf6ff',maxWidth:780};
  const field:React.CSSProperties={color:'#e9f4ff',background:'#0d1c2b',border:'1px solid #3a536d',borderRadius:11,padding:12,fontSize:15,width:'100%',marginTop:6};
  const button:React.CSSProperties={background:'#ffd65a',border:0,borderRadius:12,padding:'12px 16px',color:'#11202c',fontWeight:800,fontSize:14,cursor:'pointer'};
  return <div style={panel}>
    <div style={{fontSize:20,fontWeight:900}}>Live caption studio</div>
    <p style={{color:'#b6c7d9',lineHeight:1.55,fontSize:14}}>Caption spoken audio from your FreeView radio or a broadcaster's browser tab. Select the spoken and output languages, prepare the models, then share that tab's audio.</p>
    {supported===false?<p style={{color:'#ffd65a'}}>This browser does not support the required on-device audio-track recognition. Try a current desktop Chrome browser with supported language packs, or use your browser's accessibility Live Caption and broadcaster subtitles.</p>:null}
    <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>
      <label style={{flex:'1 1 220px',fontSize:14}}>Spoken language<select style={field} disabled={running||busy} value={source} onChange={e=>{resetModels();setSource(e.target.value);}}>{LANGUAGES.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
      <label style={{flex:'1 1 220px',fontSize:14}}>Caption language<select style={field} disabled={running||busy} value={target} onChange={e=>{resetModels();setTarget(e.target.value);}}><option value="same">Original language</option>{LANGUAGES.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
    </div>
    <div style={{display:'flex',flexWrap:'wrap',gap:8,margin:'16px 0'}}>
      {!running?<><button style={{...button,opacity:busy||!supported?.valueOf()?0.5:1}} disabled={busy||!supported} onClick={prepare}>{prepared?'Check speech model':'Prepare speech model'}</button>
      {target!=='same'&&<button style={button} disabled={busy||!prepared} onClick={prepareTranslation}>{translationReady?'Check translation':'Prepare translation'}</button>}
      <button style={{...button,opacity:!prepared||(target!=='same'&&!translationReady)||busy?.valueOf()?0.5:1}} disabled={!supported||!prepared||busy||(target!=='same'&&!translationReady)} onClick={start}>Start live captions</button></>:<button style={button} onClick={()=>stop()}>Stop captions</button>}
      <button style={{...button,background:'#294056',color:'#fff'}} onClick={()=>{setSegments([]);setInterim('');}}>Clear text</button>
    </div>
    <div role="status" style={{color:'#79d9f5',fontSize:14,marginBottom:14}}>{status}</div>
    <div aria-live="polite" style={{minHeight:160,maxHeight:340,overflowY:'auto',borderRadius:14,padding:16,background:'#091725',fontSize:18,lineHeight:1.55}}>
      {segments.length===0&&!interim?<span style={{color:'#8eabc1'}}>Spoken captions will appear here.</span>:null}
      {segments.map(row=><div key={row.id} style={{padding:'8px 0',borderBottom:'1px solid #21364a'}}><div>{row.translated||row.original}</div>{row.translated&&<div style={{color:'#90a7bd',fontSize:13}}>{row.original}</div>}</div>)}
      {interim?<div style={{color:'#9aafc1'}}>{interim}</div>:null}
    </div>
    <p style={{fontSize:12,lineHeight:1.6,color:'#9db2c8'}}>Only the tab you explicitly share is processed. FreeView does not record or upload audio, video, or transcripts. Language and translation availability depends on your browser and downloaded models. Automated captions may be delayed or inaccurate; protected or unsupported streams may not provide usable audio.</p>
  </div>;
}
