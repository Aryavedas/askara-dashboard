import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const validation = new URL('./telemetry-payload.ts', import.meta.url).href;
const source = readFileSync(new URL('../app/api/ingest/route.ts',import.meta.url),'utf8').replace('"@/lib/telemetry-payload"',JSON.stringify(validation));
const { outputText }=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});
const { POST }=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'));
test('late archive retries preserve original minute and do not replace latest snapshot',async()=>{
 const original={...process.env};const originalFetch=globalThis.fetch;
 Object.assign(process.env,{DEVICE_INGEST_TOKEN:'test-only-token',SUPABASE_SECRET_KEY:'test-only-key',SUPABASE_URL:'https://archive.invalid'});
 const calls=[];
 globalThis.fetch=async(url,options)=>{calls.push({url,options});return new Response(null,{status:201});};
 const now=Date.now();const payload={timestamp:now-3600000,tds:700,ph:6.2,temperature:26,phCalibrated:true,tdsCalibrated:true};
 const req=(body,token='test-only-token')=>new Request('https://app.invalid/api/ingest',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify(body)});
 try{
  assert.equal((await POST(req(payload))).status,200);
  assert.ok(calls[0].url.includes('sensor_readings?on_conflict=device_id,minute'));
  const row=JSON.parse(calls[0].options.body);
  assert.equal(row.recorded_at,new Date(payload.timestamp).toISOString());
  assert.equal(row.minute,new Date(Math.floor(payload.timestamp/60000)*60000).toISOString());
  assert.equal(calls[0].options.headers.Prefer,'resolution=ignore-duplicates,return=minimal');
  assert.equal((await POST(req({...payload,timestamp:now}))).status,200);
  assert.ok(calls[1].url.includes('device_telemetry?on_conflict=device_id'));
  assert.equal((await POST(req({...payload,timestamp:now-86400001}))).status,400);
  assert.equal((await POST(req(payload,'wrong'))).status,401);
  assert.equal(calls.length,2);
 }finally{globalThis.fetch=originalFetch;for(const key of ['DEVICE_INGEST_TOKEN','SUPABASE_SECRET_KEY','SUPABASE_URL']){if(original[key]===undefined)delete process.env[key];else process.env[key]=original[key];}}
});
