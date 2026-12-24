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
  return Array.isArray(rows) && rows.length > 0 && rows.length <= 120 &&
    rows.every((r,i)=>Array.isArray(r) && r.length===7 && r.every(isText) &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(r[0]) && Number.isFinite(Date.parse(r[0])) &&
      (!i || rows[i-1][0]<=r[0]) && states.includes(r[3]) && /^[A-Za-z]{2,20}$/.test(r[1])) &&
    rows.some(r=>r[1]==="Master");
}
export async function agentPush(req,env) {
  if(!env.TRAIN_PUSH_TOKEN || req.headers.get("Authorization")!=="Bearer "+env.TRAIN_PUSH_TOKEN) return send("Denied",401);
  const body = await req.text();
  if(body.length>65000) return send("Too large",413);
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
#sync{margin:8px 0 26px} .tools{gap:9px}
.map{padding:24px;background:radial-gradient(#c5d7d450 1px,transparent 1px) 0 0/16px 16px,#e9efeb;border:1px solid var(--border);border-radius:18px}
.node{display:block;padding:17px 18px;text-align:left;width:100%;position:relative;box-shadow:0 2px 3px #1231}
.node[aria-pressed=true]{box-shadow:0 0 0 2px var(--teal)}
.node strong{font-size:16px}.node p{margin-top:8px;font-size:14px}
#root{max-width:410px;margin:auto}
#root button{background:#163846;color:white;border-color:#163846}
#root button[aria-pressed=true]{box-shadow:0 0 0 2px white,0 0 0 4px var(--teal)}
#root small{color:#bcd8d7}
.badge{display:inline-block;border-radius:20px;background:#e8eef4;color:#405f79;padding:3px 10px;font-size:12px;font-weight:600}
.Verified,.Working{background:#d7f2e9;color:#046856}.Review{background:#fff0cc;color:#855700}.Blocked{background:#ffe1da;color:#932f26}
#team{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:18px}
.branch{height:38px;position:relative;text-align:center;line-height:38px}
.branch:before{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:1px solid var(--line)}
.branch span{position:relative;background:#e9efeb;padding:0 10px;font-size:12px;color:var(--fade)}
#team .node:before{content:"";position:absolute;top:-20px;left:50%;height:18px;border-left:1px solid var(--line)}
#team{padding-top:19px;position:relative}
#team:before{content:"";position:absolute;top:0;left:calc((100% + 18px)/var(--n)/2 - 9px);right:calc((100% + 18px)/var(--n)/2 - 9px);border-top:1px solid var(--line)}
#detail{background:white;border:1px solid var(--border);border-radius:14px;padding:20px;margin-top:16px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:14px}
.label{color:var(--teal);font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:5px}
.log{margin:32px 0 12px}
details{border-top:1px solid var(--border)}
summary{display:grid;align-items:center;grid-template-columns:150px 190px 1fr auto;gap:12px;cursor:pointer;padding:15px 3px;list-style:none}
summary::-webkit-details-marker{display:none}summary:after{content:'+';color:var(--teal);font-size:20px}details[open] summary:after{content:'−'}
details p{padding:0 4px 14px;max-width:850px} #empty{padding:26px 0}
@media(max-width:820px){#team,.cols{grid-template-columns:1fr}#team:before{display:none}#team{padding-top:0}#team .node:first-child:before{display:none}.map{padding:16px}#root{max-width:none}summary{grid-template-columns:1fr auto auto;gap:5px}summary span{grid-row:2;grid-column:1/4}summary:after{grid-column:3;grid-row:1}main{padding-top:22px}.brand{font-size:19px}.cols{gap:12px}}
</style>
<header><nav><div class="brand"><svg width="30" height="32" viewBox="0 0 30 32" fill="none" stroke="#86ded2" stroke-width="3" stroke-linecap="round"><path d="M3 15v5M9 9v16M15 4v23M21 8v14M27 12v4"/></svg>Spiccato Studio</div><a href="/ai-omr/codex-status">OMR milestones ↗</a></nav></header>
<main>
<div class="row"><h1>Agent desk</h1><button id="refresh">↻ &nbsp;Refresh</button></div>
<p class="muted" id="sync" role="status">Loading reports…</p>
<p id="empty" hidden>No assignments reported yet.</p>
<div id="board" hidden>
<section class="map" aria-label="Command flow"><div id="root"></div><div class="branch"><span>↓ Assignments &nbsp; · &nbsp; Findings ↑</span></div><div id="team"></div></section>
<section id="detail" aria-live="polite"></section>
<div class="row log"><h2>Activity</h2><select id="filter" aria-label="Filter activity by agent"></select></div>
<section id="history"></section></div></main>
<script>
const $=id=>document.getElementById(id);
const el=(tag,text,cls="")=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
let rows=[], selected="Master", latest=new Map();
const fmt=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZone:"America/Los_Angeles"});
function stamp(s){return fmt.format(new Date(s))+" PT"}
const name=id=>"Spicaato "+id;
function node([date,id,alias,state,title]){
 const btn=el("button","","node");
 btn.setAttribute("aria-pressed",String(id===selected));
 const line=el("div","","row");
 line.append(el("strong",name(id)),el("span",state,"badge "+state));
 btn.append(line,el("p",title));
 btn.onclick=()=>{selected=id;draw();$(id==="Master"?"root":"team").querySelector('[aria-pressed=true]').focus({preventScroll:true})};
 return btn;
}
function draw(){
 const people=[...latest.keys()].filter(id=>id!=="Master");
 $("root").replaceChildren(node(latest.get("Master")));
 $("team").style.setProperty("--n",Math.min(3,people.length)||1);
 $("team").replaceChildren(...people.map(id=>node(latest.get(id))));
 const [date,id,alias,state,title,detail,next]=latest.get(selected);
 const top=el("div","","row");
 top.append(el("h2",name(id)+" · "+alias),el("time",stamp(date)));
 const cols=el("div","","cols");
 for(const [label,text] of [["Latest report",detail],["Next step",next]]){
   const block=el("div","");block.append(el("div",label,"label"),el("p",text));cols.append(block)
 }
 $("detail").replaceChildren(top,cols);
}
function historyList(){
 const history=$("history"),open=new Set([...history.querySelectorAll("details[open]")].map(n=>n.dataset.key));
 history.replaceChildren();
 for(const [date,id,alias,state,title,detail,next] of [...rows].reverse()){
  if($("filter").value && $("filter").value!==id)continue;
  const item=el("details",""),s=el("summary","");
  item.dataset.key=date+id;item.open=open.has(item.dataset.key);
  const route=id==="Master"?"Master":state==="Assigned"?"Master → "+id:id+" → Master";
  s.append(el("time",stamp(date)),el("strong",route),el("span",title));
  item.append(s,el("p",state+" · "+detail),el("p","Next — "+next,"muted"));
  history.append(item);
 }
}
async function refresh(){
 if($("refresh").disabled)return;
 $("refresh").disabled=true;
 try{
  const res=await fetch("/ai-omr/agent/feed",{cache:"no-store",signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error();
  const data=await res.json();
  if(data.length && JSON.stringify(rows)!==JSON.stringify(data)){
    rows=data;latest=new Map(rows.map(row=>[row[1],row]));
    if(!latest.has(selected))selected="Master";
    const filter=$("filter"),prev=filter.value;
    filter.replaceChildren(new Option("All agents",""),...[...latest.keys()].map(id=>new Option(name(id),id)));
    if(latest.has(prev))filter.value=prev;
    draw();historyList();
  }
  $("board").hidden=!rows.length;$("empty").hidden=!!rows.length;
  $("sync").textContent=(rows.length?"Last report "+stamp(rows.at(-1)[0])+" · ":"")+"Checks for updates every 30 seconds";
 }catch{$("sync").textContent="Couldn’t refresh. "+(rows.length?"Showing saved reports.":"Check your sign-in and try again.")}
 finally{$("refresh").disabled=false}
}
$("filter").onchange=historyList;$("refresh").onclick=refresh;refresh();
setInterval(()=>{if(!document.hidden)refresh()},30000);
</script></html>`;
