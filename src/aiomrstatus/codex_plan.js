// The plan survives changes of assignment batch. Only reviewed Master events
// ending in #roadmap-<key> change a step. A verified experiment is separate.
// This workstream also persists across changes of plan and agent assignments.
export function notagenProgress(id, expanded=false) {
 return `
<details class="notagen" id="${id}"${expanded?" open":""}>
<summary>NotaGen-X <span>Offline training data</span></summary>
<p>Generation runs offline. Only the compact reader runs on Apple devices. Accuracy gains require tests on independent real scores.</p>
<div class="notagenReports"></div>
</details>`;
}
export const plan = `
<div id="deskTabs" role="tablist" aria-label="Agent desk views">
<button id="overviewTab" role="tab" aria-selected="true" aria-controls="overview">Overview</button>
<button id="planTab" role="tab" aria-selected="false" aria-controls="plan" tabindex="-1">Improvement plan</button>
</div>
<section id="plan" role="tabpanel" aria-labelledby="planTab" tabindex="0" hidden>
<div class="mission">
<div class="label">Reference collection · Long-term goal</div>
<h2>Read all eight works accurately and play every part in sync.</h2>
<p>Start with piano and violin. Aim for 100% correct notation and playback across the collection, with fewer manual corrections and fast reading on iPhone and iPad.</p>
<strong id="planVerified"></strong>
<p id="planStats">Waiting for the collection report…</p>
<small>Clear measures have no review flags. Confirm accuracy by comparing the score and listening to playback. Track actual edits and correction time separately.</small>
</div>
${notagenProgress("notagenPlan",true)}
<h2>How we get there</h2>
<p class="muted">Expand a step for its acceptance criteria and latest evidence. These milestones span multiple agent assignments.</p>
<ol id="planSteps"></ol>
</section>`;
export const planCss = `
#deskTabs{display:flex;gap:4px;margin:0 0 20px;border-bottom:1px solid var(--border)}
#deskTabs button{background:none;border:0;border-bottom:3px solid transparent;border-radius:0;color:var(--fade);padding:10px 12px}
#deskTabs [aria-selected=true]{color:var(--teal);border-color:var(--teal);font-weight:650}
#plan .mission{border-radius:16px;padding:clamp(17px,3vw,32px);background:#102d3a;color:white;margin-bottom:24px}
#plan .mission h2{font:normal clamp(24px,3vw,34px)/1.2 Georgia,serif;max-width:32ch}
#plan .mission p{max-width:76ch;margin:12px 0;color:#e5f5f1}
#plan .mission .label,#plan .mission strong{color:#8de0cf}
#plan .mission small{color:#c1d3db;display:block;max-width:84ch}
#planSteps{padding:0;list-style:none;display:grid;gap:10px}
#planSteps details{border:1px solid var(--border);background:white;border-radius:14px;padding:0 18px}
#planSteps summary{cursor:pointer;padding:16px 0;font-weight:650}
#planSteps .badge{margin:0 8px}
#planSteps p{margin:0 0 14px;max-width:84ch}
#planSteps small{display:block;margin-bottom:14px}
#planSteps details[open]{border-color:var(--line)}
#planSteps summary:focus-visible{outline:2px solid var(--teal)}
.notagen{background:white;border:1px solid var(--border);border-radius:14px;margin:18px 0 24px;padding:0 clamp(12px,2vw,20px);overflow-wrap:anywhere}
.notagen summary{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;padding:16px 0;font-size:18px;cursor:pointer;font-weight:650}
.notagen summary span{font-size:14px;grid-row:1;grid-column:2;color:var(--teal)}
.notagen summary:after{grid-row:1;grid-column:3}
.notagen summary:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
.notagen>p,.notagenReports small{color:var(--fade);font-size:13px}
.notagenReports{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:16px 24px;margin:18px 0}
.notagenReports article{border-top:1px solid var(--border);padding-top:12px;min-width:0}
.notagenReports h3{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;font-size:15px;margin:0 0 8px}
.notagenReports p{font-size:14px;line-height:1.5;margin:0 0 6px;padding:0}
.notagenReports small{display:block;margin-top:8px;font-variant-numeric:tabular-nums}
`;
export const planScript = String.raw`
const notagenSteps=[
 ["generation","Generation"],["validation","Validation"],["training","Training"],
 ["testing","Independent testing"],["accuracy","Accuracy gains"],["gpu","GPU spending"]
];
function renderNotagen(){
 const reports=notagenSteps.map(([id,title])=>{
  const event=rows.findLast(r=>r[1]==="Master"&&r[4].endsWith(" #notagen-"+id));
  const article=el("article",""), heading=el("h3",title);
  article.dataset.stage=id;
  article.append(heading);
  if(event){
   heading.append(el("span",event[3],"badge "+event[3]));
   article.append(el("p",event[5]),el("p",event[6],"muted"),el("small","Reported "+stamp(event[0])));
  }else article.append(el("p","Awaiting a reviewed report.","muted"));
  return article;
 });
 for(const box of document.querySelectorAll(".notagenReports")){
  box.replaceChildren(...reports.map(article=>article.cloneNode(true)));
 }
}
const milestones=[
 ["baseline","Measure each piece","Baseline ready","Replay all eight pieces. Record red and yellow flags, verified notation errors, playback mismatches and editing time separately.","The collection replay covers 92 pages. Correction time still needs a consistent baseline."],
 ["data","Expand labeled examples","In progress","Gather printed ties, real repeated notes, slurs, chords and overlapping voices. Render matched examples with and without a tie. Check the labels and reserve unseen works and composers before training.","Use matched synthetic examples that differ by a single mark. Validate against real scans before counting any gains."],
 ["train","Train small recognition models","In progress","Combine image evidence with rhythm, voice and chord context. Keep a candidate only if it reduces genuine errors without losing correct attacks.","Start with piano ties. Compare image and timing evidence on the same examples."],
 ["verify","Check independent scores and saved edits","Next","Test unseen editions, then replay the collection and saved corrections. Compare pitches, attacks, durations, cross-part alignment, reopening and undo.","Reject changes that erase edits, hide real errors or break timing."],
 ["device","Validate the on-device reader","Planned","Measure fresh reads, peak memory, time per page and correction minutes on iPhone and iPad. Target under five minutes for a comparable 20-minute correction session.","Keep private scores local and the local RTX 4090 free. Track any cloud compute separately."],
 ["confirm","Verify all eight pieces","Planned","Compare printed notation and synchronized playback for each work. Resolve every confirmed discrepancy before sign-off.","Use new musician feedback to select the next training examples."]
];
function renderPlan(){
 renderNotagen();
 $("planVerified").textContent=$("goalResult").textContent;
 $("planStats").textContent=$("goalStats").textContent||"Waiting for the collection report…";
 milestones.forEach(([key,title,status,criteria,evidence],i)=>{
  const event=rows.findLast(r=>r[1]==="Master"&&r[4].endsWith(" #roadmap-"+key));
  let card=$("step-"+key);
  if(!card){
   const li=el("li","");card=el("details","");card.id="step-"+key;
   card.open=status==="In progress";
   const summary=el("summary","");summary.append(el("span","","badge"),(i+1)+". "+title);
   card.append(summary,el("p",criteria),el("p",""),el("small",""));
   li.append(card);$("planSteps").append(li);
  }
  const chip=card.querySelector(".badge");
  chip.textContent=event?.[3]||status;
  chip.className="badge "+(event?.[3]||(status==="In progress"?"Working":""));
  card.children[2].textContent=event?event[5]+" "+event[6]:evidence;
  card.lastChild.textContent=event?"Reported "+stamp(event[0]):"";
 });
}
function switchDesk(focus=false){
 const planning=location.hash==="#plan";
 for(const id of ["overview","plan"]){
  const on=planning===(id==="plan"),button=$(id+"Tab");
  $(id).hidden=!on;button.tabIndex=on?0:-1;button.setAttribute("aria-selected",String(on));
  if(on&&focus)button.focus();
 }
 if(!planning&&rows.length)requestAnimationFrame(()=>paths());
}
for(const id of ["overview","plan"]){
 const button=$(id+"Tab");
 button.onclick=()=>{history.pushState(null,"","#"+id);switchDesk(true)};
 button.onkeydown=e=>{
  if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
  e.preventDefault();
  const target=e.key==="Home"?"overview":e.key==="End"?"plan":id==="plan"?"overview":"plan";
  $(target+"Tab").click();
 };
}
window.addEventListener("hashchange",()=>switchDesk());
renderPlan();switchDesk();
`;
