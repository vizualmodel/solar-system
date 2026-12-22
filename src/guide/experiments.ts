import {byId} from '../lib/catalog';
import {missionById, startMission} from '../lib/mission';
import {validateSimulationState, type SimulationState} from '../lib/simulation-state';

export interface Observation {from:string;to:string;charts:boolean}
export type Recipe = {kind:'state';state:SimulationState;observation:Observation} | {kind:'mission';id:string};
export interface Experiment {
  id:string;title:string;summary:string;image:string;imageAlt:string;body:string;recipe:Recipe;personal:boolean;
}
export interface Storage {getItem(key:string):string|null;setItem(key:string,value:string):void}
const storageKey='solar.guide-experiments.v1';
const summary=(question:string)=>question.length>180?`${question.slice(0,177).trimEnd()}…`:question || 'Reopen this saved observation.';

export function validateRecipe(value:unknown):Recipe {
  const recipe=value as Recipe;
  if(recipe?.kind==='mission' && missionById.has(recipe.id))return {kind:'mission',id:recipe.id};
  if(recipe?.kind!=='state')throw Error('Unsupported experiment recipe.');
  const observation=recipe.observation;
  if(!observation || !Object.hasOwn(byId,observation.from) || !Object.hasOwn(byId,observation.to) || typeof observation.charts!=='boolean')throw Error('Invalid experiment observations.');
  return {kind:'state',state:validateSimulationState(recipe.state),observation:{...observation}};
}

/** Tile and page share the same Markdown metadata and validated exported setup. */
export function authoredExperiment(id:string,markdown:string,setup:unknown,image:string):Experiment {
  const match=/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]+)$/.exec(markdown);
  if(!match)throw Error(`Missing experiment metadata: ${id}`);
  const fields=Object.fromEntries(match[1].split(/\r?\n/).map(line=>{
    const field=/^(title|summary|image_alt): (.+)$/.exec(line);
    if(!field)throw Error(`Invalid experiment metadata: ${id}`);
    return [field[1],field[2]];
  }));
  if(!fields.title || !fields.summary || !fields.image_alt)throw Error(`Incomplete experiment: ${id}`);
  return {id,title:fields.title,summary:fields.summary,image,imageAlt:fields.image_alt,body:match[2].trim(),recipe:validateRecipe(setup),personal:false};
}

export function captureRecipe(state:SimulationState,observation:Observation):Recipe {
  return validateRecipe({kind:'state',state,observation});
}

/** Reruns always start paused; mission return state remains the captured state. */
export function prepareExperiment(recipe:Recipe,current:SimulationState):SimulationState {
  const valid=validateRecipe(recipe);
  const next=valid.kind==='mission'?startMission(current,valid.id):structuredClone(valid.state);
  next.playing=false;
  if(next.mission)next.mission.playing=false;
  return validateSimulationState(next);
}

export function personalExperiments(storage:Storage) {
  function list():Experiment[] {
    const raw=storage.getItem(storageKey);
    if(!raw)return [];
    const values=JSON.parse(raw) as Experiment[];
    if(!Array.isArray(values)||values.length>100)throw Error('Saved experiments are invalid.');
    const ids=new Set<string>();
    return values.map(value=>{
      if(!value || !/^personal-[a-z0-9-]+$/.test(value.id) || ids.has(value.id) || typeof value.title!=='string' || !value.title.trim() || value.title.length>120 || typeof value.body!=='string' || value.body.length>4000)throw Error('Invalid personal experiment.');
      ids.add(value.id);
      return {...value,summary:summary(value.body),image:'/images/objects/sun.jpg',imageAlt:'The Sun; personal setup has no result preview',recipe:validateRecipe(value.recipe),personal:true};
    });
  }
  return {
    list,
    save(title:string,question:string,recipe:Recipe) {
      title=title.trim();question=question.trim();
      if(!title || title.length>120 || question.length>4000)throw Error('Enter a title up to 120 characters and a question up to 4,000 characters.');
      const entries=list();
      if(entries.length>=100)throw Error('The personal experiment catalogue is full.');
      const value:Experiment={id:`personal-${crypto.randomUUID()}`,title,summary:summary(question),body:question,image:'/images/objects/sun.jpg',imageAlt:'The Sun; personal setup has no result preview',recipe:validateRecipe(recipe),personal:true};
      storage.setItem(storageKey,JSON.stringify([...entries,value]));
      return value;
    },
    remove(id:string) {storage.setItem(storageKey,JSON.stringify(list().filter(value=>value.id!==id)));}
  };
}
