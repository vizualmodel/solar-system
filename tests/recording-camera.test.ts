import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {SolarRenderer} from '../src/lib/renderer';
import {registerViewRenderer,viewRenderer} from '../src/lib/view-renderers';
import {defaultSimulationState} from '../src/lib/simulation-state';

test('capture reads the selected mounted view and stale cleanup cannot unregister its replacement',()=>{
 const first=Object.create(SolarRenderer.prototype),second=Object.create(SolarRenderer.prototype),replacement=Object.create(SolarRenderer.prototype);
 const releaseFirst=registerViewRenderer('first',first),releaseSecond=registerViewRenderer('second',second);
 assert.equal(viewRenderer('first'),first);assert.equal(viewRenderer('second'),second);
 const releaseReplacement=registerViewRenderer('first',replacement);
 releaseFirst();assert.equal(viewRenderer('first'),replacement);
 releaseSecond();assert.equal(viewRenderer('second'),undefined);
 releaseReplacement();assert.equal(viewRenderer('first'),undefined);
});

for(const mode of ['orbit','alignment','surface'] as const)test(`live ${mode} capture follows effective pose/lens without writing the source or using stale stored camera`,()=>{
 const sourceConfig={...defaultSimulationState().views[0],focus:'earth',follow:true,cameraMode:mode,observer:{latitude:43,longitude:-5,altitude:0}};
 const sourceCamera=new PerspectiveCamera(2,2.1,1e-11,2000);sourceCamera.position.set(.1,.2,.3);sourceCamera.up.set(0,0,1);sourceCamera.zoom=1.4;sourceCamera.lookAt(.01,.02,0);sourceCamera.updateProjectionMatrix();
 const source=Object.assign(Object.create(SolarRenderer.prototype),{config:sourceConfig,camera:sourceCamera,controls:{target:new Vector3(.01,.02,0)},disposed:false});
 const sourceBefore={camera:sourceCamera.toJSON(),config:structuredClone(sourceConfig),target:source.controls.target.toArray()};
 const outputConfig={...defaultSimulationState().views[0],size:99,labels:false};
 const output=Object.assign(Object.create(SolarRenderer.prototype),{config:outputConfig,camera:new PerspectiveCamera(),controls:{target:new Vector3()},width:640,height:360});
 output.followCaptureCamera(source);
 assert.deepEqual(output.camera.position,sourceCamera.position);assert.deepEqual(output.camera.quaternion.toArray(),sourceCamera.quaternion.toArray());assert.deepEqual(output.camera.up,sourceCamera.up);
 assert.equal(output.camera.fov,2);assert.equal(output.camera.zoom,1.4);assert.equal(output.camera.near,1e-11);assert.equal(output.camera.far,2000);assert.equal(output.camera.aspect,640/360);
 assert.equal(output.config.focus,'earth');assert.equal(output.config.cameraMode,mode);assert.equal(output.config.size,99);assert.equal(output.config.labels,false);
 assert.notDeepEqual(output.camera.position.toArray(),sourceConfig.camera);
 assert.deepEqual({camera:sourceCamera.toJSON(),config:sourceConfig,target:source.controls.target.toArray()},sourceBefore);
 source.disposed=true;assert.throws(()=>output.followCaptureCamera(source),/closed/);
});
