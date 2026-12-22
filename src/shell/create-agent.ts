import {AgentSession,type RecordingSession} from '@vizualmodel/vizuallab-shell';
import {createBridgeClient} from '../model-integration/bridge-client';
import {conversationFeedback,failureFeedback} from '../model-integration/panel-feedback';

export function createSolarAgent(recording:RecordingSession) {
  let operate=false,connected=false,issueId='';
  return new AgentSession(onEvent=>createBridgeClient(event=>{
    onEvent(event);
    if(event.type==='connection'){connected=event.connected===true;operate=event.operate===true;}
    if(event.type==='conversation') {
      issueId='';onEvent({type:'notice',text:conversationFeedback(operate,event.resumed===true)});
    }
    if(event.type==='status' && ['error','failed'].includes(event.status)) {
      issueId ||= crypto.randomUUID();
      onEvent({id:issueId,type:'notice',text:failureFeedback(event.message,connected?operate?'control':'read':'disconnected')});
    }
  },recording));
}
