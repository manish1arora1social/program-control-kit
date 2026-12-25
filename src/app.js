'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
/* ---------- Fictional data ---------- */
const NOW=11,TARGET=16,TEAMS=['Product','Engineering','Legal','Operations','Marketing','Support'];
// id, team, name, planned weeks, needs, known slip in weeks
const TASKS=[
['P1','Product','Lock scope and countries',2,[],0],
['P2','Product','Pilot in 200 homes',3,['E2'],0],
['E1','Engineering','Build the core product',5,['P1'],0],
['E2','Engineering','Build three country versions',3,['E1'],0],
['E3','Engineering','Test security and traffic',2,['E1'],0],
['E4','Engineering','Fix pilot faults, release build',2,['P2','E3'],0],
['L1','Legal','Review terms and privacy',4,['P1'],0],
['L2','Legal','Get safety certificates',5,['L1'],2],
['O1','Operations','Sign supplier contracts',4,['P1'],0],
['O2','Operations','Make the first stock',5,['O1'],0],
['O3','Operations','Ship stock to warehouses',2,['O2','L2'],0],
['M1','Marketing','Set message and price',3,['P1'],0],
['M2','Marketing','Make campaign assets',5,['M1'],0],
['M3','Marketing','Book media, brief retailers',3,['M2','L1'],0],
['S1','Support','Plan and hire support team',5,['P1'],0],
['S2','Support','Train agents, three languages',4,['S1','E2'],0],
['S3','Support','Write help articles',3,['E1'],0],
['GO','Product','Launch week, all countries',1,['E4','O3','M3','S2','S3'],0]
].map(a=>({id:a[0],team:a[1],name:a[2],dur:a[3],needs:a[4],slip:a[5]}));
const TYPES={R:'Risk',I:'Issue',A:'Assumption',D:'Dependency'};
// id, title, team, likelihood, impact, action, due week, launch delay (weeks), cost (GBP thousand)
const ITEMS=[
['R1','German safety certificate arrives after week 13','Legal',4,5,'Book a second test lab. Prepare a UK and India first launch.',12,1,40],
['R2','Pilot homes find a serious fault late','Engineering',3,5,'Review faults daily. Hold two engineers for fixes only.',13,2,60],
['R3','Stock for India is held at customs','Operations',3,4,'Send papers two weeks early. Use a local customs agent.',12,0,30],
['R4','German-speaking agents are not ready in time','Support',3,3,'Start German training first. Line up four temporary agents.',14,0,18],
['R5','Media prices rise before booking closes','Marketing',3,2,'Book the largest slots this week.',12,0,20],
['R6','Website slows down on launch day','Engineering',2,4,'Repeat the traffic test on the release build.',15,0,10],
['R7','Customer data is kept longer than the policy allows','Legal',1,5,'Test automatic deletion before launch.',14,0,0],
['I1','Test lab wants one German test repeated','Legal',5,3,'Send new samples and agree a fixed retest date.',12,0,12],
['I2','Setup app fails on some older phones','Engineering',5,3,'Fix the pairing step. Tell buyers which phones work.',13,0,25],
['I3','Packaging for India has a wrong label','Operations',5,2,'Reprint the label and check a sample from each batch.',10,0,15],
['I4','Six help articles need a rewrite','Support',5,2,'Rewrite using pilot questions, then review with Legal.',13,0,3],
['A1','Pilot homes behave like real customers','Product',2,3,'Compare pilot homes with the target customer profile.',12,0,0],
['A2','Retailers accept the launch price','Marketing',2,4,'Get written agreement from the ten largest retailers.',13,0,0],
['A3','Exchange rates stay within 5% of plan','Product',2,2,'Check rates every two weeks.',14,0,20],
['D1','Warehouses need the certificate before stock ships','Operations',4,4,'Pack stock now so it can leave the day approval lands.',13,1,20],
['D2','Retailers need final product photos','Marketing',2,3,'Send photos in two batches, largest retailers first.',12,0,0],
['D3','Payment partner must switch on accounts in India','Engineering',3,4,'Hold a weekly call. Ask for a named contact.',13,0,8]
].map(a=>({id:a[0],type:a[0][0],title:a[1],team:a[2],l:a[3],i:a[4],act:a[5],due:a[6],delay:a[7],cost:a[8],breach:false}));
// team -> [test, pass mark, must-have, today, met today, expected week 15, met week 15]
const GATE={
Product:[['Homes finishing setup without help','85% or more',1,'81%',0,'88%',1],['Pilot rating','4.0 or more out of 5',0,'4.2',1,'4.3',1],['Open scope changes','None',1,'0',1,'0',1],['Launch price approved','3 of 3 countries',1,'3 of 3',1,'3 of 3',1]],
Engineering:[['Open critical faults','None',1,'2',0,'0',1],['Traffic the website can handle','3 times forecast or more',1,'3.4 times',1,'3.4 times',1],['High security findings','None',1,'0',1,'0',1],['App sessions without a crash','99.5% or more',0,'99.2%',0,'99.4%',0]],
Legal:[['Safety certificates','3 of 3 countries',1,'2 of 3',0,'3 of 3',1],['Terms and privacy notices approved','3 of 3 countries',1,'3 of 3',1,'3 of 3',1],['Advert claims checked','20 of 20',0,'14 of 20',0,'20 of 20',1],['Data deletion test','Passed',0,'Passed',1,'Passed',1]],
Operations:[['Warehouses holding four weeks of stock','3 of 3',1,'0 of 3',0,'3 of 3',1],['Sample orders delivered on time','95% or more',1,'96%',1,'97%',1],['Packaging labels correct','3 of 3 countries',1,'2 of 3',0,'3 of 3',1],['Returns process tested','3 of 3 countries',0,'2 of 3',0,'3 of 3',1]],
Marketing:[['Launch media booked','3 of 3 countries',1,'1 of 3',0,'3 of 3',1],['Campaign assets approved','100%',1,'100%',1,'100%',1],['Retailers briefed','90% or more',0,'62%',0,'92%',1],['Backup plan if the date moves','Ready',0,'Ready',1,'Ready',1]],
Support:[['Agents trained','95% or more',1,'28%',0,'96%',1],['Wait time in the rehearsal','Under 2 minutes',1,'Not run yet',0,'1 min 40 sec',1],['Help articles live','30 of 30',0,'24 of 30',0,'30 of 30',1],['Launch week contacts on call','3 of 3 countries',1,'3 of 3',1,'3 of 3',1]]};
const BUDGET={plan:1.80,forecast:1.84};
/* ---------- Logic ---------- */
const day0=Date.UTC(2026,5,5),M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fri=w=>{const d=new Date(day0+(w-1)*6048e5);return d.getUTCDate()+' '+M[d.getUTCMonth()]};
function plan(slips){ // critical path method: forward pass, then backward pass
 const t={};TASKS.forEach(x=>t[x.id]={...x,d:x.dur+(slips[x.id]||0)});
 const left=new Set(Object.keys(t)),order=[];
 while(left.size)for(const id of [...left])if(t[id].needs.every(n=>!left.has(n))){const x=t[id];x.s=1+Math.max(0,...x.needs.map(n=>t[n].f));x.f=x.s+x.d-1;left.delete(id);order.push(id)}
 const end=t.GO.f;
 [...order].reverse().forEach(id=>{const after=order.filter(o=>t[o].needs.includes(id));t[id].lf=after.length?Math.min(...after.map(o=>t[o].lf-t[o].d)):end;t[id].slack=t[id].lf-t[id].f});
 const paths=[];(function walk(id,tail){const p=[id,...tail],prev=t[id].needs.filter(n=>t[n].slack===0&&t[n].f===t[id].s-1);prev.length?prev.forEach(n=>walk(n,p)):paths.push(p)})('GO',[]);
 return{t,end,paths};
}
const known=Object.fromEntries(TASKS.map(x=>[x.id,x.slip]));
const BASE=plan({}),CUR=plan(known);
const part=(x,w)=>Math.max(0,Math.min(1,(w-x.s+1)/x.d));
const progress=(P,list)=>{let a=0,b=0;list.forEach(x=>{a+=x.dur*part(P.t[x.id],NOW);b+=x.dur});return a/b};
const score=x=>x.l*x.i,band=s=>s>=15?'r':s>=8?'a':'g',late=x=>Math.max(0,NOW-x.due);
const LV=['Team lead','Program lead','Steering group','Executive sponsor'];
function level(x){ // the highest rule that applies wins
 const s=score(x),o=late(x),r=[[],[],[],[]];
 if(x.breach)r[3].push('confirmed legal or safety breach');
 if(s>=20)r[3].push('score of '+s);else if(s>=15)r[2].push('score of '+s);else if(s>=8)r[1].push('score of '+s);else r[0].push('score of '+s);
 if(x.delay>=3)r[3].push('launch could move '+x.delay+' weeks');else if(x.delay>=1)r[2].push('launch could move '+x.delay+(x.delay>1?' weeks':' week'));
 if(x.cost>250)r[3].push('cost of £'+x.cost+'k');else if(x.cost>50)r[2].push('cost of £'+x.cost+'k');
 if(o>=2)r[2].push('action '+o+' weeks late');else if(o===1)r[1].push('action 1 week late');
 const n=[3,2,1,0].find(k=>r[k].length);return{n,why:r[n]};
}
const redItems=ITEMS.filter(x=>score(x)>=15);
function teamStat(P,tm){
 const l=TASKS.filter(x=>x.team===tm&&x.id!=='GO'),open=l.filter(x=>P.t[x.id].f>NOW),reds=redItems.filter(x=>x.team===tm).length;
 const slipped=open.some(x=>P.t[x.id].d>x.dur),slack=open.length?Math.min(...open.map(x=>P.t[x.id].slack)):null;
 const breaks=P.end>TARGET&&open.some(x=>P.t[x.id].d>x.dur&&P.t[x.id].slack===0);
 const next=open.sort((a,b)=>P.t[a.id].f-P.t[b.id].f)[0];
 return{pr:progress(P,l),next:next&&P.t[next.id],slack,reds,c:breaks?'r':slipped||reds?'a':'g'};
}
const overall=P=>P.end>TARGET?'r':redItems.length||P.paths.length>1?'a':'g';
const NAME={g:'Green',a:'Amber',r:'Red'},pill=(c,t)=>`<span class="pill ${c}">${t||NAME[c]}</span>`;
const pct=x=>Math.round(x*100)+'%',wk=n=>n+(n===1?' week':' weeks');
/* ---------- 1 Overview ---------- */
let wi={id:'E4',w:0};
function overview(){
 const s={...known};s[wi.id]+=wi.w;const P=plan(s),c=overall(P),d=P.end-TARGET;
 const ids=TASKS.map(x=>x);
 $('#oK').innerHTML=[['Overall status',pill(c),c==='r'?'Launch date is missed':c==='a'?'Date holds, no spare time':'On plan'],
 ['Forecast launch','Week '+P.end,'Ends '+fri(P.end)+(d?', '+wk(d)+' late':', on plan')],
 ['Work complete',pct(progress(P,ids)),'Plan for today was '+pct(progress(BASE,ids))],
 ['Budget forecast','£'+BUDGET.forecast.toFixed(2)+'m','Plan was £'+BUDGET.plan.toFixed(2)+'m']].map(k=>`<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b><small>${k[2]}</small></div>`).join('');
 const w=P.t[wi.id];
 $('#oSay').innerHTML=wi.w?(d?`<b>If “${w.name}” takes ${wk(wi.w)} longer, launch moves to week ${P.end}.</b> That is ${wk(d)} late.`:`<b>If “${w.name}” takes ${wk(wi.w)} longer, launch stays in week ${P.end}.</b> ${w.slack?`That task still has ${wk(w.slack)} of spare time.`:'But that task has no spare time left.'}`)
  :`<b>Launch is still on for week ${P.end}, but the critical path has no spare time.</b> The safety certificates are running two weeks late. That used up all the spare time in the shipping plan, so there are now ${P.paths.length} critical paths.`;
 $('#oP').innerHTML=P.paths.map((p,i)=>`<li><b>Path ${i+1}</b><span>${p.map(id=>P.t[id].name).join(' <i aria-label="then">→</i> ')}</span></li>`).join('');
 const N=Math.max(16,P.end),pos=(a,b)=>`left:${(a-1)/N*100}%;width:${(b-a+1)/N*100}%`;
 let h=`<div class="gr gh"><div></div><div class="gx" style="--n:${N}">${Array.from({length:N},(_,i)=>`<span class="${i+1===NOW?'now':''}">${i+1}</span>`).join('')}</div></div>`;
 TEAMS.forEach(tm=>{h+=`<h4>${tm}</h4>`;P.t&&TASKS.filter(x=>x.team===tm).forEach(x=>{const t=P.t[x.id],b=BASE.t[x.id],done=t.f<=NOW;
  h+=`<div class="gr"><div class="gl">${t.name}${done?' <em>Done</em>':''}</div><div class="gt" role="img" aria-label="${t.name}: week ${t.s} to ${t.f}, ${t.slack?wk(t.slack)+' of spare time':'critical'}${t.f>b.f?', planned finish was week '+b.f:''}" title="Week ${t.s} to ${t.f}. ${t.slack?'Spare time: '+wk(t.slack):'Critical: no spare time'}." style="--n:${N}">${t.slack?`<u style="${pos(t.f+1,t.lf)}"></u>`:''}<i class="${t.slack?'':'c'}${done?' d':''}" style="${pos(t.s,t.f)}"></i>${t.f>b.f?`<s style="left:${b.f/N*100}%"></s>`:''}<q style="left:${NOW/N*100}%"></q></div></div>`})});
 $('#oG').innerHTML=h;
 $('#oT').innerHTML='<thead><tr><th>Team</th><th class="l">Status</th><th>Complete</th><th class="l">Next finish</th><th>Spare time</th><th>Red items</th></tr></thead><tbody>'+TEAMS.map(tm=>{const x=teamStat(P,tm);return`<tr><td>${tm}</td><td class="l" data-l="Status">${pill(x.c)}</td><td data-l="Complete">${pct(x.pr)}</td><td class="l" data-l="Next finish">${x.next?x.next.name+', '+fri(x.next.f):'All done'}</td><td data-l="Spare time">${x.slack===null?'None needed':wk(x.slack)}</td><td data-l="Red items">${x.reds}</td></tr>`}).join('')+'</tbody>';
 $('#wO').textContent=wi.w?'+'+wk(wi.w):'No extra delay';
}
/* ---------- 2 Log ---------- */
let fT='',fC=null;
function log(){
 const n=t=>ITEMS.filter(x=>!t||x.type===t).length;
 $('#rF').innerHTML=[['','All'],...Object.entries(TYPES).map(([k,v])=>[k,k==='D'?'Dependencies':v+'s'])].map(([k,v])=>`<button type="button" data-t="${k}" aria-pressed="${fT===k}">${v} ${n(k)}</button>`).join('');
 const set=ITEMS.filter(x=>!fT||x.type===fT);
 let h='';for(let l=5;l>=1;l--){h+=`<span class="ax">${l}</span>`;for(let i=1;i<=5;i++){const here=set.filter(x=>x.l===l&&x.i===i),on=fC&&fC[0]===l&&fC[1]===i;h+=`<button type="button" class="hc ${band(l*i)}" data-c="${l},${i}" aria-pressed="${!!on}" ${here.length?'':'disabled'} aria-label="Likelihood ${l}, impact ${i}, score ${l*i}: ${here.length} item${here.length===1?'':'s'}">${here.map(x=>`<b>${x.id}</b>`).join('')}</button>`}}
 h+='<span></span>'+[1,2,3,4,5].map(i=>`<span class="ax">${i}</span>`).join('');
 $('#rH').innerHTML=h;
 const list=set.filter(x=>!fC||x.l===fC[0]&&x.i===fC[1]).sort((a,b)=>score(b)-score(a)||a.due-b.due);
 $('#rN').innerHTML=`Showing ${list.length} of ${ITEMS.length} items, highest score first.`+(fC?' <button class="lk" type="button" id="rX">Show all scores</button>':'');
 $('#rT').innerHTML='<thead><tr><th>ID</th><th class="l">Item</th><th class="l">Owner</th><th>Likelihood</th><th>Impact</th><th>Score</th><th class="l">Mitigation</th><th class="l">Due</th><th class="l">Level</th></tr></thead><tbody>'+list.map(x=>`<tr><td>${x.id}</td><td class="l w tt"><b>${x.title}</b><small>${TYPES[x.type]}</small></td><td class="l" data-l="Owner">${x.team} lead</td><td data-l="Likelihood">${x.l}</td><td data-l="Impact">${x.i}</td><td data-l="Score">${pill(band(score(x)),score(x))}</td><td class="l w" data-l="Mitigation">${x.act}</td><td class="l" data-l="Due">${fri(x.due)}${late(x)?' <span class="late">Late</span>':''}</td><td class="l" data-l="Level">${LV[level(x).n]}</td></tr>`).join('')+'</tbody>';
 $('#rO').innerHTML='<thead><tr><th>Owner</th><th>Open</th><th>Red</th><th>Late</th><th>Next due</th></tr></thead><tbody>'+TEAMS.map(t=>{const l=ITEMS.filter(x=>x.team===t),nd=l.filter(x=>!late(x)).sort((a,b)=>a.due-b.due)[0];return`<tr><td>${t} lead</td><td>${l.length}</td><td>${l.filter(x=>score(x)>=15).length}</td><td>${l.filter(late).length}</td><td>${nd?fri(nd.due):'None'}</td></tr>`}).join('')+'</tbody>';
 const reds=redItems.length,ld=ITEMS.filter(late).length,up=ITEMS.filter(x=>level(x).n>=2).length;
 $('#rK').innerHTML=[['Open items',ITEMS.length,n('R')+' risks, '+n('I')+' issues'],['Red items',reds,'Score of 15 or more'],['Raised to steering or above',up,'By the escalation rules'],['Late actions',ld,'Past the due date']].map(k=>`<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b><small>${k[2]}</small></div>`).join('');
}
/* ---------- 3 Escalation ---------- */
const chk={l:3,i:4,delay:0,cost:20,o:0,breach:false};
const SL=[['l','Likelihood',1,5,1,v=>v+' of 5'],['i','Impact',1,5,1,v=>v+' of 5'],['delay','Launch could move by',0,6,1,wk],['cost','Extra cost',0,400,10,v=>'£'+v+'k'],['o','Action is late by',0,4,1,wk]];
function esc(){
 const r=level({...chk,due:NOW-chk.o});
 SL.forEach(s=>$('#x-'+s[0]).textContent=s[5](chk[s[0]]));
 $('#eR').innerHTML=`<span>This goes to</span><b>${LV[r.n]}</b><p>Reason: ${r.why.join(', ')}.</p>`;
 $$('.lv').forEach((e,i)=>e.classList.toggle('on',i===r.n));
}
function escInit(){
 const L=[['Fixes it inside the team','Within 5 working days',['Score is below 8','No other trigger applies']],['Brings teams together and removes blocks','Within 3 working days',['Score is 8 to 14','Action is 1 week late']],['Decides on scope, money or date','Within 2 working days',['Score is 15 to 19','Launch could move 1 or 2 weeks','Extra cost is over £50k','Action is 2 weeks late or more']],['Makes the final call for the company','Same working day',['Score is 20 or more','Launch could move 3 weeks or more','Extra cost is over £250k','Any confirmed legal or safety breach']]];
 $('#eL').innerHTML=L.map((x,i)=>{const ex=ITEMS.filter(y=>level(y).n===i).sort((a,b)=>score(b)-score(a))[0];return`<div class="lv"><small>Level ${i+1}</small><h3>${LV[i]}</h3><p>${x[0]}</p><p class="tm">${x[1]}</p><h4>Goes here when</h4><ul>${x[2].map(t=>`<li>${t}</li>`).join('')}</ul><h4>Example from the log</h4><p>${ex.id}: ${ex.title}. <span>Reason: ${level(ex).why.join(', ')}.</span></p></div>`}).join('');
 $('#eS').innerHTML=SL.map(s=>`<div class="sl"><label for="s-${s[0]}">${s[1]}<output id="x-${s[0]}"></output></label><input type="range" id="s-${s[0]}" min="${s[2]}" max="${s[3]}" step="${s[4]}" value="${chk[s[0]]}"></div>`).join('')+'<label class="ck"><input type="checkbox" id="s-b"> Confirmed legal or safety breach</label>';
 SL.forEach(s=>$('#s-'+s[0]).oninput=e=>{chk[s[0]]=+e.target.value;esc()});
 $('#s-b').onchange=e=>{chk.breach=e.target.checked;esc()};
}
/* ---------- 4 Go or no-go ---------- */
let gv='now',gs={};
const loadGate=v=>{gv=v;gs={};TEAMS.forEach(t=>gs[t]=GATE[t].map(c=>!!(v==='now'?c[4]:c[6])))};
function verdict(st){
 let must=0,other=0;const team={};
 TEAMS.forEach(t=>{let m=0,o=0;GATE[t].forEach((c,i)=>{if(!st[t][i])c[2]?m++:o++});must+=m;other+=o;team[t]={m,o,c:m?'r':o?'a':'g',n:m?'Fail':o?'Pass with conditions':'Pass'}});
 const go=must||other>3?'No-go':other?'Go with conditions':'Go';
 return{must,other,team,go,c:go==='No-go'?'r':go==='Go'?'g':'a'};
}
function gate(){
 const v=verdict(gs),k=gv==='now'?3:5;
 $$('#gP button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===gv));
 $('#gV').className='verdict '+v.c;
 $('#gV').innerHTML=`<span>${gv==='now'?'If we decided today':'Expected at the week 15 meeting'}</span><b>${v.go}</b><p>${v.must?`${v.must} must-have test${v.must>1?'s':''} not met. One is enough to stop the launch.`:v.other>3?`${v.other} other tests not met. The limit is 3.`:v.other?`All must-have tests are met. ${v.other} other test${v.other>1?'s need':' needs'} an owner and a fix date.`:'Every test is met.'}</p>`;
 $('#gT').innerHTML=TEAMS.map(t=>{const x=v.team[t];return`<div class="tier"><div class="page-h"><h3>${t}</h3>${pill(x.c,x.n)}</div><ul>${GATE[t].map((c,i)=>`<li><div><b>${c[0]}</b><small>${c[2]?'Must-have. ':''}Pass mark: ${c[1]}. Now: ${gs[t][i]===!!(gv==='now'?c[4]:c[6])?c[k]:'changed by you'}.</small></div><button type="button" class="tg ${gs[t][i]?'g':c[2]?'r':'a'}" data-g="${t},${i}" aria-label="${c[0]}: ${gs[t][i]?'pass':'fail'}. Select to change.">${gs[t][i]?'Pass':'Fail'}</button></li>`).join('')}</ul></div>`}).join('');
}
/* ---------- 5 Steering pack ---------- */
function pack(){
 const c=overall(CUR),st=t=>({}),now={};TEAMS.forEach(t=>now[t]=GATE[t].map(x=>!!x[4]));const v=verdict(now);
 const top=ITEMS.filter(x=>level(x).n>=2).sort((a,b)=>level(b).n-level(a).n||score(b)-score(a)).slice(0,5);
 const nx=TASKS.map(x=>CUR.t[x.id]).filter(x=>x.f>NOW).sort((a,b)=>a.f-b.f).slice(0,6);
 $('#sP').innerHTML=`<div class="page-h"><div><small>Demo with fictional data</small><h3>Steering update, week ${NOW} of ${TARGET}</h3><p class="cap">Three-country product launch. Week ending ${fri(NOW)} 2026.</p></div>${pill(c,'Overall: '+NAME[c])}</div>
 <p class="lead">Launch is on track for week ${CUR.end}, ending ${fri(CUR.end)}. The critical path has no spare time, because safety certificates are two weeks late.</p>
 <dl><div><dt>Work complete</dt><dd>${pct(progress(CUR,TASKS))} <small>plan ${pct(progress(BASE,TASKS))}</small></dd></div><div><dt>Budget forecast</dt><dd>£${BUDGET.forecast.toFixed(2)}m <small>plan £${BUDGET.plan.toFixed(2)}m</small></dd></div><div><dt>Readiness today</dt><dd>${v.go} <small>${v.must} must-haves open</small></dd></div></dl>
 <h4>Team status</h4><p class="ts">${TEAMS.map(t=>{const x=teamStat(CUR,t);return`<span>${t} ${pill(x.c)}</span>`}).join('')}</p>
 <h4>Decisions needed</h4><table class="dt"><thead><tr><th>Decision</th><th class="l">Who decides</th><th class="l">By</th></tr></thead><tbody>
 <tr><td>Spend £40k on a second German test lab. The budget forecast already includes this.</td><td class="l">Executive sponsor</td><td class="l">${fri(12)}</td></tr>
 <tr><td>Agree the backup: launch the UK and India first if the German certificate is not in by ${fri(13)}.</td><td class="l">Steering group</td><td class="l">${fri(12)}</td></tr>
 <tr><td>Choose for older phones: fix before launch, or launch with a clear notice.</td><td class="l">Steering group</td><td class="l">${fri(13)}</td></tr></tbody></table>
 <h4>Top risks and issues</h4><table class="dt"><thead><tr><th>Item</th><th class="l">Owner</th><th>Score</th><th class="l">Due</th></tr></thead><tbody>${top.map(x=>`<tr><td>${x.id}: ${x.title}</td><td class="l">${x.team} lead</td><td>${pill(band(score(x)),score(x))}</td><td class="l">${fri(x.due)}</td></tr>`).join('')}</tbody></table>
 <h4>Next finishes</h4><ul class="nx">${nx.map(x=>`<li><b>${fri(x.f)}</b> ${x.name}</li>`).join('')}</ul>`;
}
/* ---------- Start ---------- */
const V=['overview','log','rules','gate','pack','how'];
function route(){const h=location.hash.slice(1),v=V.includes(h)?h:V[0];V.forEach(x=>$('#v-'+x).hidden=x!==v);$$('#tabs a').forEach(a=>{const on=a.hash==='#'+v;on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');if(on){const n=$('#tabs');n.scrollLeft=a.offsetLeft-n.offsetLeft-16}});scrollTo(0,0)}
$('#wS').innerHTML=TASKS.filter(x=>CUR.t[x.id].f>NOW&&x.id!=='GO').map(x=>`<option value="${x.id}">${x.team}: ${x.name}</option>`).join('');$('#wS').value=wi.id;
$('#wS').onchange=e=>{wi.id=e.target.value;overview()};$('#wR').oninput=e=>{wi.w=+e.target.value;overview()};
$('#rF').onclick=e=>{const b=e.target.closest('button');if(b){fT=b.dataset.t;fC=null;log();$(`#rF [data-t="${fT}"]`).focus()}};
$('#rH').onclick=e=>{const b=e.target.closest('button');if(b){const c=b.dataset.c.split(',').map(Number);fC=fC&&fC[0]===c[0]&&fC[1]===c[1]?null:c;log();$(`#rH [data-c="${c}"]`).focus()}};
$('#rN').onclick=e=>{if(e.target.id==='rX'){fC=null;log();$('#rF button').focus()}};
$('#gP').onclick=e=>{const b=e.target.closest('button');if(b){loadGate(b.dataset.v);gate()}};
$('#gT').onclick=e=>{const b=e.target.closest('[data-g]');if(b){const[t,i]=b.dataset.g.split(',');gs[t][i]=!gs[t][i];gate();$(`[data-g="${t},${i}"]`).focus()}};
$('#prt').onclick=()=>print();
$('#theme').onclick=()=>{const r=document.documentElement,d=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches,n=d?'light':'dark';r.dataset.theme=n;try{localStorage.setItem('pck-theme',n)}catch(e){}};
overview();log();escInit();esc();loadGate('now');gate();pack();addEventListener('hashchange',route);route();
