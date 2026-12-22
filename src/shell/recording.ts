import {get} from 'svelte/store';
import {RecordingSession,type CaptureProvider,type CaptureObservation,type CaptureTarget,type CaptureOptions,type CaptureSession} from '@vizualmodel/vizuallab-shell';
import {simulationState} from '../lib/store';
import type {SimulationState} from '../lib/simulation-state';
import {SolarRenderer} from '../lib/renderer';
import {positions,DAY,type Ephemeris} from '../lib/ephemeris';
import {withSatellitePositions} from '../lib/satellites';
import {isClockUpdate} from '../lib/clock-update';
import {viewRenderer} from '../lib/view-renderers';

export const solarCaptureModelId='vizualmodel/solar-system';
function canonical(value:unknown):string {
  if(Array.isArray(value))return `[${value.map(canonical).join(',')}]`;
  if(value&&typeof value==='object')return `{${Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,item])=>`${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`;
  return JSON.stringify(value);
}
export function sceneConfiguration(s:SimulationState) {
  return canonical({version:s.version,start:s.start,end:s.end,speed:s.speed,views:s.views,layout:s.layout,active:s.active});
}
export async function sceneIdentity(configuration:string) {
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(configuration));
  return 'solar-scene:'+Array.from(new Uint8Array(hash),value=>value.toString(16).padStart(2,'0')).join('');
}
function waitReady(promise:Promise<void>,signal:AbortSignal):Promise<void> {
  return new Promise((resolve,reject)=>{
    const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);};
    const abort=()=>{cleanup();reject(signal.reason);};
    const timer=setTimeout(()=>{cleanup();reject(Error('Capture textures did not become ready within 20 seconds.'));},20000);
    signal.addEventListener('abort',abort,{once:true});
    promise.then(()=>{cleanup();resolve();},error=>{cleanup();reject(error);});
    if(signal.aborted)abort();
  });
}

export function createSolarRecording(dataset:()=>Ephemeris|null) {
  const listeners=new Set<(event:CaptureObservation)=>void>();
  let previous=structuredClone(get(simulationState)),runId:string|null=null;
  const viewingSession=crypto.randomUUID();
  let sourceGeneration=0;
  let observation:CaptureObservation={runId:null,phase:'idle',sourceStatus:'paused',scientificTime:previous.time,start:previous.time,end:previous.end,unit:'UTC milliseconds since Unix epoch'};
  const unsubscribe=simulationState.subscribe(state=>{
    const start=!previous.playing&&state.playing&&state.speed>0&&!state.mission;
    const seek=state.time!==previous.time&&!isClockUpdate();
    const interrupted=previous.playing&&(seek||state.speed<=0||state.start!==previous.start||state.end!==previous.end||!!state.mission||!state.views.some(v=>v.id===previous.active));
    if(interrupted||seek||state.start!==previous.start||state.end!==previous.end||!!state.mission!==!!previous.mission||state.views.map(v=>v.id).join('/')!==previous.views.map(v=>v.id).join('/'))sourceGeneration++;
    if(start){runId=crypto.randomUUID();observation={runId,phase:'active',sourceStatus:'forward playback',scientificTime:state.time,start:state.time,end:state.end,unit:'UTC milliseconds since Unix epoch'};}
    else if(runId&&previous.playing&&observation.phase==='active'){observation={...observation,scientificTime:state.time,phase:interrupted||!state.playing?'terminal':'active',sourceStatus:interrupted?'interrupted':!state.playing?(state.time===previous.end?'completed':'stopped'):'forward playback'};}
    else if(observation.phase==='terminal'&&(seek||state.start!==previous.start||state.end!==previous.end||!!state.mission)){runId=null;observation={...observation,runId:null,phase:'idle',sourceStatus:state.mission?'mission':'paused',scientificTime:state.time,start:state.time,end:state.end};}
    else if(!runId)observation={...observation,scientificTime:state.time,start:state.time,end:state.end};
    previous=structuredClone(state);listeners.forEach(callback=>callback(observation));
  });
  function open(viewId:string,options:CaptureOptions,signal:AbortSignal):Promise<CaptureSession> {
    // Pin source and initial display settings before hashing/allocating; live cameras follow per frame.
    const state=structuredClone(get(simulationState)),data=dataset(),view=state.views.find(v=>v.id===viewId),event={...observation},generation=sourceGeneration;
    if(!view||!data||state.mission)throw Error('This observatory view is unavailable.');
    const cameraSource=options.mode==='live'?viewRenderer(viewId):undefined;
    if(options.mode==='live'&&!cameraSource)throw Error('The selected view camera is not ready.');
    if(options.selection&&options.selection.runId!==event.runId)throw Error('The scheduled playback source was replaced.');
    const selection=options.selection?.sample;
    const time=selection==='initial'?event.start:selection==='terminal'?event.scientificTime:typeof selection==='number'?Math.max(selection,event.scientificTime):state.time;
    const warnings:string[]=[];
    return (async()=>{
      const experimentId=await sceneIdentity(sceneConfiguration(state));signal.throwIfAborted();
      const host=document.createElement('div');host.style.cssText=`position:fixed;left:-10000px;top:0;width:${options.width}px;height:${options.height}px;pointer-events:none;`;document.body.append(host);
      let renderer:SolarRenderer|undefined;
      try {
        renderer=new SolarRenderer(host,view,data,()=>{},()=>{},message=>warnings.push(message));
        renderer.captureSize(options.width,options.height);
        renderer.draw(time,withSatellitePositions(positions(data,time),time));
        // Bound readiness; cancellation is checked before returning any resources.
        await waitReady(renderer.captureReady(),signal);
        signal.throwIfAborted();const owned=renderer;
        return {identity:{modelId:solarCaptureModelId,experimentId,runId:options.selection?.runId||viewingSession,caseId:viewId,sourceStatus:event.sourceStatus,settings:{view,stateName:state.name,cameraPolicy:options.mode==='live'?'follow selected live view':'fixed at acquisition',identityKind:options.selection?'scheduled playback':'observatory viewing session',source:'bundled ephemeris',assetWarnings:warnings,assetPolicy:'Wait for textures; satellite meshes may use simplified detail.'}},
          async render(canvas, _scientificTime,abort){
            abort.throwIfAborted();const current=get(simulationState);
            if(options.mode==='live'&&(generation!==sourceGeneration||viewRenderer(viewId)!==cameraSource||current.mission||!current.views.some(v=>v.id===viewId)||current.start!==state.start||current.end!==state.end||(options.selection&&(observation.runId!==event.runId||observation.sourceStatus==='interrupted'))))throw Error('Recording source view, range or playback was replaced or interrupted.');
            const actual=options.mode==='live'?current.time:time;
            owned.capture(canvas,actual,withSatellitePositions(positions(data,actual),actual),warnings,cameraSource);
            return {scientificTime:actual,sourceStatus:options.mode==='live'?observation.sourceStatus:event.sourceStatus};
          },dispose(){owned.dispose();host.remove();}};
      }catch(error){renderer?.dispose();host.remove();throw error;}
    })();
  }
  const provider:CaptureProvider={modelId:solarCaptureModelId,current:()=>observation,subscribe(callback){listeners.add(callback);callback(observation);return()=>listeners.delete(callback);},targets(){
    const state=get(simulationState),data=dataset(),available=!!data&&!state.mission;
    if(state.mission)return [{id:'mission',label:'Mission view',snapshot:false,live:false,schedule:false,reason:'Mission capture is unavailable. Return to the normal observatory views.',open(){throw Error('Mission capture unavailable.');}}];
    return state.views.map((view,index):CaptureTarget=>({id:view.id,label:`Observatory view ${index+1} · ${view.focus}`,snapshot:available,live:available,schedule:available&&state.speed>0,scheduleReason:'Scheduling requires normal forward playback. Pause is a stopped run; reaching TO completes it.',reason:!data?'Wait for local ephemeris data.':'Live movies follow this view’s camera movements. Snapshots keep the camera at capture time. No retained-result replay.',open:(options,signal)=>open(view.id,options,signal)}));
  }};
  const recording=new RecordingSession(provider);
  return {recording,dispose(){recording.dispose();unsubscribe();listeners.clear();}};
}
