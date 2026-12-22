import {authoredExperiment} from './experiments';
const texts=import.meta.glob('./content/*/experiment.md',{query:'?raw',import:'default',eager:true}) as Record<string,string>;
const setups=import.meta.glob('./content/*/setup.json',{import:'default',eager:true}) as Record<string,unknown>;
const images=import.meta.glob('./content/*/preview.svg',{query:'?url',import:'default',eager:true}) as Record<string,string>;
export const experiments=['apollo-11','iss-close-up','northern-spain-eclipse'].map(id=>{
  const folder=`./content/${id}`;
  return authoredExperiment(id,texts[`${folder}/experiment.md`],setups[`${folder}/setup.json`],images[`${folder}/preview.svg`]);
});
