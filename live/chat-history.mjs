import {appendFile,readFile,rename,writeFile} from 'node:fs/promises';

// The adapter feeds one event at a time. Store only IDs for the current room.
export async function openChatHistory(file,room){
 const header=JSON.stringify(String(room));
 let saved='';
 try{saved=await readFile(file,'utf8');}catch(err){if(err.code!=='ENOENT')throw err;}
 const [previous,...ids]=saved.split('\n');
 if(previous!==header){
  const temporary=new URL(file.href+'.tmp');
  await writeFile(temporary,header+'\n',{mode:0o600});
  await rename(temporary,file);
 }
 const seen=new Set(previous===header?ids.filter(Boolean):[]);
 return async id=>{
  const key=JSON.stringify(String(id));
  if(seen.has(key))return false;
  await appendFile(file,key+'\n',{mode:0o600});
  seen.add(key);
  return true;
 };
}
