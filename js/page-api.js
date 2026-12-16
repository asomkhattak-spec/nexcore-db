const EPS=[
 {m:"GET",p:"/models",t:"List models",d:"All available model IDs, modalities and context sizes.",
  r:{data:[{id:"nexus-9-flash",modalities:["text"],context:262144},{id:"nexus-9-ultra",modalities:["text"],context:1048576},{id:"atlas-v2-flux",modalities:["image"],size_max:"4096"}]}},
 {m:"POST",p:"/chat/completions",t:"Chat completions",d:"Streaming + non-streaming, tool calls, structured outputs, thinking budgets.",
  b:{model:"nexus-9-flash",messages:[{role:"user",content:"Explain KV-cache in 2 lines"}],temperature:0.7,stream:false},
  r:{choices:[{message:{role:"assistant",content:"A KV-cache stores per-layer key/value tensors so new tokens attend to prior context in O(1) per step instead of recomputing the full attention matrix."}}]}},
 {m:"POST",p:"/embeddings",t:"Embeddings",d:"nexus-embed-2 → 4096-dim vectors, 100+ languages, $0.02/M tokens.",
  b:{model:"nexus-embed-2",input:"super heavyweight ai platform",dimensions:512},
  r:{data:[{embedding:"[0.013, -0.041, … 4096 dims]"}],usage:{prompt_tokens:8}}},
 {m:"POST",p:"/images/generations",t:"Image generation",d:"atlas-v2-flux up to 4096². Returns base64 or a signed URL.",
  b:{model:"atlas-v2-flux",prompt:"neon dragon, cinematic",size:"1024x1024",n:1},
  r:{data:[{url:"https://cdn.ncore.ai/img/…",revised_prompt:"neon dragon, cinematic, 8k"}]}},
 {m:"GET",p:"/vectors/search",t:"RAG search (private)",d:"Hybrid vector + keyword retrieval across managed stores with reranking.",
  r:{hits:[{id:"doc_42",score:0.91,snippet:"NEXCORE pricing tiers…"}]}}
];
document.getElementById("eps").innerHTML=EPS.map((e,i)=>`
 <div class="ep" id="epx${i}"><div class="h" onclick="this.parentNode.classList.toggle('open')">
   <span class="m ${e.m.toLowerCase()}">${e.m}</span><span class="p mono">${e.p}</span></div>
 <div class="b"><h3 style="margin:0">${e.t}</h3><p class="dim" style="font-size:.85rem">${e.d}</p>
 ${e.b?`<h4 style="font-size:.8rem;color:var(--dim)">Request body</h4><pre class="mono">${JSON.stringify(e.b,null,2).replace(/</g,"&lt;")}</pre>`:""}
 ${e.r?`<h4 style="font-size:.8rem;color:var(--dim)">Example response</h4><pre class="mono">${JSON.stringify(e.r,null,2).replace(/</g,"&lt;")}</pre>`:""}
 ${e.m==="POST"?`<button class="btn ghost sm" onclick="tryEp('${i}')">▶ Try it</button>`:""}</div></div>`).join("");
const SNI={
py:`import ncore
nc = ncore.NCore(base_url="https://api.ncore.ai/v1")
r = nc.chat.create(model="nexus-9-flash",
    messages=[{"role":"user","content":"Explain KV-cache in 2 lines"}])
print(r.choices[0].message.content)`,
js:`import NCore from "@ncore/sdk";
const nc = new NCore({ baseURL: "https://api.ncore.ai/v1" });
const r = await nc.chat.create({
  model: "nexus-9-flash",
  messages: [{ role: "user", content: "Explain KV-cache in 2 lines" }],
});
console.log(r.choices[0].message.content);`,
curl:`curl https://api.ncore.ai/v1/chat/completions \\
  -H "Authorization: Bearer $NCCORE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"nexus-9-flash","messages":[{"role":"user","content":"Explain KV-cache in 2 lines"}]}'`};
function fillSnips(){
  const map={py:"snip-py",js:"snip-ts",curl:"snip-curl"};
  for(const k in SNI){const el=document.getElementById(map[k]);if(el)el.textContent=SNI[k];}
}
fillSnips();
const SPEC={chat:{verb:"POST",path:"/chat/completions",body:EPS[1].b},
            embed:{verb:"POST",path:"/embeddings",body:EPS[2].b},
            image:{verb:"POST",path:"/images/generations",body:EPS[3].b},
            models:{verb:"GET",path:"/models",body:null}};
function buildReq(){
  const s=SPEC[document.getElementById("ep").value];
  document.getElementById("pgreq").textContent = s.body
    ? `${s.verb} ${s.path}\nAuthorization: Bearer <key>\n\n${JSON.stringify(s.body,null,2)}`
    : `${s.verb} ${s.path}\nAuthorization: Bearer <key>`;
}
function tryEp(i){
  const e=EPS[i];
  document.getElementById("ep").value={chat:"chat",embed:"embed",image:"image"}[e.p]||"chat";
  buildReq(); playground();
}
function syncBase(){
  const b=(localStorage.getItem("nc_base")||"https://api.ncore.ai/v1").replace(/\/v1\/v1/,"/v1");
  document.getElementById("baselabel").textContent=b;
  document.getElementById("pgkey").value=NC.key();
  const live=!!NC.key(),el=document.getElementById("pgmode");
  el.textContent=live?"LIVE · real endpoint":"demo mode"; el.className="pill "+(live?"ok":"warn");
}
async function playground(){
  const m=document.getElementById("ep").value,key=document.getElementById("pgkey").value.trim()||NC.key();
  document.getElementById("pgkey").value=key;
  const res=document.getElementById("pgres"),s=SPEC[m];
  if(!key){
    let out;
    if(m==="chat") out={choices:[{message:{role:"assistant",content:NC.demoReply("Explain KV-cache in 2 lines")}}]};
    else if(m==="embed") out={data:[{embedding:"[0.013, -0.041, … 4096 dims]"}]};
    else if(m==="image") out={data:[{url:"https://image.pollinations.ai/prompt/neon%20dragon%2C%20cinematic?width=1024&height=1024&model=flux&nologo=true"}]};
    else out={data:["nexus-9-flash","nexus-9-ultra","nexus-mini","nexus-code-x","nexus-vision","atlas-v2-flux"]};
    res.textContent=JSON.stringify(out,null,2)+"\n\n// demo response — add an API key to hit the real endpoint";
    return;
  }
  res.textContent="⏳ running…";
  try{
    const base=(localStorage.getItem("nc_base")||"https://api.ncore.ai/v1").replace(/\/$/,"");
    const r=await fetch(base+s.path,{method:s.verb,
      headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},
      ...(s.body?{body:JSON.stringify(s.body)}:{})});
    const t=await r.text();
    res.textContent=(r.ok?"✅":"❌")+" "+r.status+" "+s.path+"\n"+t.slice(0,4000);
  }catch(e){
    res.textContent="❌ network/CORS error: "+e.message+
      "\n\nDemo fallback:\n"+JSON.stringify({choices:[{message:{content:NC.demoReply("KV-cache")}}]},null,2);
  }
}
document.getElementById("ep").addEventListener("change",buildReq);
document.getElementById("set_base").value=localStorage.getItem("nc_base")||"https://api.ncore.ai/v1";
document.getElementById("set_key").value=NC.key();
buildReq(); syncBase();
