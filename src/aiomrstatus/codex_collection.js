// Reviewed reference collection baseline. Latest Master reports can supersede
// a piece without starting a new plan. Only explicit sign-off counts.
export const collectionPanel = String.raw`function(rows, $, el) {
 const catalog=[
  ["Piano",931,"Beethoven · Für Elise",3,106,0,2,true,"Visual review passed. Recheck playback with the current reader."],
  ["Piano",1778,"Debussy · Clair de lune",4,72,0,45,true,"Visual review found few corrections. Check the reported stems, slur and beam group."],
  ["Violin",180,"Bach · Partita No. 1, BWV 1002",10,424,0,70,false,"Written pitches and timing matched all 4,010 heads. All eight ties sustained correctly. Check remaining slur endpoints in the Sarabande."],
  ["Violin",540,"Eccles · Sonata in G minor",3,153,0,0,true,"Visual review passed. Confirm playback and expressive marks independently."],
  ["Quartet",385,"Haydn · Emperor Quartet",14,530,0,199,true,"Visual review complete. Verify clef changes, repeat signs and endings across all four parts."],
  ["Quartet",792,"Beethoven · Op. 18 No. 4, Menuetto",5,101,0,58,true,"Visual review complete. Check grace-note durations and accidentals across parts."],
  ["Piano & violin",571,"Mozart · Sonata K. 379",16,324,0,127,false,"Confirm uninterrupted reading on iPad and alignment of both instruments."],
  ["Piano & violin",922,"Beethoven · Kreutzer Sonata, I",37,602,0,115,false,"Complete visual review and check playback synchronization across page turns."]
 ];
 const pieces=catalog.map(([group,id,name,pages,total,red,yellow,reviewed,note])=>{
  const reports=rows.filter(r=>r[1]==="Master" && r[4].endsWith(" #collection-"+id));
  const event=reports.at(-1);
  const counts=rows.findLast(r=>r[1]==="Master" && r[4].endsWith(" #counts-"+id));
  if(counts){
   const values=counts[5].match(/^([0-9]+) measures · ([0-9]+) red · ([0-9]+) yellow$/);
   if(values){
    const [n,r,y]=values.slice(1).map(Number);
    if(n>0&&n<100000&&r+y<=n){total=n;red=r;yellow=y}
   }
  }
  const done=event?.[3]==="Verified";
  if(event){
   note=event[5]+(done?"":" "+event[6]);
   reviewed=reviewed||reports.some(r=>r[3]==="Verified"||r[4].startsWith("Reviewed · "));
  }
  return {group,id,name,pages,total,red,yellow,clear:total-red-yellow,reviewed,note,done};
 });
 const sum=k=>pieces.reduce((a,p)=>a+Number(p[k]||0),0);
 const ratio=(a,b)=>(100*a/b).toFixed(1).replace(/\.0$/,"")+"%";
 const done=sum("done"),reviewed=sum("reviewed"),count=pieces.length;
 const focus=rows.findLast(r=>r[1]==="Master"&&/ #focus-[0-9]+$/.test(r[4]));
 const active=pieces.find(p=>focus?focus[4].endsWith("#focus-"+p.id):p.id===180);
 $("goalResult").textContent=done+" / "+count+" fully verified";
 $("goalSummary").textContent=reviewed+" / "+count+" visually reviewed · "+ratio(reviewed,count)+" review coverage";
 $("goalBars").replaceChildren(...pieces.map(p=>{
   const tile=el("i","","goalTile "+(p.done?"done":p.reviewed?"checked":""));
   tile.title=p.name+" · "+(p.done?"Fully verified":p.reviewed?"Visually reviewed":"Review open");
   return tile;
 }));
 $("goalNote").textContent=done===count?"All eight pieces verified.":active&&!active.done?"Focus · "+active.name+" — "+active.note:"Verification in progress";
 $("goalStats").textContent=sum("pages")+" pages · "+sum("total").toLocaleString("en-US")+" measures · "+(100*sum("clear")/sum("total")).toFixed(2)+"% clear · "+sum("red")+" red · "+sum("yellow")+" yellow";
 const holder=$("goalGroups");
 const prior=new Set([...holder.querySelectorAll("details[open]")].map(n=>n.dataset.group));
 const selected=document.activeElement?.parentElement?.dataset.group;
 holder.replaceChildren(...[...new Set(pieces.map(p=>p.group))].map(group=>{
   const list=pieces.filter(p=>p.group===group);
   const block=el("details",""),head=el("summary","");
   block.dataset.group=group;block.open=prior.has(group);
   head.append(el("strong",group),el("small",list.filter(p=>p.reviewed).length+"/2 reviewed · "+list.filter(p=>p.done).length+"/2 verified"));
   block.append(head);
   for(const p of list){
     const line=el("article",""),status=p.done?"Fully verified":p.reviewed?"Visually reviewed":"Review open";
     const title=el("div","","row");
     title.append(el("strong",p.name),el("small",status,"goalStatus"));
     line.append(title,el("small",p.pages+" pages · "+p.clear+"/"+p.total+" clear ("+ratio(p.clear,p.total)+") · "+p.red+" red · "+p.yellow+" yellow"),el("div",p.note));
     block.append(line);
   }
   return block;
 }));
 if(selected) [...holder.children].find(n=>n.dataset.group===selected)?.firstChild.focus({preventScroll:true});
}`;
