import {createModelClient} from '@vizualmodel/bridge-model-client';
import {createBrowserActionAdapter} from './browser-adapter';
import {modelDescriptor} from './manifest';
import {withRecording,type RecordingSession} from '@vizualmodel/vizuallab-shell';
export function createBridgeClient(onEvent:(value:any)=>void,recording:RecordingSession){
  return createModelClient({...withRecording(modelDescriptor,()=>createBrowserActionAdapter(__MODEL_BUILD__,__MODEL_DATA__),recording),onEvent,inlinePrompts:true,trustedPrompts:true});
}
