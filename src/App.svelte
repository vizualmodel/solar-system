<script lang="ts">
 import {onMount,untrack} from 'svelte';
 import {Orbit} from 'lucide-svelte';
 import {VizualLabShell,ThemeProvider,type ShellTab} from '@vizualmodel/vizuallab-shell';
 import {simulationState,status,save,startClock} from './lib/store';
 import {workspaceUi} from './lib/workspace-ui';
 import {validateSimulationState} from './lib/simulation-state';
 import {positions,type Ephemeris} from './lib/ephemeris';
 import {withSatellitePositions} from './lib/satellites';
 import {agentState} from './model-integration/agent-state';
 import ViewTree from './components/ViewTree.svelte';
 import Settings from './components/Settings.svelte';
 import Charts from './components/Charts.svelte';
 import Timeline from './components/Timeline.svelte';
 import MissionViewport from './components/MissionViewport.svelte';
 import MissionTimeline from './components/MissionTimeline.svelte';
 import SessionPanel from './shell/SessionPanel.svelte';
 import Sources from './shell/Sources.svelte';
 import {SolarWorkspace,type SolarTab} from './shell/workspace.svelte';
 import {createSolarAgent} from './shell/create-agent';
 import {project,solarTheme} from './shell/project';
 import {focus} from './lib/focus';
 import {createSolarRecording} from './shell/recording';
 import ModelGuide from './guide/ModelGuide.svelte';
 const panes=new SolarWorkspace();
 let data=$state.raw<Ephemeris|null>(null),error=$state('');let fileInput:HTMLInputElement;
 const capture=createSolarRecording(()=>data);
 const agent=createSolarAgent(capture.recording);
 let shell=$state<{setAbout(open:boolean):void}>();
 let guide:ModelGuide;
 let guideOpen=$state(false);
 const tabs=$derived<readonly ShellTab[]>([
  {id:'scene',label:'Display',disabled:!!$simulationState.mission},
  {id:'camera',label:'Camera',disabled:!!$simulationState.mission},
  {id:'charts',label:'Charts',disabled:!!$simulationState.mission},
  {id:'session',label:'Session'}
 ]);
 $effect(()=>{const ui=$workspaceUi;untrack(()=>panes.receive(ui));});
 $effect(()=>{if(shell)shell.setAbout($workspaceUi.about);});
 $effect(()=>{if($simulationState.mission && panes.tab!=='session')panes.select('session');});
 $effect(()=>agentState.set({connected:agent.connected,ready:agent.conversationReady}));
 onMount(()=>{let disposed=false;const close=()=>{if(!disposed){agent.dispose();disposed=true;}};window.addEventListener('pagehide',close);return()=>{window.removeEventListener('pagehide',close);close();};});
 onMount(()=>()=>capture.dispose());
 const simulationTime=$derived($simulationState.time);
 const physicalPositions=$derived(data?withSatellitePositions(positions(data,simulationTime),simulationTime):{});
 onMount(()=>startClock());
 // Guided missions have their own historical context; load the modern dataset
 // only when returning to the normal workspace, avoiding competing startup work.
 $effect(()=>{if($simulationState.mission||data)return;const abort=new AbortController();error='';fetch('/data/ephemeris.json',{signal:abort.signal}).then(r=>{if(!r.ok)throw new Error('Orbital data unavailable');return r.json();}).then(d=>{if(!abort.signal.aborted)data=d;}).catch(e=>{if(e.name!=='AbortError')error=e.message;});return()=>abort.abort();});
 function exportSession(){save();const url=URL.createObjectURL(new Blob([JSON.stringify($simulationState,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='solar-simulation-state.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function importSession(event:Event){const input=event.target as HTMLInputElement;const file=input.files?.[0];if(!file)return;try{if(file.size>100000)throw new Error('Simulation state file is too large.');const next=validateSimulationState(JSON.parse(await file.text()));next.playing=false;if(next.mission)next.mission.playing=false;simulationState.set(next);save();status.set('Simulation state imported · paused');}catch(e){status.set(`Import failed: ${(e as Error).message}`);}input.value='';}
</script>
<svelte:head><meta name="description" content="A personal solar observatory. Explore the planets and moons through synchronized, independent views."/></svelte:head>
<ThemeProvider theme={solarTheme}>
 <VizualLabShell bind:this={shell} {project} workspace={panes} {agent} {tabs} selectedTab={panes.tab} recording={capture.recording}
   {guideOpen} onGuide={()=>guide.open()}
   onSelectTab={id=>panes.select(id as SolarTab)}
   onModelVisibilityChange={open=>panes.modelVisibility(open)}
   onAgentVisibilityChange={open=>panes.agentVisibility(open)}
   onAboutVisibilityChange={open=>{if($workspaceUi.about!==open)workspaceUi.update(ui=>({...ui,about:open}));}}>
  {#snippet visualization()}<div class="solar-content solar-visualization"><div class="view-area">{#if $simulationState.mission}<MissionViewport/>{:else if error}<div class="loading"><h2>Unable to load the observatory</h2><p>{error}. Run <code>npm run data</code> to restore the bundled data.</p><button onclick={()=>location.reload()}>Retry</button></div>{:else if data}<ViewTree node={$simulationState.layout} {data} positions={physicalPositions}/>{:else}<div class="loading"><Orbit size={40}/><h2>Preparing your observatory</h2><p>Loading orbital elements from the local dataset…</p></div>{/if}</div></div>{/snippet}
  {#snippet modelUI(tab)}<div class="solar-content solar-model-ui">
   {#if tab==='scene' || tab==='camera'}
    {#if !$simulationState.mission}
     {#if tab==='camera'}<div class="camera-shortcuts"><label>Active view<select aria-label="Active view" value={$simulationState.active} onchange={event=>simulationState.update(state=>({...state,active:event.currentTarget.value}))}>{#each $simulationState.views as view,index}<option value={view.id}>View {index+1}</option>{/each}</select></label>
      <div class="button-row"><button onclick={()=>focus($simulationState.active,'sun')}>Solar system</button><button onclick={()=>focus($simulationState.active,'earth')}>Earth &amp; Moon</button><button onclick={()=>focus($simulationState.active,'saturn')}>Saturn</button></div>
     </div>{/if}
     <Settings positions={physicalPositions} section={tab}/>
    {/if}
   {:else if tab==='charts'}{#if !$simulationState.mission&&data}<Charts {data}/>{/if}
   {:else if tab==='session'}<SessionPanel onexport={exportSession} onimport={()=>fileInput.click()}/>{/if}
  </div>{/snippet}
  {#snippet bottomBar()}<div class="solar-content solar-bottom">{#if $simulationState.mission}<MissionTimeline/>{:else}<Timeline/>{/if}<div class="solar-status" role="status">{$status}</div></div>{/snippet}
  {#snippet aboutDetails()}<div class="solar-content"><Sources/></div>{/snippet}
 </VizualLabShell>
 <ModelGuide bind:this={guide} {panes} {agent} recording={capture.recording} onVisibilityChange={open=>guideOpen=open}/>
</ThemeProvider>
<input hidden type="file" accept="application/json,.json" bind:this={fileInput} onchange={importSession}/>
{#if import.meta.env.MODE === 'model-development'}{#await import('../model-service/Connection.svelte') then module}<module.default recording={capture.recording}/>{/await}{/if}
<style>
 .solar-visualization {position:relative;display:flex;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;}
 .solar-model-ui {display:flex;flex-direction:column;height:100%;min-height:0;overflow:auto;}
 .camera-shortcuts {padding:12px;display:grid;gap:8px;}
 .camera-shortcuts label {display:grid;gap:6px;}
 .solar-status {padding:4px 12px;color:var(--muted);font-size:10px;overflow-wrap:anywhere;}
 .solar-bottom {container-type:inline-size;}
</style>
