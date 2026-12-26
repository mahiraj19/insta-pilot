import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {root,data,readJSON,writeJSON,settingsPath,historyPath,dayIST,generate,render,missingCredentials,uploadImage,publish} from './core.js';
const live=process.env.LIVE_PUBLISH==='true';
const ci=process.env.GITHUB_ACTIONS==='true';
const day=dayIST();
const file=live?historyPath:path.join(data,'local-history.json');
function git(...args){execFileSync('git',args,{cwd:root,stdio:'inherit'});}
async function checkpoint(records,description){
 await writeJSON(file,records);
 if(live){git('add','data/history.json');git('commit','-m',description);git('push');}
}
async function run(){
 const config=await readJSON(settingsPath);
 if(!config.enabled){console.log('Automation paused');return;}
 if(live&&!ci)throw Error('Live publishing is only supported in the configured GitHub workflow.');
 if(live&&missingCredentials().length)throw Error('Missing credentials: '+missingCredentials().join(', '));
 let records;try{records=await readJSON(file)}catch(e){if(!live&&e.code==='ENOENT')records=[];else throw e;}
 if(records.some(p=>p.day===day)){console.log('Today already has a record. No second post attempted.');return;}
 const past=live?records:[...await readJSON(historyPath),...records];
 const post=await generate(past);
 const jpg=await render(post.quote);
 if(!live){
  await fs.writeFile(path.join(data,'preview.jpg'),jpg);
  await checkpoint([...records,{...post,day,status:'dry-run',createdAt:new Date().toISOString()}],'Dry run');
  console.log('Dry run complete. No Instagram post was published.');return;
 }
 const record={...post,day,status:'reserved',createdAt:new Date().toISOString()};
 records.push(record);
 await checkpoint(records,'Reserve daily Instagram post '+day);
 try{
  const url=await uploadImage(jpg,day);
  record.imageUrl=url;record.status='upload-complete';
  await checkpoint(records,'Record uploaded image '+day);
  const mediaId=await publish(url,post.caption,async id=>{
    record.containerId=id;record.status='publishing';
    await checkpoint(records,'Record Instagram container '+day);
  });
  record.mediaId=mediaId;record.status='published';
  await checkpoint(records,'Record published Instagram post '+day);
  console.log('Instagram publication confirmed.');
 }catch(e){
  record.status='needs-review';record.note='Check Instagram and workflow logs before retrying.';
  try{await checkpoint(records,'Flag daily post for review '+day);}catch{console.error('Unable to save final status; the reservation still prevents automatic retries.');}
  throw e;
 }
}
const lock=path.join(data,'daily.lock');
let handle;
try{handle=await fs.open(lock,'wx');await run();}
catch(e){console.error(e.message);process.exitCode=1;}
finally{if(handle){await handle.close();await fs.unlink(lock);}}
