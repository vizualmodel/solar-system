<script lang="ts">
  import {simulationState,save} from '../lib/store';
  import {defaultSimulationState} from '../lib/simulation-state';
  import ScenePreview from './ScenePreview.svelte';
  let {onexport,onimport}:{onexport():void;onimport():void}=$props();
</script>
<div class="session-panel">
  <label>Simulation name<input aria-label="SimulationState name" disabled={!!$simulationState.mission} maxlength="120" value={$simulationState.name} onchange={event=>simulationState.update(state=>({...state,name:event.currentTarget.value}))}/></label>
  <h2>Saved session</h2><ScenePreview/><div class="session-actions">
    <button onclick={save}>Save session</button><button onclick={onexport}>Export simulation state</button>
    <button disabled={!!$simulationState.mission} onclick={onimport}>Import simulation state</button>
    <button disabled={!!$simulationState.mission} title="Export the current session before starting a new one" onclick={()=>{onexport();simulationState.set(defaultSimulationState());save();}}>New session</button>
  </div>
</div>
<style>
  .session-panel {height:100%;overflow:auto;padding:16px;}
  label {display:grid;gap:8px;}
  h2 {font-size:14px;margin:20px 0 12px;}
  .session-actions {display:flex;gap:8px;flex-wrap:wrap;}
</style>
