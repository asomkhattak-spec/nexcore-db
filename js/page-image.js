document.getElementById("set_base").value=localStorage.getItem("nc_base")||"https://api.ncore.ai/v1";
document.getElementById("set_key").value=NC.key();
const HIST_KEY="nc_images";
function loadHist(){try{return JSON.parse(localStorage.getItem(HIST_KEY))||[]}catch{return[]}}
function saveHist(h){localStorage.setItem(HIST_KEY,JSON.stringify(h.slice(0,24)))}
function drawHist(){
  const h=loadHist(),gal=document.getElementById("gal");
  document.getElementById("hcount").textContent="("+h.length+")";
  gal.innerHTML=h.map((it,i)=>`<div class="gitem"><img src="${it.url}" loading="lazy" alt=""><div class="cap">${it.p.slice(0,60)}${it.p.length>60?"…":""} · ${it.ar}</div>
    <div class="flex" style="padding:0 10px 10px;gap:6px">
      <button class="btn ghost sm" onclick="openImg(${i})">open</button>
      <button class="btn ghost sm" onclick="delImg(${i})">✕</button></div></div>`).join("")||'<p class="dim">No images yet.</p>';
}
function openImg(i){const it=loadHist()[i];window.open(it.url,"_blank")}
function delImg(i){const h=loadHist();h.splice(i,1);saveHist(h);drawHist()}
function urlFor(p,neg,ar,n,seed){
  const [w,h]=ar.split("x");
  const s=seed!==""?seed:Math.floor(Math.random()*1e6);
  return {url:`https://image.pollinations.ai/prompt/${encodeURIComponent(p)
    +(neg?"+avoid%20"+encodeURIComponent(neg):"")}?width=${w}&height=${h}&model=flux&nologo=true&seed=${s}&enhance=false&cf=${document.getElementById("cs").value}`,seed:s};
}
async function gen(){
  const p=document.getElementById("p").value.trim();
  if(!p){NC.toast("Enter a prompt first");return}
  const ar=document.getElementById("ar").value, style=document.getElementById("style").value;
  const n=Math.max(1,Math.min(4,+document.getElementById("n").value||1));
  const seedv=document.getElementById("seed").value, np=document.getElementById("np").value.trim();
  const stage=document.getElementById("stage");
  stage.innerHTML=`<div class="spin">⚡</div><p class="dim">Rendering ${n} image${n>1?"s":""}… flux · ${ar}</p>`;
  const prompts=style?`${p}, ${style}`:p;
  const items=[];
  for(let i=0;i<n;i++){
    const {url,seed}=urlFor(prompts,np,ar,n,seedv,i===0?"":"");
    const img=new Image();
    const div=document.createElement("div");
    div.style.cssText="border:1px solid var(--line);border-radius:12px;overflow:hidden;margin-bottom:12px;background:#0a0f1d";
    div.innerHTML=`<img alt="${p.slice(0,40)}"><div class="flex between" style="padding:8px 12px;font-size:.78rem;color:var(--mut)">
      <span>seed ${seed}</span><span class="mono" style="font-size:.72rem">${ar}</span></div>`;
    div.querySelector("img").src=url;
    stage.innerHTML=""; stage.appendChild(div);
    await new Promise(res=>{img.onload=res;img.onerror=res;});
    items.push({url,seed,ar,p:prompts,ts:Date.now()});
  }
  saveHist(loadHist().concat(items).slice(-24));
  drawHist();
  NC.toast("✅ "+n+" image"+(n>1?"s":"")+" rendered");
}
drawHist();
