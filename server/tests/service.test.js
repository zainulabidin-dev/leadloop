import test from "node:test";import assert from "node:assert/strict";import {LeadService} from "../src/services/leadService.js";import {MemoryStore} from "../src/store/memoryStore.js";
async function svc(){const s=new LeadService(new MemoryStore());await s.seedIfEmpty();return s}
test("seeds sample leads",async()=>{assert.equal((await (await svc()).list()).length,8)});
test("creates a lead with defaults",async()=>{const s=await svc();const l=await s.create({name:"Test Person",company:"Test Co"});assert.equal(l.stage,"New");assert.equal(l.owner,"Unassigned")});
test("rejects missing name",async()=>{await assert.rejects((await svc()).create({company:"X"}),/Name is required/)});
test("rejects invalid email",async()=>{await assert.rejects((await svc()).create({name:"A",company:"B",email:"nope"}),/valid email/)});
test("rejects invalid stage",async()=>{await assert.rejects((await svc()).create({name:"A",company:"B",stage:"Done"}),/valid stage/)});
test("rejects negative value",async()=>{await assert.rejects((await svc()).create({name:"A",company:"B",value:-5}),/zero or more/)});
test("moves a lead between stages",async()=>{const s=await svc();const l=await s.update("lead-1",{stage:"Proposal"});assert.equal(l.stage,"Proposal")});
test("adds a note",async()=>{const s=await svc();const l=await s.addNote("lead-1","Called, asked for quote.");assert.equal(l.notes.at(-1).text,"Called, asked for quote.")});
test("rejects empty note",async()=>{await assert.rejects((await svc()).addNote("lead-1"," "),/Note text/)});
test("search filters leads",async()=>{const rows=await (await svc()).list({q:"hart"});assert.equal(rows.length,1)});
test("stage filter works",async()=>{const rows=await (await svc()).list({stage:"Won"});assert.equal(rows.length,1)});
test("stats compute pipeline value",async()=>{const st=await (await svc()).stats();assert.equal(st.total,8);assert.equal(st.wonValue,9100);assert.ok(st.pipelineValue>0)});
test("delete removes lead",async()=>{const s=await svc();await s.remove("lead-1");assert.equal((await s.list()).length,7)});
test("unknown lead returns 404 error",async()=>{await assert.rejects((await svc()).update("nope",{stage:"Won"}),/not found/)});
