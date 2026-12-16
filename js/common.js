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
  key(){ return localStorage.getItem("nc_key")||sessionStorage.getItem("nc_key_session")||""; },
  saveKey(k, remember){
    if(k){
      if(remember) localStorage.setItem("nc_key",k); else localStorage.removeItem("nc_key");
      sessionStorage.setItem("nc_key_session",k);
    }else{ localStorage.removeItem("nc_key"); sessionStorage.removeItem("nc_key_session"); }
    NC.toast(k?"API key saved "+(remember?"(remembered across sessions)":"(this session only)"):"API key cleared");
  },
  toast(msg){
    let t=document.getElementById("toast");
    if(!t){t=document.createElement("div");t.id="toast";document.body.appendChild(t);}
    t.textContent=msg; t.classList.add("show");
    clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove("show"),2600);
  },
  /* abortable demo stream */
  stream(el, text, cb, token){
    let i=0; el.textContent="";
    const tick=()=>{
      if(token&&token.stopped){ return; }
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
/* XSS-safe escape + markdown-lite that escapes BEFORE formatting (fixes innerHTML XSS) */
NC.esc = s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
NC.mdLite = function(src){
  let t=NC.esc(src);
  t=t.replace(/```(\w*)\n?([\s\S]*?)```/g,(m,l,c)=>`<code class="code mono" data-lang="${l||"text"}">${c.replace(/\n+$/,"")}</code>`);
  t=t.replace(/`([^`\n]+)`/g,'<code class="mono">$1</code>');
  t=t.replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>");
  return t;
};

/* global command palette — Ctrl/Cmd+K */
NC.palette=()=>{
  if(document.getElementById("ncpalette"))return;
  const links=[...document.querySelectorAll(".nav-links a")].filter(a=>a.href).map(a=>({label:a.textContent.trim(),go:a.href}));
  links.push({label:"⚙ Settings",go:"settings"},{label:"🌗 Toggle theme",go:"theme"},{label:"↺ Clear stored API keys",go:"clearkeys"});
  const el=document.createElement("div");
  el.id="ncpalette";
  el.style.cssText="position:fixed;inset:0;z-index:200;background:#05070fd9;display:grid;place-items:start center;padding-top:14vh";
  el.innerHTML=`<div style="width:min(520px,92vw);background:var(--panel);border:1px solid var(--line2);border-radius:14px;overflow:hidden">
    <input type="text" id="ncq" placeholder="Jump to… (Ctrl+K)" style="border:none;background:transparent;border-bottom:1px solid var(--line);color:var(--txt);font-size:1rem;padding:14px 16px">
    <div id="ncresults" style="max-height:50vh;overflow:auto;padding:8px"></div></div>`;
  document.body.appendChild(el);
  const q=el.querySelector("#ncq"),rs=el.querySelector("#ncresults");
  const draw=f=>{
    const f2=(f||"").toLowerCase();
    rs.innerHTML=links.filter(l=>l.label.toLowerCase().includes(f2)).map(l=>
      `<div data-go="${l.go}" style="padding:9px 14px;border-radius:9px;cursor:pointer;font-size:.92rem">${NC.esc(l.label)}</div>`).join("")||'<div class="dim" style="padding:10px">no match</div>';
  };
  draw();
  q.focus();
  q.oninput=()=>draw(q.value);
  rs.onmousedown=e=>{const d=e.target.closest("[data-go]");if(!d)return;
    const v=d.dataset.go;el.remove();
    if(v==="settings")document.getElementById("settings").classList.remove("hidden");
    else if(v==="theme")NC.toggleTheme();
    else if(v==="clearkeys"){NC.saveKey("");NC.toast("keys cleared");}
    else location.href=v;};
  el.addEventListener("keydown",e=>{if(e.key==="Escape")el.remove();});
};
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();NC.palette();}
  if(e.key==="Escape"){document.getElementById("settings")?.classList.add("hidden");document.getElementById("ncpalette")?.remove();}
});

/* theme toggle (button + action) */
NC.toggleTheme=()=>{
  const h=document.documentElement;
  h.dataset.theme=h.dataset.theme==="dark"?"light":"dark";
  localStorage.setItem("nc_theme",h.dataset.theme);
  document.querySelectorAll("#themebtn").forEach(b=>b.textContent=h.dataset.theme==="dark"?"☀":"🌙");
};
document.addEventListener("DOMContentLoaded",()=>{
  if(!document.getElementById("themebtn")){
    const b=document.createElement("button");
    b.id="themebtn"; b.className="btn ghost sm";
    b.style.cssText="position:fixed;bottom:16px;right:16px;z-index:60;box-shadow:var(--shadow-lg);opacity:.9";
    b.textContent=document.documentElement.dataset.theme==="dark"?"☀":"🌙";
    b.title="Toggle theme";
    b.onclick=()=>NC.toggleTheme();
    document.body.appendChild(b);
  }
});

/* ---------- a11y tabs (base-ui patterns): roving tabindex, arrow keys ---------- */
NC.tablist=()=>{
  document.querySelectorAll(".tablist:not([data-inited])").forEach(list=>{
    list.setAttribute("data-inited","1"); list.setAttribute("role","tablist");
    const tabs=[...list.querySelectorAll("[data-tab]")];
    const panels=[...list.parentElement.querySelectorAll(":scope > [data-panel]")];
    const sel=i=>focus=>{
      tabs.forEach((t,ti)=>{
        const on=ti===i;
        t.setAttribute("aria-selected",on?"true":"false");
        t.tabIndex=on?0:-1;
        t.setAttribute("role","tab");
      });
      panels.forEach((p,pi)=>{ if(pi===i)p.removeAttribute("hidden"); else p.setAttribute("hidden",""); });
      if(focus)tabs[i].focus();
    };
    tabs.forEach((t,i)=>{
      t.addEventListener("click",()=>sel(i,false)());
      t.addEventListener("keydown",e=>{
        let j=null;
        if(e.key==="ArrowRight")j=(i+1)%tabs.length;
        else if(e.key==="ArrowLeft")j=(i-1+tabs.length)%tabs.length;
        else if(e.key==="Home")j=0;
        else if(e.key==="End")j=tabs.length-1;
        if(j!=null){e.preventDefault();sel(j,false)();tabs[j].focus();}
      });
    });
    sel(0,false)();
  });
};

/* ---------- motion: scroll reveal, KPI count-up, header shadow, shared footer ---------- */
(function(){
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* header shadow on scroll */
  addEventListener("scroll",()=>{
    const n=document.querySelector(".nav");
    if(n)n.classList.toggle("scrolled",scrollY>8);
  },{passive:true});

  /* auto-mark reveal targets */
  function mark(){
    const sel=".card,.stat,.kpi,.ep,.tool,.gitem,.sec-h,section.blk";
    document.querySelectorAll(sel).forEach(el=>{
      if(!el.closest("[data-reveal]")&&!el.hasAttribute("data-reveal")&&!el.querySelector("[data-reveal]"))
        el.setAttribute("data-reveal","");
    });
    /* stagger within the same grid parent */
    document.querySelectorAll(".grid,[class*=cols-]").forEach(g=>{
      const kids=[...g.children].filter(c=>c.hasAttribute("data-reveal"));
      kids.forEach((c,i)=>{c.style.transitionDelay=(i%8)*55+"ms";});
    });
  }

  /* KPI count-up (spring physics when spring.js is present) */
  function countUp(){
    document.querySelectorAll(".kpi b, .stat b").forEach(el=>{
      const m=el.textContent.match(/^(<)?([\d.]+)([BKMk%]|ms)?$/);
      if(!m)return;
      const pre=m[1]||"",suf=m[3]||"",target=parseFloat(m[2]),dec=(target%1!==0)?1:0;
      const fmt=x=>pre+(dec?x.toFixed(dec):Math.round(x))+suf;
      if(reduced||!window.Spring){return;}
      const anim=Spring.to(target,{from:0,onFrame:x=>{el.textContent=fmt(x);}});
    });
  }

  document.addEventListener("DOMContentLoaded",()=>{
    /* shared animated footer */
    if(!document.querySelector(".ft")){
      const f=document.createElement("footer");
      f.className="ft"; f.setAttribute("data-reveal","");
      f.innerHTML=`<div class="wrap">
        <div class="ft-row">
          <span class="logo"><span class="mark">N</span> NEXCORE <small>AI PLATFORM</small></span>
          <nav class="ft-links">
            <a href="index.html">Overview</a><a href="chat.html">Chat</a><a href="image.html">Image</a>
            <a href="api.html">API</a><a href="studio.html">Agents</a><a href="sandbox.html">Sandbox</a>
            <a href="mcp.html">MCP</a><a href="pricing.html">Pricing</a><a href="docs.html">Docs</a>
            <a href="console.html">Console</a>
          </nav>
        </div>
        <div class="ft-row ft-bottom">
          <span>© 2026 NEXCORE · One API for everything.</span>
          <span class="ft-status"><span class="dot"></span> all systems operational</span>
        </div>
      </div>`;
      const sb=document.getElementById("settings")||null;
      sb?f.before(sb):document.body.appendChild(f);
    }
    mark();
    if(reduced){
      document.querySelectorAll("[data-reveal]").forEach(el=>el.classList.add("in"));
      return;
    }
    const io=new IntersectionObserver(es=>{
      es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target);}});
    },{threshold:.12,rootMargin:"0px 0px -40px 0px"});
    document.querySelectorAll("[data-reveal]").forEach(el=>io.observe(el));
    countUp();
  });
})();

/* copy buttons on all code blocks */
NC.copyCode=()=>{
  document.querySelectorAll("pre, code.code[data-lang]").forEach(p=>{
    if(p.querySelector(".cpy"))return;
    const b=document.createElement("button");
    b.className="btn ghost sm cpy";b.style.cssText="position:absolute;top:8px;right:8px";b.textContent="copy";
    p.style.position="relative";
    b.onclick=()=>{navigator.clipboard?.writeText(p.innerText.replace(/^copy\n?/,"")).then(()=>{
      b.textContent="copied ✓";setTimeout(()=>b.textContent="copy",1200);NC.toast("copied");});};
    p.appendChild(b);
  });
};
document.addEventListener("DOMContentLoaded",NC.copyCode);
document.addEventListener("DOMContentLoaded",NC.tablist);

/* header key-status pill (call from pages: NC.keyPill()) */
NC.keyPill=()=>{
  let p=document.getElementById("keypill");
  if(!p){
    p=document.createElement("span");p.id="keypill";p.className="pill";
    const nav=document.querySelector(".nav .wrap");
    if(nav)nav.insertBefore(p, nav.querySelector(".btn")||null);
  }
  const live=!!NC.key();
  p.textContent=live?"🔑 key active":"demo mode";
  p.className="pill "+(live?"ok":"warn");
};
document.addEventListener("DOMContentLoaded",NC.keyPill);

function page(){
  const p=location.pathname.split("/").pop()||"index.html";
  document.querySelectorAll(".nav-links a").forEach(a=>{
    a.classList.toggle("act",a.getAttribute("href")===p||(p==="index.html"&&a.getAttribute("href")==="index.html"));
  });
  const s=document.getElementById("settings");
  if(s) s.querySelector("input").value=NC.key();
}
document.addEventListener("DOMContentLoaded",page);
