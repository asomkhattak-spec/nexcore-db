/* NEXCORE motion — spring physics utilities (react-spring style: stiffness/damping/mass).
   Stiffness/damping come from the design tokens (--spring-*), so motion is tunable in one place. */
document.documentElement.classList.add("js"); /* gates reveal animations so content shows without JS */
const Spring = (()=>{
  function cfg(){
    const cs=getComputedStyle(document.documentElement);
    const n=k=>{const v=parseFloat(cs.getPropertyValue(k));return isNaN(v)?0:v;};
    return {stiffness:n("--spring-stiffness")||170, damping:n("--spring-damping")||22, mass:n("--spring-mass")||1};
  }
  function to(target,{from=0,onFrame,onRest}={}){
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){ onFrame&&onFrame(target); onRest&&onRest(); return {cancel(){}}; }
    const c=cfg(); let x=from, v=0, last=performance.now(), raf=null;
    const step=now=>{
      const dt=Math.min(.032,(now-last)/1000); last=now;
      const F=-c.stiffness*(x-target)-c.damping*v;
      v+=F/c.mass*dt; x+=v*dt;
      onFrame&&onFrame(x);
      if(Math.abs(v)<.002&&Math.abs(x-target)<.002){ onFrame&&onFrame(target); onRest&&onRest(); return; }
      raf=requestAnimationFrame(step);
    };
    raf=requestAnimationFrame(step);
    return {cancel(){ if(raf)cancelAnimationFrame(raf); }};
  }
  /* spring-driven value follower (used for the scroll progress bar) */
  function follower(set){
    let goal=0, x=0, v=0, last=performance.now(), running=false, raf=null;
    const c=cfg();
    const step=now=>{
      const dt=Math.min(.032,(now-last)/1000); last=now;
      const F=-c.stiffness*(x-goal)-c.damping*v;
      v+=F/c.mass*dt; x+=v*dt;
      set(x);
      if(Math.abs(x-goal)>1e-4||Math.abs(v)>1e-3) raf=requestAnimationFrame(step);
      else { x=goal; set(goal); running=false; }
    };
    return g=>{
      goal=g;
      if(!running){ running=true; last=performance.now(); raf=requestAnimationFrame(step); }
    };
  }
  return {to,follower,cfg};
})();

/* scroll progress bar: hairline at top, spring-settling width */
(function(){
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
    addEventListener("DOMContentLoaded",()=>{
      const bar=document.createElement("div");
      bar.id="scrollbar";
      bar.style.cssText="position:fixed;top:0;left:0;height:2px;width:0;background:var(--acc);z-index:101";
      document.body.appendChild(bar);
      const set=Spring.follower(p=>{ bar.style.width=(Math.max(0,Math.min(1,p))*100)+"%"; });
      const onScroll=()=>{
        const h=document.documentElement;
        set(h.scrollHeight>h.clientHeight ? h.scrollTop/(h.scrollHeight-h.clientHeight) : 0);
      };
      addEventListener("scroll",onScroll,{passive:true});
      onScroll();
    });
  }
})();
