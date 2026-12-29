import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp,validateRequest} from '../server.mjs';
const example={name:'Sample Tester',email:'tester@example.com',phone:'',property:'Home',service:'termite',contact:'Email',location:'Test area',message:'Example inspection request for testing.',consent:true};
test('All four pages, navigation, assets, and fifteen homepage sections',async()=>{
 const pages=['index.html','about.html','services.html','contact.html'];
 for(const page of pages){
  const html=await readFile(new URL('../dist/'+page,import.meta.url),'utf8');
  assert.match(html,/<main id="main">/); assert.match(html,/footer-grid/);
  for(const file of ['/','/about.html','/services.html','/contact.html']) assert.ok(html.includes('href="'+file+'"'));
  for(const m of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))await access(new URL('../dist'+m[1],import.meta.url));
  if(page==='index.html')assert.equal((html.match(/<section\b/g)||[]).length,15);
 }
});
test('Reject incomplete requests and invalid contact options',()=>{
 assert.ok(validateRequest({}).error); assert.ok(validateRequest({...example,consent:false}).error);
 assert.ok(validateRequest({...example,email:'bad'}).error);assert.ok(validateRequest({...example,contact:'Phone'}).error);
 assert.ok(validateRequest({...example,service:'bad'}).error); assert.equal(validateRequest(example).data.name,'Sample Tester');
});
test('Node HTTP site renders pages; request persists outside web root',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'nestward-'));
 const app=createApp({dataDir:dir,acceptsRequests:true});
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+app.address().port;
 try{
  for(const path of ['/','/about.html','/services.html','/contact.html','/assets/logo.svg'])assert.equal((await fetch(base+path)).status,200);
  assert.deepEqual(await(await fetch(base+'/api/status')).json(),{acceptsRequests:true});
  const bad=await fetch(base+'/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({})});assert.equal(bad.status,400);
  const result=await fetch(base+'/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(example)});
  assert.equal(result.status,201);const {reference}=await result.json();assert.ok(reference.startsWith('NW-'));
  const record=JSON.parse((await readFile(join(dir,'requests.jsonl'),'utf8')).trim());assert.equal(record.reference,reference);assert.equal(record.email,example.email);
  assert.equal((await fetch(base+'/data/requests.jsonl')).status,404);
  assert.equal((await fetch(base+'/api/requests',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://other.invalid'},body:JSON.stringify(example)})).status,403);
 }finally{await new Promise(resolve=>app.close(resolve));await rm(dir,{recursive:true,force:true});}
});
test('Request intake is disabled by default and never claims a submission',async()=>{
 const app=createApp({acceptsRequests:false});await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
 try{
  const base='http://127.0.0.1:'+app.address().port;
  assert.deepEqual(await(await fetch(base+'/api/status')).json(),{acceptsRequests:false});
  assert.equal((await fetch(base+'/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(example)})).status,503);
 }finally{await new Promise(resolve=>app.close(resolve));}
});
