import { useEffect, useMemo, useState } from "react";
import { api } from "./lib/api.js";

const STAGES = ["New","Contacted","Qualified","Proposal","Won","Lost"];
const SOURCES = ["Website","Referral","LinkedIn","Email","Phone","Other"];
const money = n => "$" + Number(n||0).toLocaleString();
const today = () => new Date().toISOString().slice(0,10);


// Premium motion layer: pointer parallax + 3D tilt + scroll parallax.
// Purely decorative — disabled for reduced-motion and coarse pointers.
function useMotionLayer(){
  useEffect(()=>{
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine=window.matchMedia("(hover: hover) and (pointer: fine)");
    if(reduced.matches)return undefined;
    const root=document.documentElement; let raf=0;
    const onScroll=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>root.style.setProperty("--scroll",String(window.scrollY)));};
    window.addEventListener("scroll",onScroll,{passive:true}); onScroll();
    if(!fine.matches)return ()=>{window.removeEventListener("scroll",onScroll);cancelAnimationFrame(raf);};
    let tiltEl=null;
    const resetTilt=()=>{tiltEl?.classList.remove("tilting");tiltEl=null;};
    const onMove=e=>{
      root.style.setProperty("--px",String((e.clientX/window.innerWidth-.5)*2));
      root.style.setProperty("--py",String((e.clientY/window.innerHeight-.5)*2));
      const el=e.target.closest?.("[data-tilt], .kpis > div, .board .card, .panel");
      if(el!==tiltEl){resetTilt();tiltEl=el;}
      if(!el)return;
      const r=el.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
      el.style.setProperty("--mx",`${x*100}%`); el.style.setProperty("--my",`${y*100}%`);
      if(el.classList.contains("panel"))return; // glow only, no tilt on forms
      el.style.setProperty("--ry",`${(x-.5)*5}deg`); el.style.setProperty("--rx",`${(.5-y)*4.5}deg`);
      el.classList.add("tilting");
    };
    const onLeave=e=>{if(tiltEl&&!tiltEl.contains(e.relatedTarget))resetTilt();};
    window.addEventListener("pointermove",onMove,{passive:true});
    document.addEventListener("pointerout",onLeave);
    return ()=>{window.removeEventListener("scroll",onScroll);window.removeEventListener("pointermove",onMove);
      document.removeEventListener("pointerout",onLeave);cancelAnimationFrame(raf);resetTilt();};
  },[]);
}

export default function App(){
  useMotionLayer();
  const [leads,setLeads]=useState([]); const [stats,setStats]=useState(null);
  const [loading,setLoading]=useState(true); const [error,setError]=useState("");
  const [q,setQ]=useState(""); const [source,setSource]=useState("");
  const [selected,setSelected]=useState(null); const [note,setNote]=useState("");
  const [form,setForm]=useState({name:"",company:"",email:"",source:"Website",value:"",owner:"",nextFollowUp:""});
  const [saving,setSaving]=useState(false); const [notice,setNotice]=useState("");
  const [user,setUser]=useState(null); const [authChecked,setAuthChecked]=useState(false);
  const [authForm,setAuthForm]=useState({name:"",email:"admin@leadloop.demo",password:"LeadLoopAdmin123!"}); const [registering,setRegistering]=useState(false);
  const [sortScore,setSortScore]=useState(false); const [explanation,setExplanation]=useState(null);
  const [dueOnly,setDueOnly]=useState(false);

  async function load(){
    setLoading(true); setError("");
    try{ const [rows,st]=await Promise.all([api.leads(),api.stats()]); setLeads(rows); setStats(st); }
    catch(e){ setError(e.message); } finally{ setLoading(false); }
  }
  useEffect(()=>{api.me().then(d=>setUser(d.user)).catch(()=>setUser(null)).finally(()=>setAuthChecked(true))},[]);
  useEffect(()=>{if(user)load()},[user]);

  const visible=useMemo(()=>leads.filter(l=>{
    if(source && l.source!==source) return false;
    if(dueOnly && (["Won","Lost"].includes(l.stage) || !l.nextFollowUp || l.nextFollowUp > today())) return false;
    if(q && ![l.name,l.company,l.email,l.owner].join(" ").toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }).sort((a,b)=>sortScore?(b.scoring?.score||0)-(a.scoring?.score||0):0),[leads,q,source,sortScore,dueOnly]);

  const dueCount = leads.filter(l => !["Won","Lost"].includes(l.stage) && l.nextFollowUp && l.nextFollowUp <= today()).length;

  async function act(fn,msg){ setSaving(true); setError("");
    try{ await fn(); await load(); setNotice(msg); setTimeout(()=>setNotice(""),3000); }
    catch(e){ setError(e.message); } finally{ setSaving(false); } }

  const submit=e=>{e.preventDefault();
    if(!form.name.trim()||!form.company.trim()){setError("Name and company are required.");return;}
    act(async()=>{await api.create({...form,value:Number(form.value||0)});setForm({name:"",company:"",email:"",source:"Website",value:"",owner:"",nextFollowUp:""});},"Lead added to the pipeline.");};

  const exportCsv=()=>{
    const rows=[["Name","Company","Email","Source","Stage","Value","Owner","Next follow-up","Score","Grade"],
      ...visible.map(l=>[l.name,l.company,l.email,l.source,l.stage,l.value,l.owner,l.nextFollowUp,l.scoring?.score??"",l.scoring?.grade??""])];
    const csv=rows.map(r=>r.map(c=>`"${String(c??"").replaceAll('"','""')}"`).join(",")).join("\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="leadloop-leads.csv";a.click();};

  const sel=selected?leads.find(l=>l.id===selected):null;

  return <div className="shell">
    <div className="orbit" aria-hidden="true"><i/><i/><i/><i/></div>
    <header className="top">
      <div className="brand"><span className="mark">L</span><div><strong>Lead<em>Loop</em></strong><small>CRM lead pipeline</small></div></div>
      <span className="demo">Demo workspace · sample data</span>{user&&<span className="demo">{user.name} · {user.role} <button className="ghost" onClick={async()=>{await api.logout();setUser(null);setLeads([]);}}>Sign out</button></span>}
    </header>

    {authChecked&&!user&&<section className="panel authpanel"><span className="eyebrow">Pipeline observatory · demo</span><h2>Sign in to LeadLoop</h2>
      <p className="muted">Demo accounts (sample data only): admin@leadloop.demo / LeadLoopAdmin123! · staff@leadloop.demo / LeadLoopStaff123!</p>
      <form onSubmit={async e=>{e.preventDefault();setError("");try{const d=registering?await api.register(authForm.name,authForm.email,authForm.password):await api.login(authForm.email,authForm.password);setUser(d.user);}catch(err){setError(err.message);}}}>
      {registering&&<label>Name<input required value={authForm.name} onChange={e=>setAuthForm({...authForm,name:e.target.value})}/></label>}
      <label>Email<input type="email" required value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})}/></label>
      <label>Password<input type="password" required value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})}/></label>
      <button className="primary">{registering?"Create staff account":"Sign in"}</button></form>
      <button className="ghost" onClick={()=>setRegistering(!registering)}>{registering?"Already have an account? Sign in":"New here? Create a staff account"}</button>
      {error&&<div className="banner error" role="alert">{error}</div>}</section>}
    {user&&<><section className="hero">
      <div className="hero-copy"><span className="eyebrow">Explainable scoring · sample data</span><h1>Every lead.<br/>One clear <em>pipeline.</em></h1>
      <p>Track enquiries from first contact to won deal — stages, follow-up dates, notes and pipeline value, without spreadsheet chaos.</p></div>
      {stats && <div className="kpis">
        <div><span>Open leads</span><strong>{stats.open}</strong></div>
        <div><span>Pipeline value</span><strong>{money(stats.pipelineValue)}</strong></div>
        <div><span>Won value</span><strong>{money(stats.wonValue)}</strong></div>
        <div className={stats.dueToday?"alert":""}><span>Follow-ups due</span><strong>{stats.dueToday}</strong></div>
        <div><span>Hot leads</span><strong>{stats.hotLeads??0}</strong></div>
        <div><span>Average score</span><strong>{stats.averageScore??0}/100</strong></div>
      </div>}
    </section>

    {error && <div className="banner error" role="alert">{error} <button onClick={load}>Retry</button></div>}
    {notice && <div className="banner ok">{notice}</div>}

    <section className="toolbar">
      <input aria-label="Search leads" placeholder="Search name, company, email or owner…" value={q} onChange={e=>setQ(e.target.value)}/>
      <select aria-label="Filter by source" value={source} onChange={e=>setSource(e.target.value)}>
        <option value="">All sources</option>{SOURCES.map(s=><option key={s}>{s}</option>)}
      </select>
      <button className="ghost" onClick={()=>setDueOnly(!dueOnly)} aria-pressed={dueOnly}>
        {dueOnly ? "Showing due follow-ups" : "Follow-ups due"}{dueCount ? ` · ${dueCount}` : ""}
      </button>
      <button className="ghost" onClick={()=>setSortScore(!sortScore)}>{sortScore?"Sort: highest score":"Sort by score"}</button>
      <button className="ghost" onClick={exportCsv} disabled={!visible.length}>Export CSV</button>
    </section>

    {loading ? <div className="state">Loading pipeline…</div>
    : visible.length===0 ? <div className="state">No leads match. Add your first lead below or clear the search.</div>
    : <section className="board" aria-label="Lead pipeline">
        {STAGES.map(stage=>{const rows=visible.filter(l=>l.stage===stage);return (
          <div className="col" key={stage} data-stage={stage}>
            <h2>{stage}<span>{rows.length}</span></h2>
            <p className="coltotal">{money(rows.reduce((s,l)=>s+l.value,0))}</p>
            {rows.length===0 && <p className="empty">No leads here yet.</p>}
            {rows.map(l=>(
              <article className="card" key={l.id} onClick={()=>{setSelected(l.id);setExplanation(null);}}>
                <strong>{l.name}</strong><span>{l.company}</span>
                <div className="meta"><em>{money(l.value)}</em><em>{l.source}</em>{l.scoring&&<em className={"score "+l.scoring.grade.toLowerCase()}>{l.scoring.grade} · {l.scoring.score}</em>}</div>
                <p className={l.nextFollowUp<=today()&&!["Won","Lost"].includes(l.stage)?"due":""}>Follow up: {l.nextFollowUp}</p>
                <small>{l.owner}</small>
              </article>))}
          </div>)})}
      </section>}

    <section className="grid">
      <form className="panel" onSubmit={submit}>
        <h2>Add a lead</h2>
        <label>Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Jane Cooper"/></label>
        <label>Company<input required value={form.company} onChange={e=>setForm({...form,company:e.target.value})} placeholder="Cooper Design"/></label>
        <label>Email<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="jane@company.com"/></label>
        <div className="row">
          <label>Source<select value={form.source} onChange={e=>setForm({...form,source:e.target.value})}>{SOURCES.map(s=><option key={s}>{s}</option>)}</select></label>
          <label>Value (USD)<input type="number" min="0" value={form.value} onChange={e=>setForm({...form,value:e.target.value})} placeholder="2500"/></label>
        </div>
        <div className="row">
          <label>Owner<input value={form.owner} onChange={e=>setForm({...form,owner:e.target.value})} placeholder="Zain"/></label>
          <label>Next follow-up<input type="date" value={form.nextFollowUp} onChange={e=>setForm({...form,nextFollowUp:e.target.value})}/></label>
        </div>
        <button className="primary" disabled={saving}>{saving?"Saving…":"Add lead"}</button>
      </form>

      <div className="panel">
        <h2>{sel?sel.name:"Lead details"}</h2>
        {!sel ? <p className="muted">Select any lead card to move its stage, add notes, or remove it.</p> : <>
          <p className="muted">{sel.company} · {sel.email||"No email"} · {money(sel.value)} · {sel.source}</p>
          <label>Stage<select value={sel.stage} onChange={e=>act(()=>api.update(sel.id,{stage:e.target.value}),"Stage updated.")}>
            {STAGES.map(s=><option key={s}>{s}</option>)}</select></label>
          <label>Next follow-up<input type="date" value={sel.nextFollowUp} onChange={e=>act(()=>api.update(sel.id,{nextFollowUp:e.target.value}),"Follow-up updated.")}/></label>
          {sel.scoring&&<div className="scoring"><h3>Lead score: {sel.scoring.score}/100 · {sel.scoring.grade}</h3>
          <p className="muted">{sel.scoring.summary}</p>
          <ul className="factors">{sel.scoring.factors.map(f=><li key={f.factor}><span>{f.factor}</span><strong>{f.points}/{f.max}</strong><small>{f.reason}</small></li>)}</ul>
          <p><strong>Next action:</strong> {sel.scoring.nextAction}</p>
          <button className="ghost" disabled={saving} onClick={async()=>{try{setExplanation(await api.explain(sel.id));}catch(e){setError(e.message);}}}>Explain this score</button>
          {explanation&&<p className="muted">{explanation.explanation.text} <em>({explanation.explanation.mode})</em></p>}</div>}
          <h3>Notes</h3>
          {sel.notes.length===0?<p className="muted">No notes yet.</p>:
            <ul className="notes">{sel.notes.slice().reverse().map((n,i)=><li key={i}>{n.text}<small>{new Date(n.at).toLocaleDateString()}</small></li>)}</ul>}
          <div className="row"><input aria-label="New note" placeholder="Add a note…" value={note} onChange={e=>setNote(e.target.value)}/>
          <button className="primary" disabled={saving||!note.trim()} onClick={()=>act(async()=>{await api.note(sel.id,note);setNote("");},"Note added.")}>Add</button></div>
          {user.role==="admin"?<button className="danger" disabled={saving} onClick={()=>{if(confirm("Remove this lead?"))act(async()=>{await api.remove(sel.id);setSelected(null);},"Lead removed.");}}>Remove lead</button>:<p className="muted">Only admins can remove leads.</p>}
        </>}
      </div>
    </section>

    <footer>LeadLoop — portfolio demo by Zain Ul Abidin. Sample leads are fictional; data may reset on restart. Lead score is a transparent rule-based engine with per-factor reasons; optional Gemini explanation is labelled when unavailable.</footer></>}
  </div>;
}
