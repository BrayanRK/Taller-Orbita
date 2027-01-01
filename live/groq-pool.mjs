const DEFAULT_MODEL='qwen/qwen3.8-27b';

function csvEnv(name){
 return String(process.env[name]||'').split(',').map(s=>s.trim()).filter(Boolean);
}

const callTimestamps=[];
let keyIdx=0;
let modelIdx=0;

function maxPerMin(){
 const n=Number(process.env.GROQ_MAX_PER_MIN);
 return Number.isFinite(n) && n>0?n:18;
}

function checkRateLimit(){
 const now=Date.now();
 while(callTimestamps.length && now-callTimestamps[0]>60000)callTimestamps.shift();
 if(callTimestamps.length>=maxPerMin())return false;
 callTimestamps.push(now);
 return true;
}

function getKeys(){
 const list=csvEnv('GROQ_API_KEYS');
 if(list.length)return list;
 return process.env.GROQ_API_KEY?[process.env.GROQ_API_KEY.trim()]:[];
}

function getModels(){
 const list=csvEnv('GROQ_MODELS');
 if(list.length)return list;
 return [process.env.GROQ_MODEL||DEFAULT_MODEL];
}

export function hasAiProvider(){
 return getKeys().length>0 || Boolean(process.env.OPENAI_FALLBACK_URL && process.env.OPENAI_FALLBACK_KEY);
}

async function callOpenAiCompatible(url,apiKey,model,messages,opts={}){
 const body={model,temperature:opts.temperature??0.85,max_completion_tokens:opts.maxTokens||260,messages};
 if(model.startsWith('qwen/'))body.reasoning_effort='none';
 else if(model.startsWith('openai/'))body.reasoning_effort='low';
 const res=await fetch(url,{
  method:'POST',
  headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},
  signal:AbortSignal.timeout(opts.timeoutMs||8000),
  body:JSON.stringify(body)
 });
 if(!res.ok)throw Error('AI HTTP '+res.status);
 const text=(await res.json()).choices?.[0]?.message?.content?.trim();
 if(!text)throw Error('Respuesta vacía');
 return text;
}

export async function askPool(messages,opts={}){
 if(!checkRateLimit())throw Error('Tope de llamadas por minuto alcanzado');
 const keys=getKeys();
 const models=getModels();
 let lastErr=null;

 if(keys.length){
  const total=Math.max(keys.length,models.length);
  for(let attempt=0;attempt<total;attempt++){
   const k=keys[(keyIdx+attempt)%keys.length];
   const m=models[(modelIdx+attempt)%models.length];
   try{
    const text=await callOpenAiCompatible('https://api.groq.com/openai/v1/chat/completions',k,m,messages,opts);
    keyIdx=(keyIdx+attempt+1)%keys.length;
    modelIdx=(modelIdx+attempt)%models.length;
    return text;
   }catch(err){
    lastErr=err;
   }
  }
 }

 if(process.env.OPENAI_FALLBACK_URL && process.env.OPENAI_FALLBACK_KEY){
  const fallbackModel=process.env.OPENAI_FALLBACK_MODEL||'gpt-4o-mini';
  return await callOpenAiCompatible(process.env.OPENAI_FALLBACK_URL,process.env.OPENAI_FALLBACK_KEY,fallbackModel,messages,opts);
 }

 throw lastErr||Error('Sin proveedor de IA configurado');
}
