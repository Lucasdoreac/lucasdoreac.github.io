import {runJob} from './job.mjs';
let started=false;
self.addEventListener('message',async e=>{
 if(started)return;started=true;const {id,files,url}=e.data??{};
 if(!Number.isSafeInteger(id))return;
 try{const result=await runJob({files,url});self.postMessage({id,kind:'result',result})}
 catch(err){self.postMessage({id,kind:'error',message:typeof err?.message==='string'?err.message.slice(0,300):'Análise interrompida.'})}
});
