import {createServer} from 'node:http';
import {readFile, appendFile, mkdir, stat} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {services} from './src/content.mjs';

const root=fileURLToPath(new URL('./dist/',import.meta.url));
const supported=new Set([...services.map(s=>s.id),'unknown']);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
const fields={name:[1,100],email:[3,254],phone:[0,40],property:[1,20],service:[1,30],contact:[1,20],location:[1,160],message:[10,1500]};
export function validateRequest(value) {
  if (!value || typeof value!=='object' || Array.isArray(value)) return {error:'Invalid request.'};
  const data={};
  for (const [field,[min,max]] of Object.entries(fields)) {
    const raw=value[field]??'';
    if (typeof raw!=='string') return {error:'Invalid '+field+'.'};
    const text=raw.trim();
    if (text.length<min||text.length>max) return {error:'Please check '+field+'.'};
    data[field]=text;
  }
  if (!/^\S+@\S+\.\S+$/.test(data.email)) return {error:'Enter a valid email.'};
  if (!['Home','Business','Other'].includes(data.property)||!supported.has(data.service)||!['Email','Phone'].includes(data.contact)) return {error:'Select valid service and property options.'};
  if (data.contact==='Phone' && !data.phone) return {error:'Enter a phone number or select email.'};
  if (value.consent!==true) return {error:'Consent is required.'};
  return {data:{...data,consent:true}};
}
const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"};
function json(res,status,body){res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));}
async function readJSON(req){
  let size=0;const chunks=[];
  for await (const chunk of req){size+=chunk.length;if(size>12_000)throw new Error('TOO_LARGE');chunks.push(chunk);}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function createApp({dataDir=resolve('data'),acceptsRequests=process.env.ENABLE_REQUESTS==='1'}={}){
  const limits=new Map();
  return createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost');
    try{
      if(url.pathname==='/api/status'&&req.method==='GET') return json(res,200,{acceptsRequests});
      if(url.pathname==='/api/requests'){
        if(req.method!=='POST')return json(res,405,{error:'Method not allowed.'});
        if(!acceptsRequests)return json(res,503,{error:'Request intake is not enabled.'});
        const origin=req.headers.origin;
        if(origin){let parsed;try{parsed=new URL(origin);}catch{return json(res,403,{error:'Origin not allowed.'});}if(parsed.host!==req.headers.host)return json(res,403,{error:'Origin not allowed.'});}
        if(!req.headers['content-type']?.startsWith('application/json'))return json(res,415,{error:'JSON required.'});
        const key=req.socket.remoteAddress||'local', now=Date.now();
        for(const [ip,entry] of limits)if(entry.until<=now)limits.delete(ip);
        const rate=limits.get(key)||{count:0,until:now+60000};
        if(rate.count>=8)return json(res,429,{error:'Too many requests. Try again shortly.'});
        rate.count++;limits.set(key,rate);
        let value;try{value=await readJSON(req);}catch(e){return json(res,e.message==='TOO_LARGE'?413:400,{error:'Invalid request body.'});}
        const validation=validateRequest(value);if(validation.error)return json(res,400,validation);
        const reference='NW-'+randomUUID().slice(0,12).toUpperCase();
        const entry={reference,receivedAt:new Date().toISOString(),status:'new',...validation.data};
        await mkdir(dataDir,{recursive:true,mode:0o700});
        await appendFile(resolve(dataDir,'requests.jsonl'),JSON.stringify(entry)+'\n',{encoding:'utf8',mode:0o600});
        return json(res,201,{reference});
      }
      if(req.method!=='GET'&&req.method!=='HEAD') return json(res,405,{error:'Method not allowed.'});
      let pathname;try{pathname=decodeURIComponent(url.pathname);}catch{return json(res,400,{error:'Invalid URL.'});}
      const aliases={'/':'/index.html','/about':'/about.html','/services':'/services.html','/contact':'/contact.html'};
      pathname=aliases[pathname]||pathname;
      const path=resolve(root,'.'+pathname);
      if(!path.startsWith(root.endsWith(sep)?root:root+sep)||!mime[extname(path)])return json(res,404,{error:'Not found.'});
      let info;try{info=await stat(path);}catch{return json(res,404,{error:'Not found.'});}
      if(!info.isFile())return json(res,404,{error:'Not found.'});
      const content=await readFile(path);
      res.writeHead(200,{...headers,'Content-Type':mime[extname(path)],'Content-Length':content.length,'Cache-Control':pathname.startsWith('/assets/')?'public,max-age=3600':'no-cache'});
      res.end(req.method==='HEAD'?undefined:content);
    }catch{json(res,500,{error:'Unable to complete the request. Please try again.'});}
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const port=Number(process.env.PORT||3000);
 createApp().listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Nestward running on port '+port));
}
