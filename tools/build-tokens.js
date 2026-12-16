#!/usr/bin/env node
/* style-dictionary style generator: tokens/tokens.json -> css/tokens.css */
const fs=require("fs"),path=require("path");
const T=JSON.parse(fs.readFileSync(path.join(__dirname,"..","tokens","tokens.json"),"utf8"));
const L=n=>T.color[n].light, D=n=>T.color[n].dark;
let out=`/* GENERATED from tokens/tokens.json — do not edit by hand (tools/build-tokens.js) */\n`;
const emit=(vars)=>Object.entries(vars).map(([k,v])=>`  ${k}:${v};`).join("\n");
out+=`:root{\n`+emit({
 "--bg":L("bg"), "--bg2":L("bg2"), "--panel":L("panel"), "--panel2":L("panel2"),
 "--line":L("line"), "--line2":L("line2"), "--ink":L("ink"), "--mut":L("mut"), "--dim":L("dim"),
 "--acc":L("acc"), "--acc-ink":L("acc-ink"), "--ok":L("ok"), "--warn":L("warn"), "--bad":L("bad"),
 "--code-bg":L("code-bg"), "--code-ink":L("code-ink"), "--acc-soft":L("acc-soft"), "--ok-soft":L("ok-soft"), "--sel":L("sel"),
 "--shadow":T.shadow.base.light, "--shadow-lg":T.shadow.lift.light
})+"\n}\n";
out+=`html[data-theme="dark"]{\n`+emit({
 "--bg":D("bg"), "--bg2":D("bg2"), "--panel":D("panel"), "--panel2":D("panel2"),
 "--line":D("line"), "--line2":D("line2"), "--ink":D("ink"), "--mut":D("mut"), "--dim":D("dim"),
 "--acc":D("acc"), "--acc-ink":D("acc-ink"), "--ok":D("ok"), "--warn":D("warn"), "--bad":D("bad"),
 "--code-bg":D("code-bg"), "--code-ink":D("code-ink"), "--acc-soft":D("acc-soft"), "--ok-soft":D("ok-soft"), "--sel":D("sel"),
 "--shadow":T.shadow.base.dark, "--shadow-lg":T.shadow.lift.dark
})+"\n}\n";
out+=`/* shared (theme-independent) tokens */\n:root{\n`+emit({
 ...Object.fromEntries(Object.entries(T.space).map(([k,v])=>[`--s${k}`,v])),
 "--rs":T.radius.sm, "--r":T.radius.md, "--r-lg":T.radius.lg, "--r-full":T.radius.full,
 "--spring-stiffness":T["motion"]["spring-stiffness"], "--spring-damping":T["motion"]["spring-damping"], "--spring-mass":T["motion"]["spring-mass"],
 "--ease":T.motion.ease, "--dur-fast":T.motion["dur-fast"], "--dur":T.motion.dur, "--dur-slow":T.motion["dur-slow"],
 "--fs-s":T.type["scale-s"], "--fs-md":T.type["scale-md"], "--fs-l":T.type["scale-l"],
 "--fs-xl":T.type["scale-xl"], "--fs-2xl":T.type["scale-2xl"], "--fs-3xl":T.type["scale-3xl"],
 "--container-max":T.container.max
})+"\n}\n";
fs.writeFileSync(path.join(__dirname,"..","css","tokens.css"),out);
console.log("generated css/tokens.css ("+out.split("\n").length+" lines)");
