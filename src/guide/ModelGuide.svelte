<script lang="ts">
  import {onMount,tick} from 'svelte';
  import {get} from 'svelte/store';
  import {ShellHeader,type RecordingSession} from '@vizualmodel/vizuallab-shell';
  import {project} from '../shell/project';
  import type {SolarWorkspace} from '../shell/workspace.svelte';
  import type {createSolarAgent} from '../shell/create-agent';
  import {simulationState,status,save} from '../lib/store';
  import {workspaceUi} from '../lib/workspace-ui';
  import {waitForModelReady} from '../model-integration/readiness';
  import {experiments} from './content';
  import {captureRecipe,personalExperiments,prepareExperiment,type Experiment,type Recipe} from './experiments';
  import GuideDiscover from './GuideDiscover.svelte';
  import GuideArticle from './GuideArticle.svelte';
  import theory from './content/theory.md?raw';
  import './guide.css';

  let {panes,agent,recording,onVisibilityChange}: {panes:SolarWorkspace;agent:ReturnType<typeof createSolarAgent>;recording:RecordingSession;onVisibilityChange(open:boolean):void}=$props();
  const repository=personalExperiments({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
  let dialog:HTMLDialogElement;
  let chrome:HTMLDivElement;
  let chromeHeight=$state(180);
  let main:HTMLElement;
  let page=$state<'discover'|'experiment'|'theory'|'launch'|'save'>('discover');
  let selected=$state.raw<Experiment>(experiments[0]);
  let personal=$state.raw<Experiment[]>([]);
  const entries=$derived([...experiments,...personal]);
  let theme=$state('notebook');
  let error=$state('');
  let message=$state('');
  let busy=$state(false);
  let title=$state('');
  let question=$state('');
  let captured:Recipe;
  let saveFirst=$state(true);
  let returnPage:'discover'|'experiment'|'launch'='discover';
  let returnFocus:HTMLElement|null=null;

  function refresh() {
    try {personal=repository.list();} catch(cause) {error=`Could not load personal experiments: ${(cause as Error).message}`;}
  }
  function focusHeading() {main.querySelector<HTMLElement>('h1')?.focus({preventScroll:true});}
  export function open() {
    if(dialog.open)return;
    returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
    refresh();dialog.showModal();onVisibilityChange(true);focusHeading();
  }
  function closed() {
    onVisibilityChange(false);
    try {localStorage.setItem('solar.guide-seen.v1','seen');} catch { /* Guide works without storage. */ }
    const opener=returnFocus?.isConnected && returnFocus!==document.body && returnFocus.getClientRects().length?returnFocus:document.querySelector<HTMLElement>('[data-guide-opener]');
    opener?.focus({preventScroll:true});
  }
  async function navigate(next:typeof page) {
    page=next;error='';message='';await tick();dialog.scrollTop=0;focusHeading();
  }
  function inspect(entry:Experiment) {selected=entry;void navigate('experiment');}
  function requestRun(entry:Experiment) {selected=entry;saveFirst=true;void navigate('launch');}
  function capture() {
    window.dispatchEvent(new Event('solar:save-cameras'));
    const ui=get(workspaceUi);
    return captureRecipe(get(simulationState),{from:ui.from,to:ui.to,charts:ui.charts});
  }
  function beginSave() {
    captured=capture();title=get(simulationState).name;question='';
    returnPage=page==='launch'?'launch':page==='experiment'?'experiment':'discover';
    void navigate('save');
  }
  async function saveExperiment(event:SubmitEvent) {
    event.preventDefault();error='';
    try {repository.save(title,question,captured);refresh();await navigate(returnPage);message='Personal experiment saved in this browser.';}
    catch(cause) {error=`Could not save: ${(cause as Error).message}`;}
  }
  async function run() {
    if(busy)return;
    busy=true;error='';
    const before=capture(),previousUi={...get(workspaceUi)};
    let replaced=false;
    try {
      const current=get(simulationState);
      const next=prepareExperiment(selected.recipe,current);
      if(saveFirst){repository.save(`${current.name.slice(0,100)} · saved before run`,'Setup preserved before opening another experiment.',before);refresh();}
      simulationState.set(next);replaced=true;
      if(selected.recipe.kind==='state'){
        const observation=selected.recipe.observation;
        workspaceUi.update(ui=>({...ui,from:observation.from,to:observation.to,charts:observation.charts,settings:!observation.charts}));
        if(observation.charts)panes.select('charts');
      }
      await tick();await waitForModelReady();
      save();status.set(`${selected.title} · ready, paused · press ${next.mission?'Play mission':'Play'}`);
      page='experiment';dialog.close();
    } catch(cause) {
      if(replaced && before.kind==='state'){simulationState.set(before.state);workspaceUi.set(previousUi);}
      error=`Could not open experiment: ${(cause as Error).message}${replaced?' Previous session restored.':''}`;
    } finally {busy=false;}
  }
  async function remove() {
    try {repository.remove(selected.id);refresh();await navigate('discover');message='Personal experiment removed.';}
    catch(cause) {error=`Could not remove: ${(cause as Error).message}`;}
  }
  function download() {
    const url=URL.createObjectURL(new Blob([JSON.stringify(selected,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download=`${selected.id}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function changeTheme(event:Event) {
    theme=(event.currentTarget as HTMLSelectElement).value;
    try {localStorage.setItem('solar.guide-theme.v1',theme);} catch { /* Session-only theme. */ }
  }
  function containFocus(event:KeyboardEvent) {
    if(event.key!=='Tab')return;
    const controls=[...dialog.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select,textarea,summary')].filter(node=>node.getClientRects().length);
    const first=controls[0],last=controls.at(-1);
    if(event.shiftKey && (document.activeElement===first || document.activeElement?.tagName==='H1')){event.preventDefault();last?.focus();}
    else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first?.focus();}
  }
  onMount(()=>{
    const observer=new ResizeObserver(()=>chromeHeight=chrome.getBoundingClientRect().height);
    observer.observe(chrome);
    try {if(localStorage.getItem('solar.guide-theme.v1')==='observatory')theme='observatory';} catch { /* Notebook default. */ }
    let seen=false;
    try {seen=localStorage.getItem('solar.guide-seen.v1')==='seen';} catch { /* First-visit Guide. */ }
    if(!seen)open();
    return ()=>observer.disconnect();
  });
</script>

<dialog class="solar-guide" data-guide-theme={theme} bind:this={dialog} style:--guide-chrome-height={`${chromeHeight}px`} aria-label="Model Guide" onclose={closed} onkeydown={containFocus} oncancel={event=>{if(busy)event.preventDefault();}}>
  <div class="guide-chrome" bind:this={chrome}>
    <ShellHeader {project} {recording} agentStatus={agent.availability} agentOpen={panes.agent.open} modelOpen={panes.model.open} guideOpen={true}
      onGuide={()=>{if(!busy)dialog.close();}} onToggleModel={()=>{if(!busy){panes.modelVisibility(!panes.model.open);dialog.close();}}} onToggleAgent={()=>{if(!busy){panes.agentVisibility(!panes.agent.open);dialog.close();}}}/>
    <nav class="guide-nav" aria-label="Model Guide sections"><strong>The Model Guide</strong>
      <button aria-current={page!=='theory'?'page':undefined} disabled={busy} onclick={()=>navigate('discover')}>Discover</button>
      <button aria-current={page==='theory'?'page':undefined} disabled={busy} onclick={()=>navigate('theory')}>Theory</button>
      <button disabled={busy} onclick={()=>dialog.close()}>Back to model ↗</button>
      <label>Theme<select aria-label="Guide theme" value={theme} onchange={changeTheme}><option value="notebook">Field notebook</option><option value="observatory">Observatory</option></select></label>
    </nav>
  </div>
  <main bind:this={main}>
    {#if error}<p class="guide-notice guide-error" role="alert">{error}</p>{/if}
    {#if message}<p class="guide-notice" role="status">{message}</p>{/if}
    {#if page==='discover'}
      <GuideDiscover {entries} onOpen={inspect} onRun={requestRun} onSave={beginSave}/>
    {:else if page==='theory'}
      <article class="guide-reading"><img class="theory-image" src="/images/objects/earth.jpg" alt="Earth, one of the observatory’s planetary bodies"/><GuideArticle text={theory}/></article>
    {:else if page==='experiment'}
      <article class="guide-reading"><button onclick={()=>navigate('discover')}>← All experiments</button>
        <p class="guide-kicker">{selected.personal?'Personal experiment':'Model experiment'}</p><h1 tabindex="-1">{selected.title}</h1>
        <p class="guide-lede">{selected.summary}</p>
        <div class="guide-actions"><button class="primary" onclick={()=>requestRun(selected)}>Run experiment</button>
          <button onclick={beginSave}>Save current setup as experiment</button>
          {#if selected.personal}<button onclick={download}>Export experiment</button><button onclick={remove}>Remove personal experiment</button>{/if}
        </div>
        {#if selected.personal}<p class="guide-callout">This saves your setup and observation choices. It contains no recorded result. Rerunning opens the captured scene paused.</p>{/if}
        <GuideArticle text={selected.body}/>
      </article>
    {:else if page==='launch'}
      <section class="guide-reading"><button disabled={busy} onclick={()=>navigate('experiment')}>← Experiment details</button><p class="guide-kicker">Prepare an observation</p>
        <h1 tabindex="-1">{selected.title}</h1><p class="guide-lede">Open the saved setup, then use the timeline to play.</p>
        <div class="guide-callout"><h2>Keep your current work</h2><p>{selected.recipe.kind==='mission'?'Apollo keeps the current observatory session as its return state. Stop mission restores it, paused. Stop any active mission before starting Apollo again.':'This replaces the current date, range, speed, views and observation choices. The experiment opens paused.'}</p>
          <label class="guide-check"><input type="checkbox" bind:checked={saveFirst} disabled={busy}/>Save current setup as a personal experiment before opening</label>
          <p>Personal experiments are saved in this browser. You can also save a named experiment before continuing.</p>
          <div class="guide-actions"><button disabled={busy} onclick={beginSave}>Save current setup as experiment</button><button class="primary" disabled={busy} onclick={run}>{busy?'Preparing views…':'Open setup in model'}</button></div>
          <p role="status">{busy?'Waiting for the model views to become ready.':'Runs locally. No agent connection is needed.'}</p>
        </div>
      </section>
    {:else if page==='save'}
      <section class="guide-reading"><button onclick={()=>navigate(returnPage)}>← Back</button><h1 tabindex="-1">Save current setup as experiment</h1>
        <p>The camera poses, UTC date, playback settings, views and chart choices were captured when you opened this form. Rerunning starts paused.</p>
        <form class="guide-save" onsubmit={saveExperiment}><label>Name<input bind:value={title} required maxlength="120"/></label><label>What are you investigating? (optional)<textarea bind:value={question} maxlength="4000" rows="6"></textarea></label>
          <p>Stored in this browser. Saving works without an agent and does not run the experiment.</p><button class="primary" type="submit">Save experiment</button>
        </form>
      </section>
    {/if}
  </main>
  <footer class="guide-footer">VIZUALMODEL · SOLAR OBSERVATORY <span>Save a setup. Explore an observation.</span></footer>
</dialog>
