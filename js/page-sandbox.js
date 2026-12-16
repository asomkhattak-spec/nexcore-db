document.getElementById("set_base").value=localStorage.getItem("nc_base")||"https://api.ncore.ai/v1";
document.getElementById("set_key").value=NC.key();
document.getElementById("set_e2b").value=localStorage.getItem("nc_e2b")||"";
document.getElementById("e2bkey").value=localStorage.getItem("nc_e2b")||"";

function tab(t){
  ["py","e2b","js"].forEach(x=>{
    document.getElementById(x+"box").classList.toggle("hidden",x!==t);
  });
}
function out(msg,cls){const o=document.getElementById("out");o.innerHTML+=`<div class="${cls||""}">${msg.replace(/</g,"&lt;")}</div>`;o.scrollTop=o.scrollHeight;}

/* ---- PyODide in a dedicated Web Worker: no window/localStorage access, UI stays 60fps ---- */
const PYODIDE_URL="https://cdn.jsdelivr.net/pyodide/v0.27.2/";
const workerSrc=`self.importScripts("${PYODIDE_URL}pyodide.js");
let py=null,loading=null;
async function getPkg(){
  if(!py){loading=loading||loadPyodide({indexURL:"${PYODIDE_URL}"});py=await loading;loading=null;
    py.setStdout({batched:t=>postMessage({type:"out",t})});
    py.setStderr({batched:t=>postMessage({type:"err",t})});}
  return py;}
self.onmessage=async e=>{
  const d=e.data;
  try{
    if(d.cmd==="pkg"){const p=await getPkg();await p.loadPackage(d.name);postMessage({type:"info",t:d.name+" ready"});return;}
    const p=await getPkg();
    postMessage({type:"info",t:"exec: "+d.code.length+" chars"});
    p.runPython(d.code);
    postMessage({type:"done",t:"✓ exit 0 · worker-isolated (no DOM/storage access)"});
  }catch(err){postMessage({type:"err",t:String(err)});}
};`;
let pyWorker=null;
function ensureWorker(){
  if(pyWorker)return pyWorker;
  const w=new Worker(URL.createObjectURL(new Blob([workerSrc],{type:"text/javascript"})));
  w.onmessage=e=>{const m=e.data;out(m.t, m.type==="err"?"err":m.type==="done"?"ok":"info");};
  pyWorker=w; return w;
}
async function loadPyPkg(name){
  const w=ensureWorker();
  out("loading "+name+" in worker…","info");
  w.postMessage({cmd:"pkg",name});
}
async function runPy(){
  const code=document.getElementById("pycode").value;
  out("▶ running PyODide worker (first run downloads ~10 MB WASM, cached after)…","info");
  ensureWorker().postMessage({cmd:"run",code,t0:Date.now()});
}

/* ---- JS in fully-isolated iframe (sandbox: scripts only, unique origin, no storage) ---- */
function runJs(){
  const code=document.getElementById("jscode").value;
  const src='<!doctype html><html><body><script>window.addEventListener("error",e=>parent.postMessage({ncjs:"ERR: "+e.message},"*"));\
console.log=(...a)=>parent.postMessage({ncjs:a.map(x=>typeof x==="object"?JSON.stringify(x):String(x)).join(" ")},'*');\
try{'+code.replace(/</g,"\\x3c")+
'}catch(e){parent.postMessage({ncjs:"ERR: "+e},"*")}<\/script></body></html>';
  const f=document.createElement("iframe");
  f.setAttribute("sandbox","allow-scripts");  /* no allow-same-origin: unique origin, zero access to keys */
  f.style.cssText="width:2px;height:2px;position:absolute;visibility:hidden";
  const onMsg=e=>{if(e.data&&e.data.ncjs!==undefined){out(e.data.ncjs,/^ERR/.test(e.data.ncjs)?"err":"ok");if(--f.refs===0){f.remove();}}};
  f.refs=1;
  const cleanup=e=>{if(e.target===f){f.remove();}};
  window.addEventListener("message",onMsg);
  f.addEventListener("load",()=>setTimeout(()=>{f.remove();window.removeEventListener("message",onMsg);},600));
  f.srcdoc=src;
  document.body.appendChild(f);
  out("▶ js executed in origin-isolated iframe (sandbox=allow-scripts)","info");
}

/* ---- E2B server sandbox (REST v2, best-effort) ---- */
async function runE2B(){
  const key=(document.getElementById("e2bkey").value||localStorage.getItem("nc_e2b")||"").trim();
  if(!key){out("add a free E2B key (e2b.dev → Hobby is $100 one-time credit)","err");return;}
  const code=document.getElementById("e2ccode").value, mode=document.getElementById("e2bmode").value;
  const base="https://api.e2b.dev/v2";
  const H={"Content-Type":"application/json","Authorization":"Bearer "+key};
  const j=async(p,m,body)=>{const r=await fetch(base+p,{method:m||"GET",headers:H,...(body?{body:JSON.stringify(body)}:{})});
    const t=await r.text(); let d; try{d=JSON.parse(t)}catch{d=t}
    if(!r.ok)throw new Error("HTTP "+r.status+" "+p+"\n"+String(t).slice(0,400));
    return d;};
  try{
    out("creating sandbox…","info");
    const sb=await j("/sandboxes","POST",{timeout:300});
    const sid=sb.sandboxID||sb.sandboxId||sb.id;
    if(!sid)throw new Error("no sandbox id in: "+JSON.stringify(sb).slice(0,200));
    const command=mode==="bash"?["bash","-c",code]:["python3","-c",code];
    const pr=await j("/sandboxes/"+sid+"/processes","POST",{command:command[0],args:command.slice(1)});
    const pid=pr.processID||pr.processId||pr.id;
    let info=pr;
    for(let i=0;i<40&&info.running;i++){
      await new Promise(r=>setTimeout(r,400));
      info=await j("/sandboxes/"+sid+"/processes/"+pid);
    }
    out("stdout:\n"+(info.stdout||"(none)"), "ok");
    if(info.stderr)out("stderr:\n"+info.stderr,"err");
    out("exit code: "+(info.exitCode!=null?info.exitCode:"?")+(info.running?" (still running — timeout)":""),"info");
    await j("/sandboxes/"+sid,"DELETE").catch(()=>{});
    out("sandbox closed · billable ≈ seconds used × rate (Hobby credit applies)","info");
  }catch(e){
    out("E2B error: "+e.message+"\nIf endpoints changed, check https://e2b.dev/docs or fall back to the free in-browser Python tab.","err");
  }
}
