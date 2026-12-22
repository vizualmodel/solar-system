import type {ProjectMetadata,ShellTheme} from '@vizualmodel/vizuallab-shell';
import application from '../../package.json';
export const project:ProjectMetadata={
  id:'vizualmodel/solar-system',title:'Solar Observatory',version:application.version,build:__MODEL_BUILD__,
  description:'Explore planets, moons and satellites through synchronized independent views and guided missions.',
  about:[{label:'Normal dataset',value:'JPL Horizons · 1990–2031 · J2000 ecliptic · UTC'},{label:'Model',value:'Approximate Keplerian propagation; guided mission reconstruction uses separate historical context.'}]
};
export const solarTheme:ShellTheme={
  background:'#080d14',surface:'#101721',surfaceRaised:'#18273a',text:'#c4cfdb',muted:'#748297',
  accent:'#dfbd89',borderColor:'#ffffff12',selectedBackground:'#dfbd8920',accentText:'#151c26',
  fontFamily:'"DM Sans", system-ui, sans-serif'
};
