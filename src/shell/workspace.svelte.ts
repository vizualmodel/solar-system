import {WorkspacePanes} from '@vizualmodel/vizuallab-shell';
import {workspaceUi} from '../lib/workspace-ui';
import {get} from 'svelte/store';

export type SolarTab='scene'|'camera'|'charts'|'session';
type Ui=Parameters<typeof workspaceUi.set>[0];

/** Legacy UI commands remain model-owned; pane geometry belongs to the shell. */
export class SolarWorkspace extends WorkspacePanes {
  tab=$state<SolarTab>('scene');
  private previous:Ui|undefined;
  receive(ui:Ui) {
    const previous=this.previous;
    this.previous={...ui};
    this.agent.open=ui.companion;
    if(!previous || ui.settings!==previous.settings || ui.charts!==previous.charts || ui.tab!==previous.tab) {
      if(ui.charts && (!previous?.charts || !ui.settings)) {this.tab='charts';this.show('model');}
      else if(ui.settings) {this.tab=ui.tab;this.show('model');}
      else if(previous?.settings || previous?.charts)this.model.open=false;
    }
    // One Model UI pane replaces two independently positioned overlays.
    if(ui.settings && ui.charts)this.select('charts');
  }
  select(tab:SolarTab) {
    this.tab=tab;this.show('model');
    // Legacy "settings" now reports the Model UI, including its Session tab.
    this.write({settings:tab!=='charts',charts:tab==='charts',...(tab==='scene'||tab==='camera'?{tab}:{})});
  }
  modelVisibility(open:boolean) {
    this.model.open=open;
    if(open)this.select(this.tab);
    else this.write({settings:false,charts:false});
  }
  agentVisibility(open:boolean) {this.agent.open=open;this.write({companion:open});}
  private write(patch:Partial<Ui>) {
    const value={...get(workspaceUi),...patch};this.previous={...value};workspaceUi.set(value);
  }
}
