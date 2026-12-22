<script lang="ts">
  import { onMount } from 'svelte';
  import { startClient } from './client';
  import type {RecordingSession} from '@vizualmodel/vizuallab-shell';
  let {recording}:{recording:RecordingSession}=$props();
  // Application-owned MCP acknowledgement and state restoration, without an agent UI.
  onMount(()=>startClient(recording));
</script>
