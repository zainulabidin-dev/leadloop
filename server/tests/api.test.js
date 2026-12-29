import test from "node:test";import assert from "node:assert/strict";import {createApp} from "../src/app.js";import {LeadService} from "../src/services/leadService.js";import {MemoryStore} from "../src/store/memoryStore.js";import {AuthService} from "../src/services/authService.js";
async function base(){const s=new LeadService(new MemoryStore());await s.seedIfEmpty();const srv=createApp(s,new AuthService()).listen(0);const url=`http://127.0.0.1:${srv.address().port}`;
 const r=await fetch(url+"/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:"admin@leadloop.demo",password:"LeadLoopAdmin123!"})});
 const cookie=(r.headers.get("set-cookie")||"").split(";")[0];
 return{url,cookie,close:()=>srv.close()}}
test("health endpoint",async()=>{const{url,close}=await base();const r=await fetch(url+"/api/health");assert.equal(r.status,200);close()});
test("leads endpoint lists sample data when signed in",async()=>{const{url,cookie,close}=await base();const rows=await (await fetch(url+"/api/leads",{headers:{cookie}})).json();assert.equal(rows.length,8);close()});
test("create lead via API returns scoring",async()=>{const{url,cookie,close}=await base();const r=await fetch(url+"/api/leads",{method:"POST",headers:{"Content-Type":"application/json",cookie},body:JSON.stringify({name:"Nia",company:"Nia Co",value:900})});assert.equal(r.status,200);assert.ok((await r.json()).scoring.score>=0);close()});
test("validation error via API",async()=>{const{url,cookie,close}=await base();const r=await fetch(url+"/api/leads",{method:"POST",headers:{"Content-Type":"application/json",cookie},body:JSON.stringify({})});assert.equal(r.status,422);close()});
