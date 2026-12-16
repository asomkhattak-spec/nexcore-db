function v(id){return +document.getElementById(id).value||0}
function money(n){return "$"+n.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}
function calc(){
  const d=30, req=v("req"), tin=v("in"), tout=v("out"), imgs=v("img");
  const tinM=req*tin*30/1e6, toutM=req*tout*30/1e6;
  const flash=tinM*0.4+toutM*1.2+imgs*0.03;
  const ultra=tinM*6+toutM*18+imgs*0.03;
  const commit=ultra*0.7+20;
  document.getElementById("est-flash").textContent="flash ≈ "+money(flash)+"/mo";
  document.getElementById("est-ultra").textContent="ultra ≈ "+money(ultra)+"/mo";
  document.getElementById("est-commit").textContent="12-mo commit ≈ "+money(commit)+"/mo (30% off + Pro)";
  document.getElementById("budget").textContent=JSON.stringify({
    daily_requests:req, avg_input_tokens:tin, avg_output_tokens:tout, images_per_month:imgs,
    monthly:{flash,ultra,ultra_commit_12mo:commit}, currency:"USD"
  },null,1);
  drawEstChart(flash,ultra,commit);
}
function drawEstChart(f,u,c){
  const cv=document.getElementById("estchart"),x=cv.getContext("2d"),W=cv.width,H=cv.height;
  x.clearRect(0,0,W,H);
  const max=Math.max(f,u,c)*1.2||1;
  const cs=getComputedStyle(document.documentElement);
  const acc=cs.getPropertyValue("--acc").trim()||"#0a58f4";
  const mut=cs.getPropertyValue("--mut").trim()||"#5c6470";
  const ok=cs.getPropertyValue("--ok").trim()||"#1a7f4f";
  const rows=[["flash",f,acc],["ultra",u,mut],["commit12m",c,ok]];
  rows.forEach((r,i)=>{
    const y=22+i*42,bw=(i===0?f:i===1?u:c)/max*(W-150);
    x.fillStyle=mut;x.font="11px monospace";x.fillText(r[0],4,y+13);
    x.fillStyle=r[2];x.beginPath();x.roundRect?x.roundRect(80,y,bw,20,4):x.fillRect(80,y,bw,20);x.fill();
    x.fillStyle=mut;x.fillText(money(r[1]),86+bw+8,y+13);
  });
}
function copyBudget(){
  navigator.clipboard?.writeText(document.getElementById("budget").textContent)
    .then(()=>NC.toast("budget JSON copied"));
}
document.getElementById("set_base").value=localStorage.getItem("nc_base")||"https://api.ncore.ai/v1";
document.getElementById("set_key").value=NC.key();
calc();
NCB.boot(["pricing","models"],{pricing:d=>{if(d&&d.rate_card){
  document.querySelector("#ratecard tbody").innerHTML=d.rate_card.map(r=>
    `<tr><td>${r.item}</td><td class="num">${r.unit}</td></tr>`).join("");
  NC.toast("rate card loaded from GitHub db");}}});
