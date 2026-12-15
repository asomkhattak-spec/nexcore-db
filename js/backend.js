/* NEXCORE backend client — GitHub repo as the content database.
   Read path: raw.githubusercontent.com (public, no token in browser).
   Write path: out-of-band (git push / Vercel deploy); the site is read-only. */
const NCB={
  repo: "asomkhattak-spec/nexcore-db",
  branch: "main",
  raw(n){ return "https://raw.githubusercontent.com/"+this.repo+"/"+this.branch+"/data/"+n+"?t="+Date.now(); },
  async load(n){ try{ const r=await fetch(this.raw(n)); if(!r.ok) throw new Error(r.status);
    const d=await r.json(); document.dispatchEvent(new CustomEvent("ncb:"+n,{detail:d})); return d; }catch(e){ return null; } },
  status(){ const el=document.getElementById("dbstatus"); if(el) el.textContent="db: "+(NCB._ok?"GitHub "+NCB.repo:"local fallback"); }
};
NCB._ok=false;
/* pages opt in: NCB.boot(["models","agents"], { models:d=>render(d) }) */
NCB.boot=function(names,handlers){
  Promise.all(names.map(n=>NCB.load(n))).then(res=>{
    NCB._ok=res.some(Boolean);
    res.forEach((d,i)=>{ if(d&&handlers[names[i]]) handlers[names[i]](d); });
    NCB.status();
  });
};
