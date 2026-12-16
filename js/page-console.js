document.getElementById("set_base").value=localStorage.getItem("nc_base")||"https://api.ncore.ai/v1";
document.getElementById("set_key").value=NC.key();

/* keys (local demo persistence) */
function keys(){try{return JSON.parse(localStorage.getItem("nc_keys"))||[]}catch{return[]}}
function drawKeys(){
  const k=keys(),tb=document.querySelector("#keys tbody");
  document.getElementById("uk").textContent=k.length+" keys";
  tb.innerHTML=k.map((x,i)=>`<tr><td>${x.n}</td><td class="mono dim">${x.p}…</td><td class="dim">${x.s}</td>
    <td class="dim">${x.b||"∞"}</td><td><button class="btn danger sm" onclick="delKey(${i})">✕</button></td></tr>`).join("")
    ||'<tr><td colspan="5" class="dim">No keys yet.</td></tr>';
}
function newKey(){
  const n=prompt("Key name?","prod-chat"); if(n===null)return;
  const p="nc_live_"+Array.from({length:20},()=> "abcdefghjkmnpqrstuvwxyz0123456789"[Math.floor(Math.random()*31)]).join("");
  keys().push({n,p:p.slice(0,10),s:"chat+images",b:"$50/mo"});
  localStorage.setItem("nc_keys",JSON.stringify(keys()));
  NC.toast("Key created — copy it now, it's shown once"); prompt("Copy your new key:",p);
  drawKeys();
}
function delKey(i){const k=keys();k.splice(i,1);localStorage.setItem("nc_keys",JSON.stringify(k));drawKeys();NC.toast("Key revoked");}

/* usage chart */
function drawChart(){
  const c=document.getElementById("chart"),x=c.getContext("2d"),W=c.width,H=c.height;
  const chat=[42,55,48,61,58,45,38,41,52,64,71,58,49,62],img=[12,18,15,22,19,14,10,9,16,25,31,22,18,26];
  const d=document.getElementById("usegtoggle").textContent.includes("img")?img:chat;
  const max=Math.max(...d)*1.15;
  x.clearRect(0,0,W,H);
  x.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue("--line").trim()||"#e5e8ee";for(let i=0;i<5;i++){const y=H-24-(H-40)*i/4;x.beginPath();x.moveTo(0,y);x.lineTo(W,y);x.stroke();}
  const bw=W/d.length;
  const acc=getComputedStyle(document.documentElement).getPropertyValue("--acc").trim()||"#0a58f4";
  const dim=getComputedStyle(document.documentElement).getPropertyValue("--dim").trim()||"#9aa1ad";
  d.forEach((v,i)=>{const h=(v/max)*(H-40),bx=i*bw+bw*0.18,by=H-24-h;
    x.fillStyle=acc;
    x.beginPath();
    if(x.roundRect){x.roundRect(bx,by,bw*0.64,h,4);}else{x.rect(bx,by,bw*0.64,h);}
    x.fill();});
  x.fillStyle=dim;x.font="11px monospace";
  d.forEach((v,i)=>{x.fillText(v,i*bw+bw*0.18,14);});
}
document.getElementById("usegtoggle").onclick=()=>{
  const t=document.getElementById("usegtoggle");
  t.textContent=t.textContent==="chat reqs"?"images rendered":"chat reqs"; drawChart();};

/* agents — local + GitHub db */
function drawAgents(){
  const local=JSON.parse(localStorage.getItem("nc_agents")||"[]");
  const db=(NCB._dbAgents||[]).map(g=>({n:g.n,m:g.m,t:g.tools,db:true,desc:g.desc}));
  const a=local.concat(db);
  document.getElementById("agents").innerHTML=a.length?
    a.map((g,i)=>`<div class="flex between" style="padding:8px 0;border-bottom:1px solid var(--line);font-size:.88rem">
      <span><b>${g.n}</b> <span class="dim">· ${g.m} · ${(g.t||[]).length} tools ${g.db?'· <span class="tag g">github db</span>':""}</span></span>
      ${g.db?"":"<button class='btn ghost sm' onclick='delAgent("+i+")'>✕</button>"}</div>`).join("")
    :'<p class="dim">None yet — save one from <a href="studio.html">Agent Studio</a>.</p>';
}
function delAgent(i){const a=JSON.parse(localStorage.getItem("nc_agents")||"[]");a.splice(i,1);
  localStorage.setItem("nc_agents",JSON.stringify(a));drawAgents();}

drawKeys();drawChart();drawAgents();
NCB.boot(["agents","models"],{agents:d=>{if(d&&d.agents){NCB._dbAgents=d.agents;drawAgents();NC.toast("agents loaded from GitHub db");}}});
