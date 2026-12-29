import {scoreLead} from "./scoringService.js";
export const STAGES=["New","Contacted","Qualified","Proposal","Won","Lost"];
export const SOURCES=["Website","Referral","LinkedIn","Email","Phone","Other"];
const seed=[
["Amelia Hart","Hart Interiors","amelia@example.com","Website","Qualified",4200,"Zain",1],
["Bilal Ahmed","Ahmed Logistics","bilal@example.com","Referral","Proposal",6800,"Zain",0],
["Clara Jensen","Jensen Studio","clara@example.com","LinkedIn","New",2500,"Unassigned",2],
["David Osei","Osei Fitness","david@example.com","Website","Contacted",1800,"Zain",-1],
["Elena Petrova","Petrova Legal","elena@example.com","Email","Won",9100,"Zain",5],
["Farah Khan","Khan Dental Care","farah@example.com","Phone","Qualified",3600,"Unassigned",3],
["George Miller","Miller Roofing","george@example.com","Referral","New",5400,"Zain",1],
["Hana Sato","Sato Bakery","hana@example.com","Website","Lost",1200,"Zain",7]];
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
const enrich=lead=>({...lead,scoring:scoreLead(lead)});
export class LeadService{
 constructor(store){this.store=store}
 async seedIfEmpty(){if((await this.store.list()).length)return;
  for(const [i,s] of seed.entries())await this.store.insert({id:`lead-${i+1}`,name:s[0],company:s[1],email:s[2],phone:"",source:s[3],stage:s[4],value:s[5],owner:s[6],nextFollowUp:day(s[7]),notes:[{text:"Sample lead — demo data.",at:new Date().toISOString()}],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});}
 validate(input,partial=false){const e=[];
  if(!partial||input.name!==undefined){if(!input.name?.trim())e.push("Name is required.")}
  if(!partial||input.company!==undefined){if(!input.company?.trim())e.push("Company is required.")}
  if(input.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email))e.push("Enter a valid email address.");
  if(input.stage&&!STAGES.includes(input.stage))e.push("Choose a valid stage.");
  if(input.source&&!SOURCES.includes(input.source))e.push("Choose a valid source.");
  if(input.value!==undefined&&(Number.isNaN(Number(input.value))||Number(input.value)<0))e.push("Value must be zero or more.");
  return e;}
 async list({q="",stage="",source="",sort=""}={}){let rows=await this.store.list();
  if(stage)rows=rows.filter(r=>r.stage===stage); if(source)rows=rows.filter(r=>r.source===source);
  if(q){const t=q.toLowerCase();rows=rows.filter(r=>[r.name,r.company,r.email,r.owner].join(" ").toLowerCase().includes(t));}
  rows=rows.map(enrich); if(sort==="score")return rows.sort((a,b)=>b.scoring.score-a.scoring.score); return rows.sort((a,b)=>a.nextFollowUp.localeCompare(b.nextFollowUp));}
 async create(input){const errors=this.validate(input);if(errors.length){const e=new Error(errors.join(" "));e.status=422;throw e}
  const now=new Date().toISOString();
  return enrich(await this.store.insert({id:`lead-${Date.now()}`,name:input.name.trim(),company:input.company.trim(),email:input.email?.trim()||"",phone:input.phone?.trim()||"",source:input.source||"Other",stage:input.stage||"New",value:Number(input.value||0),owner:input.owner?.trim()||"Unassigned",nextFollowUp:input.nextFollowUp||day(2),notes:input.note?[{text:input.note.trim(),at:now}]:[],createdAt:now,updatedAt:now}));}
 async update(id,input){const errors=this.validate(input,true);if(errors.length){const e=new Error(errors.join(" "));e.status=422;throw e}
  const allowed=["name","company","email","phone","source","stage","value","owner","nextFollowUp","notes"];const patch={updatedAt:new Date().toISOString()};for(const k of allowed)if(input[k]!==undefined)patch[k]=input[k];if(patch.value!==undefined)patch.value=Number(patch.value);
  const row=await this.store.update(id,patch);if(!row){const e=new Error("Lead not found.");e.status=404;throw e}return enrich(row);}
 async addNote(id,text){if(!text?.trim()){const e=new Error("Note text is required.");e.status=422;throw e}
  const rows=await this.store.list();const lead=rows.find(r=>r.id===id);if(!lead){const e=new Error("Lead not found.");e.status=404;throw e}
  return this.update(id,{notes:[...lead.notes,{text:text.trim(),at:new Date().toISOString()}]});}
 async remove(id){if(!await this.store.remove(id)){const e=new Error("Lead not found.");e.status=404;throw e}return{ok:true}}
 async score(id){const rows=await this.store.list();const lead=rows.find(r=>r.id===id);if(!lead){const e=new Error("Lead not found.");e.status=404;throw e}return{lead,scoring:scoreLead(lead)};}
 async stats(){const rows=await this.store.list();const open=rows.filter(r=>!["Won","Lost"].includes(r.stage));
  const today=day(0);
  return{total:rows.length,open:open.length,pipelineValue:open.reduce((s,r)=>s+r.value,0),wonValue:rows.filter(r=>r.stage==="Won").reduce((s,r)=>s+r.value,0),dueToday:open.filter(r=>r.nextFollowUp<=today).length,byStage:Object.fromEntries(STAGES.map(s=>[s,rows.filter(r=>r.stage===s).length])),hotLeads:open.filter(r=>scoreLead(r).grade==='Hot').length,averageScore:open.length?Math.round(open.reduce((s,r)=>s+scoreLead(r).score,0)/open.length):0};}
}
