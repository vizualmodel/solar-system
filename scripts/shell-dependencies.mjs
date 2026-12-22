import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

// Compare installed package bytes with retained npm artifacts, never sibling repos.
// Only regular npm tar members are read; nothing is extracted or executed.
function members(bytes) {
  const tar = gunzipSync(bytes, {maxOutputLength:8 * 1024 * 1024});
  const files = new Map();
  for (let offset=0;offset+512<=tar.length;) {
    const header=tar.subarray(offset,offset+512);
    if(header.every(byte=>byte===0))break;
    const text=(start,end)=>header.subarray(start,end).toString().replace(/\0.*$/,'');
    const name=[text(345,500),text(0,100)].filter(Boolean).join('/');
    const size=Number.parseInt(text(124,136).trim(),8);
    if(!Number.isSafeInteger(size)||size<0||offset+512+size>tar.length)throw Error('Invalid retained package size.');
    if([0,48].includes(header[156])) {
      if(!name.startsWith('package/')||name.split('/').includes('..')||files.has(name.slice(8)))throw Error('Invalid retained package member.');
      files.set(name.slice(8),tar.subarray(offset+512,offset+512+size));
    }
    offset+=512+Math.ceil(size/512)*512;
  }
  if(!files.has('package.json'))throw Error('Retained package metadata missing.');
  return files;
}

export function shellDependencies(root=fileURLToPath(new URL('../',import.meta.url))) {
  const read=file=>fs.readFileSync(path.join(root,file));
  const project=JSON.parse(read('package.json'));
  const lock=JSON.parse(read('package-lock.json'));
  const artifacts=JSON.parse(read('review-dependencies/artifacts.json'));
  return Object.entries(artifacts).map(([name,artifact])=>{
    const declared=`file:review-dependencies/${artifact.filename}`;
    const directory=`node_modules/${name}`;
    const locked=lock.packages[directory];
    if(project.dependencies[name]!==declared||locked?.resolved!==declared)throw Error(`Retained package lock differs: ${name}`);
    const bytes=read(declared.slice(5));
    const integrity=`sha512-${createHash('sha512').update(bytes).digest('base64')}`;
    if(hash(bytes)!==artifact.sha256||integrity!==locked.integrity)throw Error(`Retained package integrity differs: ${name}`);
    if(fs.lstatSync(path.join(root,directory)).isSymbolicLink())throw Error(`Linked package is not qualified: ${name}`);
    const packed=members(bytes), files={};
    for(const [file,content] of packed) {
      if(hash(read(`${directory}/${file}`))!==hash(content))throw Error(`Installed package differs: ${name}/${file}`);
      files[file]=hash(content);
    }
    const installed=JSON.parse(read(`${directory}/package.json`));
    if(installed.name!==name||installed.version!==artifact.version||locked.version!==artifact.version)throw Error(`Installed package version differs: ${name}`);
    return {name,version:installed.version,tarball:artifact.filename,sha256:artifact.sha256,integrity,files};
  });
}
