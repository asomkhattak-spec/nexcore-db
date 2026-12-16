let history=[];
const box=document.getElementById("box"),sel=document.getElementById("model");
function refreshMode(){
  document.getElementById("set_base")&&(document.getElementById("set_base").value=localStorage.getItem("nc_base")||"https://api.ncore.ai/v1",
    document.getElementById("set_key").value=NC.key());
  const live=!!NC.key();
  document.getElementById("modebadge").textContent=live?"LIVE · real models":"demo mode";
  document.getElementById("modebadge").className="pill "+(live?"ok":"warn");
}
function setModel(){ localStorage.setItem("nc_model",sel.value); refreshMode(); }
function clearChat(){history=[];box.innerHTML="";sessInfo();}
function sessInfo(){document.getElementById("sessinfo").textContent=history.length+" messages";}
function addEl(cls,html){const d=document.createElement("div");d.className="msg "+cls;d.innerHTML=html;box.appendChild(d);box.scrollTop=box.scrollHeight;return d;}
function render(s){return NC.mdLite(s);}  /* XSS-safe: escapes first, then formats */
let stopToken=null, aborter=null;
function preset(t){document.getElementById("prompt").value=t;send();}
function stopStream(){
  if(stopToken)stopToken.stopped=true;
  aborter?.abort();
  document.getElementById("stop").classList.add("hidden");
  document.getElementById("send").disabled=false;
}
async function send(){
  const p=document.getElementById("prompt").value.trim(); if(!p||document.getElementById("send").disabled)return;
  document.getElementById("prompt").value="";
  const model=sel.value, sys=document.getElementById("sys").value.trim();
  const t0=Date.now();
  history.push({role:"user",content:p}); addEl("user",render(p));
  const tools=[document.getElementById("t_web").checked&&"web_search",
               document.getElementById("t_code").checked&&"code_interpreter",
               document.getElementById("t_vision").checked&&"vision_input"].filter(Boolean);
  const aiEl=addEl("ai","<div class='m'>⏳ "+model+(tools.length?" · "+tools.join(" · "):"")+"</div><span class='body' aria-live='polite'></span><div class='foot dim' style='font-size:.72rem;margin-top:6px'></div>");
  const bodyEl=aiEl.querySelector(".body"), foot=aiEl.querySelector(".foot");
  stopToken={stopped:false}; aborter=new AbortController();
  document.getElementById("send").disabled=true;
  document.getElementById("stop").classList.remove("hidden");
  if(NC.key()){
    try{
      const base=(localStorage.getItem("nc_base")||"https://api.ncore.ai/v1").replace(/\/$/,"");
      const r=await fetch(base+"/chat/completions",{method:"POST",
        signal:aborter.signal,
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+NC.key()},
        body:JSON.stringify({model,messages:[{role:"system",content:sys||"You are NEXCORE, a super-heavyweight AI."}].concat(history.slice(0,-1).concat({role:"user",content:p})),
          temperature:+document.getElementById("temp").value, max_tokens:+document.getElementById("maxtok").value,
          ...(document.getElementById("think").checked?{reasoning_effort:"high"}:{})})});
      if(!r.ok)throw new Error((await r.text()).slice(0,300)||("HTTP "+r.status));
      const data=await r.json();
      const text=(data.choices?.[0]?.message?.content)||"(empty response)";
      history.push({role:"assistant",content:text});
      aiEl.querySelector(".m").textContent="🤖 "+model;
      NC.stream(bodyEl,text,()=>{bodyEl.innerHTML=render(text);NC.copyCode();},stopToken);
      foot.textContent="≈"+Math.ceil(text.length/4)+" tokens · "+(data.usage?JSON.stringify({in:data.usage.prompt_tokens,out:data.usage.completion_tokens}):"usage n/a")+" · "+Math.round(Date.now()-t0)+" ms";
    }catch(e){
      if(e.name==="AbortError"){foot.textContent="(stopped by user)";}
      else{
        aiEl.querySelector(".m").textContent="⚠️ live call failed";
        bodyEl.textContent="Error: "+NC.esc(e.message)+"\n\nFalling back to the built-in demo engine.";
        NC.stream(bodyEl,NC.demoReply(p),null,stopToken);
        foot.textContent="demo · "+Math.round(Date.now()-t0)+" ms";
      }
    }
  }else{
    aiEl.querySelector(".m").textContent="🤖 "+model+" (demo)";
    const d=NC.demoReply(p);
    NC.stream(bodyEl,d,null,stopToken);
    foot.textContent="≈"+Math.ceil(d.length/4)+" tokens · demo engine · "+Math.round(Date.now()-t0)+" ms";
  }
  document.getElementById("send").disabled=false;
  document.getElementById("stop").classList.add("hidden");
  sessInfo();
}
document.getElementById("prompt").addEventListener("keydown",e=>{
  if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}});
/* init */
sel.innerHTML=NC.MODELS.filter(m=>["chat","reasoning","code","vision"].includes(m.kind)).map(m=>
  `<option value="${m.id}" ${m.id===(localStorage.getItem("nc_model")||"nexus-9-flash")?"selected":""}>${m.id}</option>`).join("");
document.getElementById("set_base").value=localStorage.getItem("nc_base")||"https://api.ncore.ai/v1";
document.getElementById("set_key").value=NC.key();
refreshMode();
