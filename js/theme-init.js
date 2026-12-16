/* set theme before paint */
(function(){
  var t=localStorage.getItem("nc_theme");
  if(!t){ t=(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"; }
  document.documentElement.dataset.theme=t;
})();
