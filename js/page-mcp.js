document.getElementById("set_base").value=localStorage.getItem("nc_base")||"https://api.ncore.ai/v1";
document.getElementById("set_key").value=NC.key();
document.getElementById("set_e2b").value=localStorage.getItem("nc_e2b")||"";

let session=null, curServer=null, toolsCache=[];
function savedSrvs(){try{return JSON.parse(localStorage.getItem("nc_mcpservers"))||[]}catch{return[]}}
function drawSaved(){
  const s=savedSrvs();
  document.getElementById("saved").innerHTML=s.length?
    s.map((x,i)=>`<div class="flex between" style="padding:6px 0;font-size:.85rem;border-bottom:1px solid var(--line)">
      <span><b class="mono" style="font-size:.78rem">${(x.u||"").slice(0,44)}</b> ${x.n?'· '+x.n:""}</span>
      <span class="flex" style="gap:6px">
        <button class="btn ghost sm" onclick="openSrv(${i})">open</button>
        <button class="btn danger sm" onclick="delSrv(${i})">✕</button></span></div>`).join("")
    :'<p class="dim" style="font-size:.82rem">none</p>';
}
function openSrv(i){const s=savedSrvs()[i];document.getElementById("url").value=s.u;document.getElementById("auth").value=s.k||"";connect();}
function delSrv(i){const s=savedSrvs();s.splice(i,1);localStorage.setItem("nc_mcpservers",JSON.stringify(s));drawSaved();}
function saveSrv(){
  const s=savedSrvs();
  s.push({u:document.getElementById("url").value,k:document.getElementById("auth").value,ts:Date.now()});
  localStorage.setItem("nc_mcpservers",JSON.stringify(s.slice(-8)));drawSaved();NC.toast("server saved");
}

/* JSON-RPC over streamable HTTP, tolerating SSE replies */
async function rpc(method,params){
  const url=document.getElementById("url").value.trim();
  const auth=document.getElementById("auth").value.trim();
  const H={"Content-Type":"application/json","Accept":"application/json, text/event-stream"};
  if(auth)H.Authorization="Bearer "+auth;
  if(session)H["Mcp-Session-Id"]=session;
  const r=await fetch(url,{method:"POST",headers:H,body:JSON.stringify({jsonrpc:"2.0",id:Date.now()&0xffff,method,params:params||{}})});
  const sid=r.headers.get("mcp-session-id"); if(sid)session=sid;
  const ct=r.headers.get("content-type")||"";
  const t=await r.text();
  let data;
  if(ct.includes("event-stream")){
    const lines=t.split(/\r?\n/).filter(l=>l.startsWith("data:"));
    const last=lines[lines.length-1]||t;
    data=JSON.parse(last.replace(/^data:\s*/,""));
  }else data=JSON.parse(t||"{}");
  return data;
}

async function connect(){
  const res=document.getElementById("res");
  res.textContent="// connecting…"; toolsCache=[]; document.getElementById("tools").innerHTML='<p class="dim">…</p>';
  try{
    session=null;
    const init=await rpc("initialize",{protocolVersion:"2025-03-26",capabilities:{},clientInfo:{name:"nexcore-mcp-hub",version:"1.0"}});
    res.textContent="initialize ✓\n"+JSON.stringify(init,null,2).slice(0,600);
    await rpc("notifications/initialized",{}).catch(()=>{});
    const tl=await rpc("tools/list",{});
    toolsCache=tl.tools||[];
    curServer=document.getElementById("url").value;
    document.getElementById("toolcount").textContent="("+toolsCache.length+" tools)";
    document.getElementById("tools").innerHTML=toolsCache.map((t,i)=>`
      <div class="tool"><h4>🔧 ${NC.esc(t.name)}</h4><p>${NC.esc((t.description||"").slice(0,180))}</p>
      <div class="json" style="margin-top:8px;max-height:120px">${NC.esc(JSON.stringify(t.inputSchema?.properties||t.inputSchema||{},null,1))}</div>
      <div class="flex" style="margin-top:8px;gap:8px">
        <input type="text" id="arg${i}" placeholder='{"arg": "value"}' style="font-family:monospace;font-size:.78rem">
        <button class="btn pri sm" onclick='callTool(${i})'>Call ▸</button></div></div>`).join("")
      ||'<p class="dim">server exposes 0 tools</p>';
    NC.toast("connected: "+toolsCache.length+" tools");
  }catch(e){
    res.textContent="❌ "+e.message+"\n\nCheck: endpoint reachable from browser (CORS), right transport (streamable-HTTP vs SSE), and auth. stdio-only servers need a bridge like mcp-remote.";
  }
}
async function callTool(i){
  const t=toolsCache[i], res=document.getElementById("res");
  let args={};
  const raw=document.getElementById("arg"+i).value.trim();
  if(raw){try{args=JSON.parse(raw)}catch{res.textContent="❌ args must be a JSON object";return;}}
  res.textContent="⏳ calling "+t.name+"…";
  try{
    const d=await rpc("tools/call",{name:t.name,arguments:args});
    res.textContent=JSON.stringify(d,null,2);
  }catch(e){res.textContent="❌ "+e.message;}
}
drawSaved();
