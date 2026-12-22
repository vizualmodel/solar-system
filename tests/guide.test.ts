import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {authoredExperiment,captureRecipe,personalExperiments,prepareExperiment,validateRecipe} from '../src/guide/experiments';
import {defaultSimulationState,validateSimulationState} from '../src/lib/simulation-state';
import {satelliteSnapshots} from '../src/lib/satellites';
import {REAL_TIME} from '../src/lib/playback';
import {OVIEDO,SPAIN_ECLIPSE_TIME} from '../src/lib/eclipse-camera';
import {stopMission} from '../src/lib/mission';

const root=new URL('../src/guide/content/',import.meta.url);
function entry(id:string) {
  return authoredExperiment(id,readFileSync(new URL(`${id}/experiment.md`,root),'utf8'),JSON.parse(readFileSync(new URL(`${id}/setup.json`,root),'utf8')),'preview.svg');
}
function memory() {
  const data=new Map<string,string>();
  return {getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);}};
}

test('all former UI scenarios have validated local Guide recipes and authored content',()=>{
  for(const id of ['apollo-11','iss-close-up','northern-spain-eclipse']){
    const experiment=entry(id);
    assert.ok(experiment.title);assert.ok(experiment.summary);assert.match(experiment.body,/## /);
    assert.ok(readFileSync(new URL(`${id}/preview.svg`,root),'utf8').includes('<svg'));
    assert.doesNotThrow(()=>validateSimulationState(prepareExperiment(experiment.recipe,defaultSimulationState())));
  }
});

test('ISS recipe starts at its bundled epoch, tracks the true-size station and runs at real time',()=>{
  const state=prepareExperiment(entry('iss-close-up').recipe,defaultSimulationState());
  const view=state.views[0];
  assert.equal(state.time,satelliteSnapshots.iss.epoch);assert.equal(state.speed,REAL_TIME);assert.equal(state.playing,false);
  assert.equal(view.satelliteFocus,'iss');assert.equal(view.size,1);assert.equal(view.satelliteSizes?.iss,1);assert.equal(view.follow,true);
  assert.deepEqual(view.target,[0,0,0]);assert.equal(state.views.length,1);
});

test('eclipse recipe pairs physical-scale alignment and Oviedo views at bundled-model contact',()=>{
  const state=prepareExperiment(entry('northern-spain-eclipse').recipe,defaultSimulationState());
  assert.equal(state.time,SPAIN_ECLIPSE_TIME);assert.equal(state.playing,false);assert.equal(state.speed,1/1440);
  assert.equal(state.views.length,2);assert.equal(state.layout.kind,'split');
  assert.equal(state.views[0].cameraMode,'alignment');assert.equal(state.views[0].moonUmbra,true);
  assert.equal(state.views[1].cameraMode,'surface');assert.deepEqual(state.views[1].observer,OVIEDO);
  for(const view of state.views){assert.equal(view.size,1);assert.equal(view.moonScale,1);}
});

test('Apollo prepares paused and Stop restores the original session without mutating it',()=>{
  const before=defaultSimulationState();before.playing=true;
  const initial=structuredClone(before),next=prepareExperiment(entry('apollo-11').recipe,before);
  assert.equal(next.mission?.id,'apollo-11');assert.equal(next.mission.playing,false);assert.equal(next.mission.chapter,0);
  assert.deepEqual(stopMission(next),{...before,playing:false});assert.deepEqual(before,initial);
  assert.throws(()=>prepareExperiment(entry('apollo-11').recipe,next),/Stop the current mission/);
});

test('personal recipes survive a new catalogue instance and preserve all captured state and chart choices',()=>{
  const storage=memory(),before=prepareExperiment(entry('apollo-11').recipe,defaultSimulationState());
  before.mission!.elapsed=12;before.mission!.playing=true;
  const captured=captureRecipe(before,{from:'jupiter',to:'saturn',charts:true});
  const saved=personalExperiments(storage).save('My observation','Compare the views',captured);
  before.mission!.elapsed=23;
  const restored=personalExperiments(storage).list()[0];
  assert.deepEqual(restored.recipe,saved.recipe);
  const next=prepareExperiment(restored.recipe,defaultSimulationState());
  assert.equal(next.mission?.elapsed,12);assert.equal(next.mission.playing,false);
  assert.equal(restored.recipe.kind,'state');
  if(restored.recipe.kind==='state'){
    assert.deepEqual(restored.recipe.observation,{from:'jupiter',to:'saturn',charts:true});
    assert.deepEqual(next,{...restored.recipe.state,mission:{...restored.recipe.state.mission,playing:false},playing:false});
  }
  personalExperiments(storage).remove(saved.id);assert.equal(personalExperiments(storage).list().length,0);
});

test('invalid recipes and corrupt or unavailable personal storage fail without overwriting',()=>{
  assert.throws(()=>validateRecipe({kind:'mission',id:'unknown'}),/Unsupported/);
  assert.throws(()=>captureRecipe(defaultSimulationState(),{from:'unknown',to:'mars',charts:true}),/observations/);
  const valid=captureRecipe(defaultSimulationState(),{from:'earth',to:'mars',charts:false});
  let writes=0;
  const corrupt=personalExperiments({getItem:()=>'{broken',setItem:()=>{writes++;}});
  assert.throws(()=>corrupt.save('Test','',valid));assert.equal(writes,0);
  const denied=personalExperiments({getItem:()=>null,setItem:()=>{throw Error('Storage unavailable');}});
  assert.throws(()=>denied.save('Test','',valid),/Storage unavailable/);
  assert.throws(()=>authoredExperiment('test','no metadata',valid,''),/metadata/);
});

test('personal tile summaries stay bounded while retaining the complete investigation text',()=>{
  const repository=personalExperiments(memory()),question='Observe the changing distance. '.repeat(30);
  const saved=repository.save('Long investigation',question,captureRecipe(defaultSimulationState(),{from:'earth',to:'mars',charts:true}));
  assert.ok(saved.summary.length<=180);assert.equal(saved.body,question.trim());
  assert.equal(repository.list()[0].summary,saved.summary);
});
