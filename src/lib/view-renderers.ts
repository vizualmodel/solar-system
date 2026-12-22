import type {SolarRenderer} from './renderer';

// Only visible viewport renderers register here; isolated exporters never do.
const views=new Map<string,SolarRenderer>();
export function viewRenderer(id:string) {return views.get(id);}
export function registerViewRenderer(id:string,renderer:SolarRenderer) {
 views.set(id,renderer);
 return()=>{if(views.get(id)===renderer)views.delete(id);};
}
