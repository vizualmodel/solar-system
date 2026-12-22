<script lang="ts">
  import {ExperimentPreview} from '@vizualmodel/vizuallab-shell';
  import {simulationState} from '../lib/store';
  import {sceneConfiguration,sceneIdentity,solarCaptureModelId} from './recording';
  const configuration=$derived(sceneConfiguration($simulationState));
  let id=$state('');
  $effect(()=>{let canceled=false;void sceneIdentity(configuration).then(value=>{if(!canceled)id=value;});return()=>{canceled=true;};});
</script>
{#if id}<ExperimentPreview modelId={solarCaptureModelId} experimentId={id} alt="Personal preview of this observatory scene"/>{/if}
