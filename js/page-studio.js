document.getElementById("set_base").value=localStorage.getItem("nc_base")||"https://api.ncore.ai/v1";
document.getElementById("set_key").value=NC.key();
function toolOn(id){return document.getElementById(id).checked}
function preset(t){document.getElementById("task").value=t;runAgent();}
function saveAgent(){
  const a={n:document.getElementById("an").value,m:document.getElementById("am").value,
    p:document.getElementById("as").value,t:[toolOn("tb1")&&"web_search",toolOn("tb2")&&"kb_search",
    toolOn("tb3")&&"code_exec",toolOn("tb4")&&"mcp"].filter(Boolean)};
  const all=JSON.parse(localStorage.getItem("nc_agents")||"[]");
  all.push(a); localStorage.setItem("nc_agents",JSON.stringify(all));
  NC.toast("Agent '"+a.n+"' saved to console");
}
function stepShow(list,cur){
  document.getElementById("steps").innerHTML=list.map((s,i)=>
    `<span class="st ${i<cur?"done":i===cur?"cur":""}">${i<cur?"✓":"◦"} ${s}</span>`).join("");
}
async function runAgent(){
  const task=document.getElementById("task").value;
  const names=["intent parse","kb_search","draft reply","guardrail check"];
  const tr=document.getElementById("trace"); tr.innerHTML="";
  stepShow(names,0);
  const lines=[
   `{"step":0,"tool":"planner","task":"${task}","ms":14}`,
   `{"step":1,"tool":"kb_search","hits":["billing/pricing-v3","billing/invoice-faq"],"score":0.93,"ms":210}`,
   `{"step":2,"tool":"draft","model":"${document.getElementById("am").value}","out":"Possible double-billing — checking invoice #4417…","ms":1420}`,
   `{"step":3,"tool":"guardrail","pii":"0","injection":"none","budget":"$0.011 / $2.00","ms":6}`];
  for(let i=0;i<lines.length;i++){
    stepShow(names,i);
    tr.innerHTML+=`<div><span class="tool">[step ${i}]</span> ${lines[i]}</div>`; tr.scrollTop=tr.scrollHeight;
    await new Promise(r=>setTimeout(r,420));
    stepShow(names,i+1);
  }
  const ans=document.getElementById("ans");
  ans.textContent="";
  NC.stream(ans,
`CLASSIFICATION: billing > suspected double-charge (confidence 0.93)
ACTION: hold refund pending invoice audit #4417; draft apology + 24h ETA.
POLICY: per kb/billing/refund-sla, auto-approve credit up to $200.
DRAFT:
"Hi Sam — I've confirmed invoice #4417 was applied twice. I've queued a full refund and a $50 service credit, both land within 24h. Sorry for the noise. — NEXCORE support"
TRACE: 4 steps · 1.7s · $0.011 · 0 PII leaks`);
}
