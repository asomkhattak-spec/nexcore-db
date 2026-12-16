NCB.boot(["models","agents"],{
 models:d=>{ if(!d||!d.models)return;
   document.querySelector("#modeltable tbody").innerHTML=d.models.map(m=>
     `<tr><td><b>${m.id}</b></td><td>${m.kind}</td><td>${m.ctx}</td>
      <td class="num">${m.price_in!==undefined?"$"+m.price_in.toFixed(2):"–"}</td>
      <td class="num">${m.price_out!==undefined?"$"+m.price_out.toFixed(2):(m.price_image!==undefined?"$"+m.price_image.toFixed(2)+" / img":"–")}</td>
      <td class="num">${m.tps!=null?m.tps.toLocaleString():"–"}</td></tr>`).join("");
   NC.toast("model catalog loaded from GitHub db");
 }});
document.addEventListener("DOMContentLoaded",()=>{
  const b=document.getElementById("set_base"),k=document.getElementById("set_key"),m=document.getElementById("set_model");
  b.value=localStorage.getItem("nc_base")||b.value; k.value=NC.key();
  const dm=localStorage.getItem("nc_model"); if(dm) m.value=dm;
});
