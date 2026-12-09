import {readFile,appendFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
export async function openFollowHistory(file,channel){
 let contents='';
 try{contents=await readFile(file,'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}
 const greeted=new Set(contents.split('\n').filter(Boolean));
 return async userId=>{
  const key=createHash('sha256').update(channel+'\0'+userId).digest('hex');
  if(greeted.has(key))return false;
  greeted.add(key);
  try{await appendFile(file,key+'\n',{mode:0o600});}catch(e){greeted.delete(key);throw e;}
  return true;
 };
}
