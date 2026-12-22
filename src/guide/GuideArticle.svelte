<script lang="ts">
  let {text}:{text:string}=$props();
  const paragraphs=$derived(text.trim().split(/\r?\n\s*\r?\n/));
</script>
<div class="guide-prose">
  {#each paragraphs as paragraph}
    {#if paragraph.startsWith('## ')}<h2>{paragraph.slice(3)}</h2>
    {:else if paragraph.startsWith('# ')}<h1 tabindex="-1">{paragraph.slice(2)}</h1>
    {:else}<p>{paragraph}</p>{/if}
  {/each}
</div>
