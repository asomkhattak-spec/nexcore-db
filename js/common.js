/* NEXCORE shared helpers */
const NC = {
  MODELS: [
    {id:"nexus-9-ultra", kind:"reasoning", ctx:"1M", speed:"slow", desc:"Frontier reasoning model. Deep multi-step chains-of-thought."},
    {id:"nexus-9-flash", kind:"chat", ctx:"256K", speed:"fast", desc:"Flagship chat. Best quality per dollar."},
    {id:"nexus-mini", kind:"chat", ctx:"128K", speed:"very fast", desc:"Tiny, cheap, 200+ tok/s."},
    {id:"nexus-code-x", kind:"code", ctx:"256K", speed:"fast", desc:"Agentic coding. Terminal + diff aware."},
    {id:"nexus-vision", kind:"vision", ctx:"128K", speed:"fast", desc:"Multimodal. Images, PDFs, chart understanding."},
    {id:"nexus-embed-2", kind:"embeddings", ctx:"32K", speed:"very fast", desc:"4096-dim vectors, 100+ languages."},
    {id:"nexus-rerank", kind:"rerank", ctx:"16K", speed:"very fast", desc:"Passage reranking for RAG."},
    {id:"atlas-v2-flux", kind:"image", ctx:"—", speed:"fast", desc:"Photoreal + art. 1024²–4K."},
    {id:"atlas-v2-fast", kind:"image", ctx:"—", speed:"very fast", desc:"Image gen in ~1.5s."},
  ],
  key(){ return localStorage.getItem("nc_key")||""; },
  saveKey(k){ localStorage.setItem("nc_key",k); toast(k?"API key saved":"API key cleared"); },
  toast(msg){
    let t=document.getElementById("toast");
    if(!t){t=document.createElement("div");t.id="toast";document.body.appendChild(t);}
    t.textContent=msg; t.classList.add("show");
    clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove("show"),2600);
  },
  /* demo stream so pages work with zero config */
  stream(el, text, cb){
    let i=0; el.textContent="";
    const tick=()=>{
      if(i>=text.length){ cb&&cb(); return; }
      i+=2+Math.floor(Math.random()*3);
      el.textContent=text.slice(0,i);
      el.scrollTop=el.scrollHeight;
      setTimeout(tick,24+Math.random()*30);
    }; tick();
  },
  demoReply(prompt){
    const p=(prompt||"").toLowerCase();
    if(/price|cost|pricing/.test(p))
      return "NEXCORE pricing: Nexus-9-Flash is $0.40/M input and $1.20/M output tokens; Nexus-Mini is $0.05/M. Images are $0.03 per generation. Monthly commitments and prepay get up to 30% off.\n\nWant me to run the usage estimator?";
    if(/image|picture|draw|flux|atlas/.test(p))
      return "I can generate images through the atlas-v2-flux model. Open the Image Studio (top nav) and I'll render up to 4K.\n\nTry: \"cyberpunk city at dusk, neon rain, 8k\".";
    if(/code|bug|function|script/.test(p))
      return "Here's a TypeScript debounce utility:\n\n```ts\nexport function debounce<T extends (...a:any[])=>void>(fn:T, ms=300){\n  let t:ReturnType<typeof setTimeout>;\n  return (...args:Parameters<T>)=>{clearTimeout(t);t=setTimeout(()=>fn(...args),ms);};\n}\n```\n\nCall it, and I'll also explain the generics.";
    return "You said: \""+(prompt||"(no message)")+"\"\n\nI'm the built-in demo engine. To use real models, paste an OpenAI-compatible key in Settings (bottom nav) — chat then streams through your endpoint (OpenAI, Groq, OpenRouter, Together, Cerebras…).";
  },
  fmt(n){ return n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e3?(n/1e3).toFixed(1)+"k":""+n; }
};
function page(){
  const p=location.pathname.split("/").pop()||"index.html";
  document.querySelectorAll(".nav-links a").forEach(a=>{
    a.classList.toggle("act",a.getAttribute("href")===p||(p==="index.html"&&a.getAttribute("href")==="index.html"));
  });
  const s=document.getElementById("settings");
  if(s) s.querySelector("input").value=NC.key();
}
document.addEventListener("DOMContentLoaded",page);
