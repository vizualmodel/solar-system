<script lang="ts">
  import type {Experiment} from './experiments';
  let {entries,onOpen,onRun,onSave}:{entries:Experiment[];onOpen(entry:Experiment):void;onRun(entry:Experiment):void;onSave():void}=$props();
  let menu:HTMLDetailsElement;
  function focusTile(id:string) {menu.open=false;document.getElementById(`guide-tile-${id}`)?.focus();}
</script>
<section class="guide-catalogue">
  <header class="guide-heading"><div><h1 tabindex="-1">Discover</h1><p>Choose an investigation, or return to an observation you saved.</p></div><button class="primary" onclick={onSave}>Save current setup as experiment</button></header>
  <div class="guide-layout"><aside>
    <nav class="guide-index" aria-label="Experiments"><p class="guide-kicker">Experiments</p>{#each entries as entry}<button onclick={()=>focusTile(entry.id)}>{entry.title}{entry.personal?' · Personal':''}</button>{/each}</nav>
    <details class="guide-mobile-index" bind:this={menu}><summary>Experiments</summary><nav aria-label="Experiments menu">{#each entries as entry}<button onclick={()=>focusTile(entry.id)}>{entry.title}{entry.personal?' · Personal':''}</button>{/each}</nav></details>
  </aside><div class="guide-tiles">{#each entries as entry (entry.id)}
    <article class="guide-tile" id={`guide-tile-${entry.id}`} tabindex="-1" aria-label={entry.title}>
      <img src={entry.image} alt={entry.imageAlt}/><div class="guide-tile-copy"><p class="guide-kicker">{entry.personal?'Personal experiment':'Model experiment'}</p><h2>{entry.title}</h2><p>{entry.summary}</p>
        <div class="guide-actions"><button onclick={()=>onOpen(entry)}>Open experiment</button><button class="primary" onclick={()=>onRun(entry)}>Run experiment</button></div>
      </div>
    </article>
  {/each}</div></div>
</section>
