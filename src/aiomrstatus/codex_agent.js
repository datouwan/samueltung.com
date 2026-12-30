import {plan,planCss,planScript,notagenProgress} from "./codex_plan.js";
import {faces} from "./codex_faces.js";
import {collectionPanel} from "./codex_collection.js";
// Only reviewed, human-readable updates. No command execution or access to local logs.
const key = "ai-omr:agents:v1";
const headers = {
  "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
};
const send = (body, status=200, type="text/plain") => new Response(body, {
  status, headers: {...headers, "Content-Type":type+"; charset=utf-8"}
});
const states = ["Assigned","Working","Review","Verified","Blocked","Paused"];
function valid(rows) {
  const isText = v => typeof v === "string" && v.trim() && v.length <= 500;
  return Array.isArray(rows) && rows.length > 0 &&
    rows.every((r,i)=>Array.isArray(r) && (r.length===7||r.length===8) && r.every(isText) &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(r[0]) && Number.isFinite(Date.parse(r[0])) &&
      (!i || rows[i-1][0]<=r[0]) && states.includes(r[3]) && /^[A-Za-z]{2,20}$/.test(r[1])) &&
    rows.some(r=>r[1]==="Master");
}
export async function agentPush(req,env) {
  if(!env.TRAIN_PUSH_TOKEN || req.headers.get("Authorization")!=="Bearer "+env.TRAIN_PUSH_TOKEN) return send("Denied",401);
  // Bound the snapshot in bytes, never truncate older events.
  const maxBytes=8*1024*1024;
  if(Number(req.headers.get("Content-Length"))>maxBytes) return send("Too large",413);
  const bytes=await req.arrayBuffer();
  if(bytes.byteLength>maxBytes) return send("Too large",413);
  const body=new TextDecoder().decode(bytes);
  let rows;
  try { rows=JSON.parse(body); } catch { return send("Invalid JSON",400); }
  if(!valid(rows)) return send("Invalid event",400);
  const data=JSON.stringify(rows);
  if(new URL(req.url).searchParams.has("verify")) return send("verification",(await env.TRAIN_KV.get(key))===data?200:409);
  await env.TRAIN_KV.put(key,data);
  return send("saved");
}
export async function agentFeed(req,env) {
  if(!["GET","HEAD"].includes(req.method)) return send("",405);
  return send((await env.TRAIN_KV.get(key))||"[]",200,"application/json");
}
export function agentPage(req) {
  if(!["GET","HEAD"].includes(req.method)) return send("",405);
  return send(page,200,"text/html");
}
const page = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Agent desk · Spiccato Studio</title>
<style>
*{box-sizing:border-box}
:root{--ink:#142d3b;--fade:#526977;--teal:#026e69;--border:#d7dfdc;--paper:#f6f7f3;--line:#93b4af}
body{margin:0;color:var(--ink);background:var(--paper);font:15px/1.5 system-ui,sans-serif}
header{background:#102d3a;color:white}
nav,main{max-width:1170px;margin:auto;padding:0 4%}
nav,.row,.brand,.tools{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
nav{min-height:70px;padding-block:14px}
.brand{font:22px Georgia,serif;gap:10px}
svg{vertical-align:middle}a{color:#c9ede7;font-size:14px;text-decoration:none}a:hover{text-decoration:underline}
main{padding-block:36px 64px}h1,h2,p{margin:0}h1{font:normal clamp(35px,5vw,50px)/1.15 Georgia,serif;letter-spacing:-1.4px}
h2{font-size:19px;font-weight:600}small,.muted,time{font-size:13px;color:var(--fade)}
button,select{cursor:pointer;background:white;border:1px solid var(--border);color:inherit;padding:10px 14px;border-radius:9px;font:inherit}
button:focus-visible,select:focus-visible{outline:3px solid #159b96;outline-offset:3px}
button:hover{border-color:var(--teal)}
#sync{margin:8px 0 18px} #sync strong{color:#855700} #latestActivity{margin-bottom:8px} .tools{gap:9px}
.map{padding:24px;background:radial-gradient(#c5d7d450 1px,transparent 1px) 0 0/16px 16px,#e9efeb;border:1px solid var(--border);border-radius:18px}
.node{display:block;padding:17px 18px;text-align:left;width:100%;position:relative;box-shadow:0 2px 3px #1231}
.node[aria-pressed=true]{box-shadow:0 0 0 2px var(--teal)}
.node strong{font-size:16px}.node p{margin-top:8px;font-size:14px}
.badge{display:inline-block;border-radius:20px;background:#e8eef4;color:#405f79;padding:3px 10px;font-size:12px;font-weight:600}
.Verified,.Working{background:#d7f2e9;color:#046856}.Review{background:#fff0cc;color:#855700}.Blocked{background:#ffe1da;color:#932f26}
#detail{background:white;border:1px solid var(--border);border-radius:14px;padding:20px;margin-top:16px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:14px}
.label{color:var(--teal);font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:5px}
.log{margin:32px 0 12px}
details{border-top:1px solid var(--border)}
summary{display:grid;align-items:center;grid-template-columns:150px 190px 1fr auto;gap:12px;cursor:pointer;padding:15px 3px;list-style:none}
summary::-webkit-details-marker{display:none}summary:after{content:'+';color:var(--teal);font-size:20px}details[open] summary:after{content:'−'}
details p{padding:0 4px 14px;max-width:850px} #empty{padding:26px 0}
@media(max-width:820px){#team,.cols{grid-template-columns:1fr}#team:before{display:none}#team{padding-top:0}#team .node:first-child:before{display:none}.map{padding:16px}#root{max-width:none}summary{grid-template-columns:1fr auto auto;gap:5px}summary span{grid-row:2;grid-column:1/4}summary:after{grid-column:3;grid-row:1}main{padding-top:22px}.brand{font-size:19px}.cols{gap:12px}}
#motion{font-size:13px;min-height:44px}#network{position:relative;display:grid;grid-template-columns:28% 1fr 29%;align-items:center;margin:18px 0}
#team,#links{display:grid;gap:14px;z-index:1}
#team{grid-column:3}
#links{grid-column:2;justify-items:center;pointer-events:none}
#links>div{min-height:68px;display:grid;place-items:center}
#root{grid-column:1;z-index:1}
#root button{background:#163846;color:white;border-color:#163846}
#root small{color:#bcd8d7}
#paths{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
#paths path{stroke:#92b5b1;stroke-width:1.7;fill:none}
#paths .active{stroke:var(--teal);stroke-width:2.5}
#paths path.selected{stroke:#773e9b;stroke-width:4}
#paths circle.selected{fill:#773e9b}
#paths circle{fill:#049b8b;stroke:white;stroke-width:1.5}
.node{min-height:68px;display:flex;flex-direction:column;justify-content:center;padding:8px 12px;gap:2px}
.node strong,.node small{flex:none;line-height:1.28;white-space:normal;overflow-wrap:anywhere;max-width:100%}
.node[aria-pressed=true]{border-color:var(--teal);box-shadow:0 0 0 2px var(--teal)}
.edge{pointer-events:auto;padding:5px 11px;font-weight:600;font-size:13px;color:#42625f;max-width:100%;border-radius:22px;line-height:1.3}
.node.busy{background:#e4f6f1;border-color:var(--teal)}
.edge.on{box-shadow:0 0 0 2px var(--teal)}
.edge.busy,#play,#live[aria-pressed=true]{color:white;background:var(--teal);border-color:var(--teal)}
#transport{display:flex;gap:8px;align-items:center;border-top:1px solid #c6d8d5;padding-top:16px}
#transport button{min-height:44px;min-width:44px;padding:5px 10px}
#play{width:86px}#next,#back{font-size:22px}
#seek{min-width:30px;flex:1;height:32px;accent-color:var(--teal);cursor:pointer}
#count{font-variant-numeric:tabular-nums;font-size:13px;white-space:nowrap}
button:disabled{opacity:.45;cursor:default}
.caption{margin-top:12px;font-size:13px;color:var(--fade)}
#detail h2{font-size:18px}#detail .label{margin-bottom:6px}
details.current{background:#e3f1ed;border-radius:8px}
summary strong{font-size:14px}
@media(max-width:650px){
 #network{grid-template-columns:29% 1fr 33%}
 .node{padding:6px}.node strong{font-size:13px}.node small{font-size:11px}
 .edge{font-size:11px;padding:6px 4px;max-width:96px}
 #transport{gap:4px;flex-wrap:wrap}#seek{flex-basis:100%;order:-1}
 #count{margin-left:auto}.caption{gap:6px}#filter{padding:7px}
 .map{padding:10px}#detail{padding:14px}
}
#network{grid-template-columns:minmax(0,28%) minmax(0,1fr) minmax(0,29%)}
#root,#links,#team,.node,#links>div{min-width:0;max-width:100%}
.edge{min-height:44px;min-width:44px;max-width:95%;padding:4px 10px}
.edge span{display:block;max-width:22ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:400;font-size:12px}
#links>div{width:100%}
#links .edge{justify-self:center}
#history details button{margin:0 0 14px 4px}
@media(max-width:650px){
 #network{grid-template-columns:28% minmax(0,1fr) 31%}
 .edge{font-size:11px;padding:3px 4px}
 .edge span{font-size:10px;max-width:22vw}
 .node small{white-space:normal;line-height:1.35}
}
#roster{display:block;color:var(--teal);font-weight:600}
@media(max-height:850px){
 main{padding-top:14px}#sync{margin:4px 0 12px}
 .map{padding-block:12px}#network{margin:10px 0}
 #team,#links{gap:8px}
 .node{padding-block:6px}
}
@supports (grid-template-rows:subgrid){
 #network{grid-template-rows:repeat(var(--rows,1),auto);row-gap:8px}
 #root,#team,#links{grid-row:1/-1}
 #team,#links{grid-template-rows:subgrid;align-self:stretch;row-gap:inherit}
}
.node .tier{font-size:12px;color:var(--teal);font-weight:600}
@media(max-width:650px){
 #network{grid-template-columns:27% minmax(0,1fr) 38%}
 .node{padding:6px 4px}
 .node small,.node .tier{font-size:11px}
 .node,#links>div{min-height:78px}
 .edge span{max-width:18vw}
}
#currentTeam a{display:block;color:var(--teal);text-decoration:underline;padding:8px 0;overflow-wrap:anywhere}
#parallel{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:8px;margin:8px 0 18px}
#parallel button{display:grid;text-align:left;gap:3px;white-space:normal;overflow-wrap:anywhere;min-width:0;padding:10px 13px;border-radius:12px;border-left:3px solid var(--teal)}
#parallel strong{color:var(--teal)}
#working{margin-top:10px;font-size:13px;color:var(--teal);overflow-wrap:anywhere}
#parallel small{font-size:12px;color:var(--fade)}
#progress{padding:18px 20px;margin-bottom:22px;background:white;border:1px solid var(--border);border-radius:16px}
#progress h2{overflow-wrap:anywhere}
#result{color:var(--teal);font-variant-numeric:tabular-nums}
#segments{display:flex;gap:3px;border-radius:6px;overflow:hidden;margin:14px 0 9px;height:12px}
#segments i,#legend i,#areas i{background:var(--tone)}
#legend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px;color:var(--fade)}
#legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px}
#nowDesk{margin:15px 0 0;font-size:14px;overflow-wrap:anywhere}
#nowDesk div{margin-top:6px;color:var(--fade)}
#nowDesk strong{color:var(--teal)}
#areas{margin-top:12px}
#areas details{border-top:1px solid var(--border);margin:0;padding:0}
#areas summary{grid-template-columns:minmax(165px,24%) 1fr minmax(135px,auto) 18px;gap:12px;font-size:14px;padding:11px 0;overflow-wrap:anywhere}
#areas .track{grid-row:1;grid-column:2;display:flex;gap:2px;height:9px;overflow:hidden;border-radius:5px;background:#eef2f4}
#areas summary small{grid-row:1;text-align:right;font-variant-numeric:tabular-nums}
#areas summary:after{grid-column:4;grid-row:1}
#areas .tasks{display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));padding-bottom:14px}
#areas .tasks button{min-width:0}
@media(max-width:650px){#areas summary{grid-template-columns:1fr auto 16px;gap:6px}#areas summary:after{grid-column:3}#areas .track{grid-row:2;grid-column:1/-1}}
#breakdown button{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;text-align:left;gap:2px 8px;font-size:14px;overflow-wrap:anywhere}
#breakdown button small{grid-column:1/-1}
@media(max-width:480px){#progress{padding:14px}#progress .row{gap:5px}}
#pieceTask{width:100%;text-align:left;white-space:normal;padding:12px 18px;margin-bottom:14px;background:#e9f5f3;color:#164c4c;border:1px solid #abd6ce;border-radius:14px}
#pieceTask small{display:block;margin-top:4px}
#collection{background:#fff;border:1px solid var(--border);border-radius:16px;padding:18px 20px;margin-bottom:18px}
#goalResult,.goalStatus{color:var(--teal);font-weight:650}
#goalBars{display:flex;gap:5px;margin:12px 0 7px}
.goalTile{height:10px;border-radius:4px;background:#e3e9e9;flex:1}
.goalTile.checked{background:#69b9b3}.goalTile.done{background:#00605c}
#goalNote{background:#e9f5f3;color:#164c4c;font-size:14px;padding:10px 12px;margin:12px 0;border-radius:8px}
#goalGroups summary{grid-template-columns:1fr auto 16px;padding:8px 0;gap:8px}
#goalGroups summary:after{grid-column:3;grid-row:1}
#goalGroups article{background:var(--paper);border-radius:9px;margin-bottom:10px;padding:12px;font-size:14px;overflow-wrap:anywhere}
#goalGroups article .row{gap:4px}#goalGroups article>small{display:block;margin:4px 0}
#goalStats{display:block;font-weight:600;margin-bottom:4px}
#goalHelp{display:block;margin:0 0 12px}
@media(max-width:540px){#collection{padding:14px}#collection .row{gap:4px}#goalGroups summary small{grid-column:1/3;grid-row:2}#goalGroups summary{gap:0}}
.face{display:block;flex:none;width:44px;height:44px;border-radius:50%;overflow:hidden;pointer-events:none}
#root .face{width:56px;height:56px}
.node:has(.face){padding-left:66px;position:relative}
.node .face{position:absolute;left:11px;top:50%;transform:translateY(-50%)}
#root .node{padding-left:78px}
#parallel strong{display:flex;align-items:center;gap:9px}
#parallel .face{width:32px;height:32px}
@media(max-width:740px){
 #root .node,.node:has(.face){padding-left:6px;align-items:center;text-align:center}
 .node .face,#root .face{position:static;transform:none;width:32px;height:32px;margin:1px auto 3px}
}
${planCss}
</style>
${faces}
<header><nav><div class="brand"><svg width="30" height="32" viewBox="0 0 30 32" fill="none" stroke="#86ded2" stroke-width="3" stroke-linecap="round"><path d="M3 15v5M9 9v16M15 4v23M21 8v14M27 12v4"/></svg>Spiccato Studio</div><a href="/ai-omr/codex-status">OMR milestones ↗</a></nav></header>
<main>
<div class="row"><h1>Agent desk</h1><button id="refresh">↻ &nbsp;Refresh</button></div>
<p class="muted" id="sync" role="status">Loading reports…</p>
${plan}
<div id="overview" role="tabpanel" aria-labelledby="overviewTab" tabindex="0">
<p id="empty" hidden>No assignments reported yet.</p>
<div id="board" hidden>
<button id="pieceTask" hidden aria-controls="areas"></button>
<section id="collection" aria-labelledby="goalTitle">
<div class="label">Overall goal · Reference collection</div>
<div class="row"><h2 id="goalTitle">100% notation and playback accuracy</h2><strong id="goalResult"></strong></div>
<div id="goalBars" aria-hidden="true"></div>
<strong id="goalSummary"></strong>
<div id="goalNote"></div>
<small id="goalStats"></small>
<small id="goalHelp">Local reader replay · latest reviewed counts. Clear means no review flag. A visual review records a completed check, including earlier builds. Full verification requires matching notation and synchronized playback with no unresolved errors. Expand a group for details.</small>
<div id="goalGroups"></div>
</section>
${notagenProgress("notagenOverview")}
<p id="latestActivity" role="status"></p>
<div class="row"><h2 id="openCount">Open assignments</h2><small>Latest reports · Independent of replay</small></div>
<div id="parallel" aria-labelledby="openCount"></div>
<section id="progress" hidden aria-labelledby="scope">
<div class="label">Current task · Latest plan only</div>
<div class="row"><h2 id="scope"></h2><strong id="result" role="status"></strong></div>
<div id="segments" aria-hidden="true"></div><div id="legend"></div>
<small>This percentage resets with each plan and counts verified helper tasks. Recognition accuracy is measured separately. Totals include “Earlier” tasks awaiting verification. Replay changes only the graph and report detail.</small>
<div id="nowDesk"></div><div id="breakdown"><div id="areas"></div></div>
</section>
<section class="map" aria-label="Command flow">
<div class="row"><div><h2 id="flowTitle">Command flow</h2><small id="roster"></small></div><div class="tools"><button id="motion">Pause motion</button><button id="live">Latest</button></div></div>
<p id="currentTeam" hidden><a href="#openCount"></a></p>
<div id="network"><svg id="paths" aria-hidden="true"></svg><div id="root"></div><div id="links"></div><div id="team"></div></div>
<div id="transport"><button id="play">Replay</button><button id="back" aria-label="Previous event">‹</button><input type="range" id="seek" min="0" value="0" aria-label="History position"><button id="next" aria-label="Next event">›</button><output id="count"></output></div>
<div class="row caption"><span id="when"></span><select id="filter" aria-label="Filter history by agent"></select></div>
<p id="working" role="status"></p>
</section>
<section id="detail" aria-live="polite"></section>
<div class="row log"><h2>Activity</h2><small>Select an event to show its path</small></div>
<section id="history"></section><button id="older" hidden>Show older events</button></div></div></main>
<script>
const $=id=>document.getElementById(id);
const el=(tag,text,cls="")=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
let rows=[],cursor=-1,following=true,timer=null,savedOnly=false;
const fmt=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZone:"America/Los_Angeles"});
function stamp(s){return fmt.format(new Date(s))+" PT"}
const name=id=>"Spicaato "+id;
const entries=()=>rows.map((_,i)=>i).filter(i=>!$("filter").value||rows[i][2]===$("filter").selectedOptions[0]?.dataset.agent);
const actions={Assigned:"Assigned",Working:"Working",Review:"Review",Verified:"Verified",Paused:"Paused",Blocked:"Blocked"};
function route(r){
 const [_,id,,state]=r;
 if(id==="Master")return "Master → Record";
 return state==="Assigned"||state==="Verified"?"Master → "+id:id+" → Master";
}
function portrait(parent,alias){
 if(!/^[A-Za-z]+$/.test(alias)||!document.getElementById("face-"+alias))return;
 const svg=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");
 svg.setAttribute("class","face");svg.setAttribute("viewBox","0 0 64 64");svg.setAttribute("aria-hidden","true");
 use.setAttribute("href","#face-"+alias);svg.append(use);parent.prepend(svg);
}
function node(id,alias,state,i,roleIndex=i){
 const b=el("button","","node");
 b.append(el("strong",id),el("small",alias+" · "+state));
 portrait(b,alias);
 const tier=id==="Record"?"":rows[roleIndex]?.[7];
 if(tier)b.append(el("small",tier,"tier"));
 b.setAttribute("aria-label",[id,alias,state,tier].filter(Boolean).join(" "));
 b.setAttribute("aria-pressed",String(i===cursor));
 b.disabled=i<0;b.onclick=()=>following?inspectLive(i):jump(i);
 return b;
}
const ns="http://www.w3.org/2000/svg";
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let motionEnabled=true;
function paths(animate=true){
 $("motion").disabled=reduced.matches;
 $("motion").textContent=reduced.matches?"Motion off":motionEnabled?"Pause motion":"Resume motion";
 const svg=$("paths"),box=svg.getBoundingClientRect(),root=$("root").getBoundingClientRect();
 svg.replaceChildren();
 if(!box.width)return;
 const x=root.right-box.left,y=root.top-box.top+root.height/2;
 // Selection alone must never turn an idle graph into an active assignment.
 const focus=$("filter").selectedOptions[0]?.dataset.agent;
 [...$("team").children].forEach((btn,j)=>{
  const rect=btn.getBoundingClientRect(),end=rect.left-box.left,cy=rect.top-box.top+rect.height/2;
  const edge=$("links").children[j].firstChild;
  const active=edge.classList.contains("busy");
  const path=document.createElementNS(ns,"path"),mid=x+(end-x)*.28;
  path.setAttribute("d",["M",x,y,"C",mid,y,x,cy,mid,cy,"L",end,cy].join(" "));
  if(active)path.classList.add("active");
  const selected=active && focus && edge.dataset.agent===focus;
  if(selected)path.classList.add("selected");
  svg.append(path);
  if(!animate||!motionEnabled||reduced.matches||document.hidden)return;
  // The filter selects history events. Motion represents the whole snapshot.
  if((following&&savedOnly)||!active)return;
  const dot=document.createElementNS(ns,"circle"),move=document.createElementNS(ns,"animateMotion");
  if(selected)dot.classList.add("selected");
  dot.setAttribute("r",selected?7:5);move.setAttribute("path",path.getAttribute("d"));
  move.setAttribute("dur","1.8s");move.setAttribute("repeatCount","indefinite");move.setAttribute("begin","indefinite");
  if(edge.dataset.reverse==="true"){
    move.setAttribute("keyPoints","1;0");move.setAttribute("keyTimes","0;1");move.setAttribute("calcMode","linear");
  }
  dot.append(move);svg.append(dot);move.beginElement();

 });
}
function taskId(title){return title.match(/ #([a-zA-Z0-9_-]+)$/)?.[1]}
function latestByAgent(end){
 const latest=new Map();
 for(let i=0;i<end;i++)latest.set(rows[i][2],i);
 return latest;
}
// A repeated cycle tag on distinct simultaneous jobs cannot identify one handoff.
// Fall back to the documented owner + title key for that tag within this plan.
function sharedTags(end){
 const shared=new Set(),batch=new Map();
 for(let i=0;i<end;i++){
  const [date,role,agent,state,title]=rows[i];
  if(i && date!==rows[i-1][0])batch.clear();
  if(role==="Master"&&title.startsWith("Plan · ")){shared.clear();batch.clear()}
  if(role==="Master"||state!=="Working")continue;
  const id=taskId(title);
  if(!id||!/^\\d+$/.test(id))continue;
  const other=batch.get(id);
  if(other&&other[2]!==agent&&other[4]!==title)shared.add(id);
  batch.set(id,rows[i]);
 }
 return shared;
}
// Resolve handoffs only through the visible instant, never using future reports.
function assignmentSnapshot(end){
 const latest=new Map(),owners=new Map(),shared=sharedTags(end);
 for(let i=0;i<end;i++){
  const [,role,agent,,title]=rows[i];
  if(role==="Master"&&title.startsWith("Plan · ")){latest.clear();owners.clear()}
  const id=role!=="Master"&&taskId(title);
  if(id&&!shared.has(id)){
   const prior=owners.get(id);
   if(prior!==undefined&&latest.get(rows[prior][2])===prior)latest.delete(rows[prior][2]);
   owners.set(id,i);
  }
  latest.set(agent,i);
 }
 return latest;
}
const openTask=r=>r&&r[1]!=="Master"&&["Assigned","Working"].includes(r[3]);
// A plan starts a new scope. Repeated reports and handoffs update the same task.
function category(title){
 const name=title.split(" · ")[0];
 if(name==="Mazurka No. 2")return name;
 if(["Piano","Violin","Quartet","Violin and piano","Agent Desk","NotaGen-X"].includes(name))return name;
 if(/playback|legato|gain|volume|dynamic|seeking|sustain|replay|scheduler|swift|starting on/i.test(title))return "Playback";
 if(/edit|undo|correction|journal/i.test(title))return "Editor";
 if(/review|audit|check|validat|test|regression|control|protect|safeguard|safety|independent|archive|release|integration|verification/i.test(title))return "Quality & release";
 if(/layout|geometry|engraving|render|display|placement|visibility|alignment|collision|clearance|visual/i.test(title))return "Score layout";
 return "Recognition";
}
function progress(){
 const start=rows.findLastIndex(r=>r[1]==="Master"&&r[4].startsWith("Plan · "));
 const tasks=new Map(),shared=sharedTags(rows.length);
 if(start>=0)for(let i=start+1;i<rows.length;i++){
  const [,,owner,,title]=rows[i];
  const id=taskId(title);
  if(rows[i][1]!=="Master")tasks.set(id&&!shared.has(id)?"id:"+id:owner+"|"+title,i);
 }
 const piece=$("pieceTask");
 piece.hidden=true;
 $("progress").hidden=!tasks.size;
 if(!tasks.size)return;
 const list=[...tasks.values()],total=list.length;
 $("scope").textContent=rows[start][4].slice(7);
 const latest=new Set(latestByAgent(rows.length).values());
 const stateOf=i=>latest.has(i)||rows[i][3]==="Verified"?rows[i][3]:"Earlier";
 const recent=list.filter(i=>["Assigned","Working","Review","Blocked"].includes(stateOf(i))).sort((a,b)=>b-a);
 const current=rows.findLastIndex(r=>r[1]==="Master");
 const last=rows.length-1;
 const headline=rows[last];
 $("nowDesk").replaceChildren(el("strong","Latest update · "),document.createTextNode(headline[2]+" · "+headline[3]+" · "+headline[4]+" · "+stamp(headline[0])));
 const live=recent.slice();
 if(current>start&&["Assigned","Working","Review","Blocked"].includes(rows[current][3]))live.unshift(current);
 for(const i of live){
  if(i===last)continue;
  const [date,,agent,state,title]=rows[i];
  const line=el("div","");
  line.append(el("strong",agent+" · "+state+" · "),document.createTextNode(title+" · "+stamp(date)));
  $("nowDesk").append(line);
 }
 const colors={Verified:"#01756a",Review:"#db9828",Working:"#4279b0",Assigned:"#a5b8ce",Blocked:"#c35348",Paused:"#888991",Earlier:"#cbd3d9"};
 $("segments").replaceChildren();$("legend").replaceChildren();
 for(const [state,color] of Object.entries(colors)){
  const count=list.filter(i=>stateOf(i)===state).length;
  if(state==="Verified")$("result").textContent=Math.floor(100*count/total)+"% of helper tasks verified ("+count+"/"+total+")";
  if(!count)continue;
  const bar=el("i",""),item=el("span",count+" "+state.toLowerCase());
  bar.style.flex=count;bar.style.setProperty("--tone",color);
  if(state==="Earlier")item.title="Older reports without a matching verification. Excluded from current activity.";
  item.style.setProperty("--tone",color);item.prepend(el("i",""));
  $("segments").append(bar);$("legend").append(item);
 }
 const areas=new Map();
 for(const i of list){
  const area=category(rows[i][4]);
  if(!areas.has(area))areas.set(area,[]);
  areas.get(area).push(i);
 }
 const container=$("areas"),active=document.activeElement;
 const focused=container.contains(active)?active.dataset.focusKey:null;
 const plan=rows[start][0]+"|"+rows[start][4];
 const expanded=new Set(container.dataset.plan===plan?[...container.querySelectorAll("details[open]")].map(d=>d.dataset.area):[]);
 container.dataset.plan=plan;
 function taskCard(i){
  const [date,,alias,state,title,detail]=rows[i];
  const button=el("button","");button.dataset.task=alias+"|"+title;button.title=detail;button.dataset.focusKey="task:"+(shared.has(taskId(title))?button.dataset.task:taskId(title)||button.dataset.task);
  button.append(el("span",title),el("span",stateOf(i),"badge "+stateOf(i)),el("small",alias+" · "+(stateOf(i)==="Earlier"?state+" · ":"")+stamp(date)));
  button.onclick=()=>{
   inspectLive(i);
   const heading=$("detail").querySelector("h2");
   heading.tabIndex=-1;heading.focus({preventScroll:true});
   $("detail").scrollIntoView({block:"center"});
  };
  return button;
 }
 container.replaceChildren(...Array.from(areas,([area,indices])=>{
  const group=el("details",""),row=el("summary",""),track=el("span","","track"),labels=[];
  group.dataset.area=area;
  group.open=expanded.has(area);
  row.dataset.focusKey="area:"+area;
  const states=indices.map(stateOf);
  for(const [state,color] of Object.entries(colors)){
   const n=states.filter(s=>s===state).length;
   if(!n)continue;
   const block=el("i","");block.style.flex=n;block.style.setProperty("--tone",color);
   track.append(block);labels.push(n+" "+state.toLowerCase());
  }
  const n=states.filter(s=>s==="Verified").length;
  track.setAttribute("role","img");track.setAttribute("aria-label",labels.join(", "));
  track.title=labels.join(", ");
  row.append(el("strong",area),track,el("small",Math.floor(100*n/states.length)+"% tasks verified ("+n+"/"+states.length+")"));
  const grid=el("div","","tasks");
  const rank=i=>recent.includes(i)?1:0;
  indices.sort((a,b)=>rank(b)-rank(a)||b-a);
  if(area==="Mazurka No. 2"){
   piece.hidden=false;
   const reports=rows.slice(start+1).filter(r=>r[1]==="Master"&&category(r[4])===area);
   const result=reports.findLast(r=>r[3]==="Verified");
   const update=reports.at(-1)||rows[indices[0]];
   const topic=update[4].split(" · ").slice(1).join(" · ").split(" #")[0];
   piece.replaceChildren(el("strong",area+" · "+topic),
    el("small",update[3]+" · "+stamp(update[0])+" · "+update[5]));
   if(result&&result!==update)piece.append(el("small","Last verified · "+result[5]));
   piece.append(el("small","Next · "+update[6]),
    el("small",n+"/"+indices.length+" helper tasks verified · View tasks ↓"));
   piece.onclick=()=>{
    group.open=true;
    row.focus({preventScroll:true});
    group.scrollIntoView({block:"start"});
   };
  }
  grid.append(...indices.map(taskCard));
  group.append(row,grid);
  return group;
 }));
 if(focused)[...container.querySelectorAll("[data-focus-key]")].find(b=>b.dataset.focusKey===focused)?.focus({preventScroll:true});
}
function activity(snapshot){
 const helpers=[...snapshot.values()].filter(i=>openTask(rows[i])&&rows[i][3]==="Working");
 const master=[...snapshot.values()].find(i=>rows[i][1]==="Master");
 return {helpers,summary:"Helpers · "+helpers.length+" working · Master · "+(rows[master]?.[3]||"No report")};
}
function parallel(){
 progress();
 const open=[...assignmentSnapshot(rows.length).values()].filter(i=>openTask(rows[i])).sort((a,b)=>b-a);
 $("openCount").textContent="Open assignments · "+open.length;
 $("parallel").replaceChildren(...open.map(i=>{
  const [date,role,alias,state,title,detail]=rows[i];
  const card=el("button","");
  card.append(el("strong",alias+" · "+state),el("span",title),el("small",role+" · "+stamp(date)));
  portrait(card.firstElementChild,alias);
  card.title=detail;card.onclick=()=>{inspectLive(i);$("detail").scrollIntoView({block:"center"})};
  return card;
 }));
}
function draw(animate=true){
 if(cursor<0)return;
 const current=rows[cursor], [date,id,alias,state,title,detail,next]=current;
 // Latest reports drive the live graph even while the detail cycles through a batch.
 // The graph includes the full reporting instant. Detail and navigation stay per report.
 let end=following?rows.length:cursor+1;
 while(end<rows.length&&rows[end][0]===date)end++;
 const latest=latestByAgent(rows.length);
 $("flowTitle").textContent=following?"Command flow":"Historical command flow";
 $("currentTeam").hidden=following;
 const roster=following?latest:latestByAgent(end);
 const snapshot=assignmentSnapshot(end);
 const {helpers,summary}=activity(snapshot);
 const working=helpers
   .sort((a,b)=>b-a).map(i=>rows[i][2]);
 const scope=following?(savedOnly?"Saved reports":"Latest reports"):"History · "+stamp(date);
 $("working").replaceChildren(el("strong",scope+" · "+summary),
   working.length?" — "+working.join(", "):"",
   $("filter").value?" · All open paths shown · History filtered to "+$("filter").selectedOptions[0].dataset.agent:"");
 const people=[...latest.keys()].filter(a=>a!=="Lead");
 $("network").style.setProperty("--rows",people.length+1);
 $("roster").textContent=people.length+" agent"+(people.length===1?"":"s")+" + Master";
 const master=snapshot.get("Lead")??-1;
 $("root").replaceChildren(node("Master","Lead",master<0?"Ready":rows[master][3],master));
 $("team").replaceChildren();$("links").replaceChildren();
 for(const agent of [...people,"Lead"]){
  const record=agent==="Lead",i=snapshot.get(agent)??-1,r=rows[i];
  const role=record?"Record":rows[roster.get(agent)]?.[1]??rows.find(row=>row[2]===agent)[1];
  const status=r?.[3]||"Waiting",worker=node(role,record?"Log":agent,status,i,roster.get(agent));
  $("team").append(worker);
  const reverse=!record&&r&&!route(r).startsWith("Master");
  const action=record&&status==="Working"?"Progress":actions[status]||"Waiting";
  const edge=el("button",(reverse?"← ":"")+action+(reverse?"":" →"),"edge"+(i===cursor?" on":""));
  if(r){
    const parts=r[4].split(" · ");
    const brief=parts.at(-1);
    edge.append(el("span",brief));
  }
  if(openTask(r)){
   worker.classList.add("busy");
   edge.classList.add("busy");
  }
  edge.dataset.agent=agent;
  edge.dataset.reverse=String(!!reverse);edge.disabled=i<0;
  if(r){edge.title=r[4];edge.setAttribute("aria-label",route(r)+" · "+action+" · "+r[4]);edge.onclick=()=>following?inspectLive(i):jump(i)}
  const holder=el("div","");holder.append(edge);$("links").append(holder);
 }
 paths(animate);
 const ids=entries(),idx=ids.indexOf(cursor);
 $("seek").max=ids.length-1;$("seek").value=idx;
 $("seek").setAttribute("aria-valuetext",stamp(date)+" "+title);
 $("count").textContent=(idx+1)+" / "+ids.length;
 $("back").disabled=idx<=0;$("next").disabled=idx===ids.length-1;
 $("live").setAttribute("aria-pressed",String(following));
 const recent=following&&cursor<rows.length-1;
 const pinned=following&&inspecting;
 const refocus=$("detail").contains(document.activeElement);
 $("when").textContent=(pinned?"Selected report · ":recent?"Recent update · ":following?(savedOnly?"Saved · ":"Latest · "):"History · ")+stamp(date);
 const top=el("div","","row");
 top.append(el("h2",title),el("span",state,"badge "+state));
 const cols=el("div","","cols");
 for(const [label,text] of [[state==="Verified"?"Validation":"Report",detail],["Next step",next]]){
  const block=el("div","");block.append(el("div",label,"label"),el("p",text));cols.append(block);
 }
 $("detail").replaceChildren(el("div",(pinned?"Selected report · ":recent?"Recent update · ":following?(savedOnly?"Saved report · ":"Latest report · "):"Historical report · ")+route(current)+" · "+alias+(current[7]?" · "+current[7]:""),"label"),top,cols);
 if(refocus){
  const heading=top.querySelector("h2");heading.tabIndex=-1;heading.focus({preventScroll:true});
 }
 markCurrent();
}
let arrival=null,inspecting=false;
function followBatch(first){
 inspecting=false;
 clearInterval(arrival);
 cursor=document.hidden||rows.length-first>10?rows.length-1:first;draw();
 if(cursor<rows.length-1)arrival=setInterval(()=>{
  if(!following||cursor>=rows.length-1){clearInterval(arrival);return}
  cursor++;draw();
 },2400);
}
function pause(){
 clearInterval(arrival);
 clearInterval(timer);timer=null;$("play").textContent="Replay";
 $("paths").querySelectorAll("circle").forEach(n=>n.remove());
}
// Selecting an assignment changes the detail, not the other workers' live state.
function inspectLive(i){
 pause();following=true;inspecting=true;
 if($("filter").value){$("filter").value="";historyList()}
 cursor=i;draw();
}
function jump(i){
 pause();following=false;
 if(!entries().includes(i)){$("filter").value="";historyList()}
 cursor=i;draw();
}
const batchSize=50;
let visible=batchSize;
$("older").onclick=()=>{visible+=batchSize;historyList();markCurrent()};
function markCurrent(){
 for(const item of $("history").children)item.classList.toggle("current",Number(item.dataset.index)===cursor);
}
function historyList(){
 const history=$("history"),open=new Set([...history.querySelectorAll("details[open]")].map(n=>n.dataset.key));
 history.replaceChildren();
 const ids=entries().reverse();
 $("older").hidden=ids.length<=visible;
 $("older").textContent="Show older events ("+Math.max(0,ids.length-visible)+" remaining)";
 for(const i of ids.slice(0,visible)){
  const r=rows[i],[date,id,alias,state,title,detail,next]=r;
  const item=el("details",""),s=el("summary","");
  item.dataset.key=JSON.stringify(r.slice(0,5));item.dataset.index=i;item.open=open.has(item.dataset.key);
  s.append(el("time",stamp(date)),el("strong",route(r)),el("span",title));
  const show=el("button","Show in graph");show.onclick=()=>{jump(i);$("live").focus()};
  item.append(s,el("p",[alias,r[7]].filter(Boolean).join(" · "),"muted"),el("p",state+" · "+detail),el("p","Next — "+next,"muted"),show);
  s.onclick=()=>{if(!item.open)jump(i)};
  history.append(item);
 }
}
$("play").onclick=()=>{
 if(timer){pause();return}
 pause();following=false;
 const ids=entries();
 if(cursor===ids.at(-1))cursor=ids[0];
 $("play").textContent="Pause";
 timer=setInterval(()=>{
  const list=entries(),i=list.indexOf(cursor);
  if(i<0||i===list.length-1){pause();paths();return}
  cursor=list[i+1];draw()
 },3200);
 draw();
};
$("back").onclick=()=>jump(entries()[Number($("seek").value)-1]);
$("next").onclick=()=>jump(entries()[Number($("seek").value)+1]);
$("seek").oninput=()=>jump(entries()[Number($("seek").value)]);
$("filter").onchange=()=>{pause();following=false;historyList();cursor=entries().at(-1);draw()};
$("live").onclick=()=>{pause();following=true;inspecting=false;$("filter").value="";historyList();cursor=rows.length-1;draw();refresh()};
let lastSize="";
new ResizeObserver(()=>{
 const dim=$("network").getBoundingClientRect(),size=dim.width+"x"+dim.height;
 if(lastSize&&lastSize!==size)paths();
 lastSize=size;
}).observe($("network"));
$("motion").onclick=()=>{motionEnabled=!motionEnabled;paths()};
reduced.addEventListener("change",()=>paths());
document.addEventListener("visibilitychange",()=>{
 if(document.hidden)pause();
 else{
  // A hidden tab can interrupt a batch even if the next poll returns identical rows.
  if(following&&!inspecting&&cursor<rows.length-1)followBatch(rows.length-1);
  else paths();
  refresh();
 }
});
function reportStatus(){
 const sync=$("sync");
 if(!rows.length){
  sync.textContent=savedOnly?"Couldn’t refresh. Check your sign-in and try again.":"No reports yet · Checking every 30 seconds";
  return;
 }
 const last=rows.at(-1)[0],minutes=Math.max(0,Math.floor((Date.now()-Date.parse(last))/60000));
 const age=minutes<1?"under a minute ago":minutes<60?minutes+" min ago":Math.floor(minutes/60)+" h "+minutes%60+" min ago";
 sync.replaceChildren();
 if(savedOnly||minutes>=5)sync.append(el("strong",savedOnly?"Refresh failed · Saved snapshot · ":"No new reports for 5+ min · "));
 sync.append(rows.length.toLocaleString("en-US")+" reports · Last report "+age+" ("+stamp(last)+") · Checking every 30 seconds");
 const {helpers,summary}=activity(assignmentSnapshot(rows.length));
 $("currentTeam").querySelector("a").textContent=(savedOnly?"Saved reports":"Latest reports")+
  " · "+helpers.length+" working"+(helpers.length?" · "+helpers.map(i=>rows[i][2]).join(", "):"")+" · View assignments";
 $("latestActivity").textContent=(savedOnly?"Saved reports":"Latest reports")+" · "+summary+
  (helpers.length?" · Working helpers · "+helpers.map(i=>rows[i][2]).join(", "):"");
}
async function refresh(){
 if($("refresh").disabled)return;
 $("refresh").disabled=true;
 try{
  const res=await fetch("/ai-omr/agent/feed",{cache:"no-store",signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error();
  const data=await res.json();
  // An unavailable feed or an older snapshot cannot establish current activity.
  if(!Array.isArray(data) || (rows.length && (!data.length || data.at(-1)[0]<rows.at(-1)[0] ||
     (data.length<rows.length && data.every((r,i)=>JSON.stringify(r)===JSON.stringify(rows[i]))))))throw Error();
  const recovered=savedOnly;
  savedOnly=false;
  if(data.length && JSON.stringify(rows)!==JSON.stringify(data)){
    const saved=JSON.stringify(rows[cursor]);
    const active=document.activeElement;
    const item=$("history").contains(active)?active.closest("details"):null;
    const focusRow=item?JSON.stringify(rows[Number(item.dataset.index)]):null;
    if(visible>batchSize)visible+=Math.max(0,data.length-rows.length);
    const first=rows.length&&data.length>rows.length&&rows.every((r,i)=>JSON.stringify(r)===JSON.stringify(data[i]))?rows.length:data.length-1;
    rows=data;parallel();(${collectionPanel})(rows,$,el);renderPlan();
    const filter=$("filter"),prev=filter.value;
    filter.replaceChildren(new Option("All agents",""),...[...latestByAgent(rows.length)].map(([agent,i])=>{
     const option=new Option(agent+" · "+rows[i][1],rows.find(r=>r[2]===agent)[1]);
     option.dataset.agent=agent;
     return option;
    }));
    if(rows.some(r=>r[1]===prev))filter.value=prev;
    cursor=following&&!inspecting?rows.length-1:rows.findIndex(r=>JSON.stringify(r)===saved);
    if(cursor<0&&following){inspecting=false;cursor=rows.length-1}
    if(cursor<0){pause();cursor=entries().at(-1)}
    const focusIndex=item?rows.findIndex(r=>JSON.stringify(r)===focusRow):-1;
    if(focusIndex>=0)visible=Math.max(visible,entries().reverse().indexOf(focusIndex)+1);
    $("board").hidden=false;historyList();if(following&&!inspecting)followBatch(first);else draw();
    if(item){
      const restored=$("history").querySelector('[data-index="'+focusIndex+'"]');
      (restored?.querySelector(active.matches("button")?"button":"summary")||$("live")).focus({preventScroll:true});
    }
  }else if(recovered&&following)draw();
  $("board").hidden=!rows.length;$("empty").hidden=!!rows.length;
 }catch{
  savedOnly=true;
  if(following&&rows.length){pause();if(!inspecting)cursor=rows.length-1;draw(false)}
 }
 finally{$("refresh").disabled=false;reportStatus()}
}
${planScript}
$("refresh").onclick=refresh;refresh();
setInterval(()=>{if(!document.hidden)refresh()},30000);
</script></html>`;
