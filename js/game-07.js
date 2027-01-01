'use strict';
/* ============ HUD ============ */
function updateHUD(){
  var t=Math.max(0,R.time),m=Math.floor(t/60),s=Math.floor(t%60);
  setTxt('timer',R.range?'사격장':R.tut?'연습':(m<10?'0':'')+m+':'+(s<10?'0':'')+s);
  var sb=$('spdBox');sb.hidden=!R.practice;if(R.practice)setTxt('spdVal',(R.tspd||1)+'배속');
  var tm=$('timer');if(t<180&&!tm.classList.contains('low'))tm.classList.add('low');else if(t>=180&&tm.classList.contains('low'))tm.classList.remove('low');
  tm.classList.toggle('warn',!R.range&&!R.tut&&R.time<=120);
  var nearest=null,nd=1e9;extracts.forEach(function(e){var d=dist(P.x,P.y,e.x,e.y);if(d<nd){nd=d;nearest=e}});
  var otx=!nearest?'':'가장 가까운 탈출 지점 '+nearest.id+' · '+Math.round(nd/12)+'m';
  if(!R.range&&!R.tut&&R.time<=120)otx='⚠ 시간 얼마 안 남음 · '+otx;
  if(R.map.snow){var bzz=R.bliz;otx+=bzz.on?' · [눈보라 '+Math.ceil(bzz.end-R.clock)+'초]':(bzz.next-R.clock<12?' · [눈보라 임박 '+Math.ceil(bzz.next-R.clock)+'초]':'');if(P.temp!=null)otx+=' · [체온 '+Math.ceil(P.temp)+'%'+(P.wet?' · 물에 빠짐':'')+']'}
  if(R.train)otx+=trHud();
  if(R.alarm.t>0)otx+=' · [경보 '+Math.ceil(R.alarm.t)+'초]';else if(R.hunt&&R.hunt.t>0)otx+=' · [수색 중 '+Math.ceil(R.hunt.t)+'초]';
  if(R.casino)otx+=' · [칩 ₩'+fmt(R.wallet)+(R.casino.hot?' · 경계 중':' · 평온'+(R.casino.heat>=20?' · 주목 '+Math.round(R.casino.heat)+'%':''))+']';
  if(R.casino&&casRlStake()>0){var rn=casRlNow();otx+=' · [룰렛 '+(rn.ph==='bet'?'마감 '+Math.ceil(rn.left)+'초':'회전 중')+']'}
  if(R.map.mines)otx+=' · [전역 지뢰밭'+(R.mdef?' · 해체 '+R.mdef:'')+']';
  if(P.downed)otx+=' · [쓰러짐 '+Math.ceil(P.downT)+'초 · 동료 구조 대기]';if(R.allies&&R.allies[0]){var A0=R.allies[0];otx+=' · [동료 '+(A0.dead?'사망':A0.down?'쓰러짐 '+Math.ceil(A0.downT)+'초':Math.ceil(A0.hp)+'HP')+']'}if(R.port)otx+=' · [배전함 '+R.port.n+'/'+R.port.brk.length+(R.spot>.05?' · 발각 위험!':'')+']';if(R.bank)otx+=' · [금고 '+(R.bank.open?'개방 · 증원 '+R.bank.wave+'/'+R.bank.maxW+(R.bank.sh>0?' · 셔터 '+Math.ceil(R.bank.sh)+'초':''):'잠김')+']';if(R.lab)otx+=' · [발전기 '+R.lab.n+'/3'+(R.lab.open?' · 격리실 개방':'')+']';
  if(R.prison){var cg=0;scavs.forEach(function(s){if(!s.dead&&s.cage&&s.cage.locked)cg++});otx+=' · [제어실 '+R.prison.n+'/'+R.prison.blocks.length+(cg?' · 갇힌 죄수 '+cg:'')+']'}
  if(R.map.gas){if(P.filtT>0)otx+=' · [정화 '+Math.ceil(P.filtT)+'초]';else if(P.inGas)otx+=' · [독가스 중!]';else if(P.tox>0)otx+=' · [중독 '+Math.ceil(P.tox)+'초]'}
  if(R.map.rad){otx+=' · [방사선 '+(R.rl*10).toFixed(1)+']';if(P.filtT>0)otx+=' · [정화 '+Math.ceil(P.filtT)+'초]';else if((P.rad||0)>.5)otx+=' · [피폭 '+Math.round(P.rad)+'%]'}
  if(R.hosp)otx+=' · ['+(P.x>HX2?'2층':'1층')+']'+(hospBO()?(hospPw(P.x>HX2?1:0)?' · [전력 복구]':' · [정전]'):'');if(R.pickRoom)otx+=' · [락픽실 '+(R.pickRoom.open?'개방':'잠김')+']';
  if(drones.length)otx+=' · [치료 드론 '+drones.length+'기]';
  setTxt('obj',R.range?'':R.tut?'연습 맵 · 탈출 지점 '+Math.round(nd/12)+'m':otx);
  var hpf=$('hpFill');hpf.style.width=clamp(P.hp/(P.downed?DOWN_HP:P.maxhp)*100,0,100)+'%';hpf.style.background=P.hp>60?'#79b665':P.hp>30?'#e8a33a':'#e0533f';
  setTxt('hpTxt',String(Math.ceil(P.hp)));
  var hpt=$('hpTrail');if(hpt)hpt.style.width=clamp((P.hpTrail==null?P.hp:P.hpTrail)/(P.downed?DOWN_HP:P.maxhp)*100,0,100)+'%';
  /* v122: 피폭 수치 + 예정 피해. 구역을 벗어난 뒤 피폭이 감쇠(RAD_DECAY/초)하며 입을 총 피해 = RAD_DPS×rad²/(2×RAD_DECAY) (방어구 무시 지속 피해) */
  var rr=P.rad||0,kr=rr>0?RAD_DPS*rr*rr/(2*RAD_DECAY):0,showRad=!!(R.map.rad||rr>.5),rrow=$('radRow');
  if(rrow.hidden===showRad)rrow.hidden=!showRad;
  if(showRad){
    setTxt('radTxt',Math.round(rr)+'%');
    $('radFill').style.width=rr+'%';
    var lethal=kr>=P.hp&&kr>0.5;
    var kt=$('radPendTxt');
    setTxt('radPendTxt',kr>=.5?(P.inRad&&P.filtT<=0?'계속 누적 중 · ':'')+'예정 피해 −'+Math.round(kr)+(lethal?' 치명':''):(P.inRad&&P.filtT<=0?'오염 구역':''));
    if(kt.classList.contains('lethal')!==lethal)kt.classList.toggle('lethal',lethal);
  }
  /* 독가스: 구역을 벗어나도 중독(tox)이 초당 1씩 줄 때까지 초당 2 피해 → 남은 피해 = 2×tox */
  var tx=P.tox||0,kg=tx>0&&!P.downed?tx*2:0,grow=$('gasRow'),showGas=tx>.05||!!P.inGas;
  if(grow.hidden===showGas)grow.hidden=!showGas;
  if(showGas){
    setTxt('gasTxt',Math.ceil(tx*5)+'%');$('gasFill').style.width=tx/20*100+'%';
    var gl=kg+kr>=P.hp&&kg>.5,gtEl=$('gasPendTxt'),gin=P.inGas&&P.filtT<=0;
    setTxt('gasPendTxt',kg>=.5?(gin?'계속 누적 중 · ':'')+'예정 피해 −'+Math.round(kg)+(gl?' 치명':''):(gin?'독가스 지대':''));
    if(gtEl.classList.contains('lethal')!==gl)gtEl.classList.toggle('lethal',gl);
  }
  kr+=kg;
  var krEl=$('hpPend'),krLoss=P.downed?0:Math.min(P.hp,kr),krL=(P.hp-krLoss)/P.maxhp*100,krW=krLoss/P.maxhp*100;
  krEl.style.left=krL+'%';krEl.style.width=krW+'%';
  $('staFill').style.width=P.sta+'%';
  var he=P.eq.helmet,ar=P.eq.armor;
  setTxt('gHelm',he?'헬멧 '+ROMAN[he.c]+(P.upHT>0?'→'+ROMAN[he.c+P.upH]+' '+Math.ceil(P.upHT)+'초':'')+' · '+Math.ceil(he.dur):'헬멧 -');
  setTxt('gArmor',ar?'방탄복 '+ROMAN[ar.c]+(P.upAT>0?'→'+ROMAN[ar.c+P.upA]+' '+Math.ceil(P.upAT)+'초':'')+' · '+Math.ceil(ar.dur):'방탄복 -');
  setTxt('gCap',P.inv.length+'/'+invCap()+toolHud());
  var ss='',names=['1','2','3','4'];
  for(var i=0;i<4;i++){var lab=i===3?meleeShort():P.w[i]?WEAP[P.w[i].id].short:'-';ss+='<span class="'+(P.cur===i?'on':'')+'">'+names[i]+' '+lab+'</span>'}
  var tsn=selThr();if(tsn)ss+='<span class="thr">Q '+THR[tsn].name+' ×'+thrInv()[tsn]+(thrIds().length>1?' · Z 변경':'')+'</span>';
  var mc=mineCount();if(mc>0)ss+='<span class="mine">G '+mineLabel(selMine())+' ×'+mineSelN()+(minePws().length>1?' · X 변경':'')+'</span>';
  if(R.mpAll&&window.MPG&&MPG.hasMate()){var hs=selHeal();ss+='<span class="thr">Y 팀원치료 '+(hs?MEDS[hs].name+' ×'+medCount(hs)+(healList().length>1?' · U 변경':''):'없음')+'</span>'}
  if(txtCache.slots!==ss){txtCache.slots=ss;$('slots').innerHTML=ss}
  var w=curW();
  if(w){var d=WEAP[w.id];setTxt('wName',d.name+(isSemi(w)?' · 단발':' · 연발'));
    var tot=d.free?'∞':ammoCount(d.cal,w.sel);
    var ammoHtml=d.free?'<small>탄약 불필요</small>':(P.rel?'…':w.mag.n)+' <small>/ '+tot+'</small>';
    if(txtCache.ammo!==ammoHtml){txtCache.ammo=ammoHtml;$('wAmmo').innerHTML=ammoHtml}
    var cl=$('wCls');setTxt('wCls',d.free?'':CAL[d.cal].name+' '+ROMAN[w.sel]+'급');cl.style.color=RC[w.sel];
  }else{setTxt('wName',meleeStats().name);if(txtCache.ammo!=='k'){txtCache.ammo='k';$('wAmmo').innerHTML='<small>근접</small>'}setTxt('wCls','');}
  var pr=$('prompt');
  if(R.near&&!lootC){var c=R.near;var ph='<kbd>E</kbd>'+(c.gen?(c.bt!=null?BT_HOLD+'초 유지 · 보트 타기':c.trc!=null?TRC_HOLD+'초 유지 · 트랙터 타기':c.hvb?hvPrompt(c):c.cnk!=null?cnPrompt(c):c.msw!=null?mtPrompt(c):c.pkp||c.pkf?pkPrompt(c):c.mc!=null||c.mpanel?musPrompt(c):c.cpl?cplPrompt(c):c.fv?fvPrompt(c):c.slot?slotPrompt(c):c.hg?hgPrompt(c):c.rxc?'반응로 · 압력 '+Math.round(rxP()*100)+'% · 70%부터 경보, 100%에 폭발':c.rv?(c.on?c.name+' 냉각 중 · '+Math.ceil(c.cdT)+'초 후 재사용':c.name+' 개방 · E '+RV_HOLD+'초 유지 (압력 −35% · 경보 중 성공하면 촉매 앰풀 회수)'):c.sw?c.name+' · 눌러서 모든 벨트 방향 전환 (현재 '+(R.fac&&R.fac.rev?'역방향':'정방향')+')':c.crn?(c.on?c.name+(c.dropped?' · 하역 완료':' · 화물 낙하 '+Math.ceil(c.dropT)+'초 전'):c.name+' 가동 · E '+CRANE_HOLD+'초 유지 (보급 화물 투하 · 큰 소음)'):c.alt?(c.on?c.name+(c.cleared?' · 수호자 처치 완료':' · 수호자 '+altLeft(c)+'기 남음'):c.name+' 활성화 · E '+ALT_HOLD+'초 유지 (입구 봉쇄 · 수호자 소환 · 다 잡기 전엔 못 나감)'):c.vlt?'은행 금고 개방 · E 12초 유지 (큰 소음 · 개방 시 경보·셔터·증원)':c.ctl?(c.on?c.name+' 해킹 완료 · 감방 문 개방됨':c.name+' 해킹 · E '+CTL_HOLD+'초 유지 (감방 문 개방 · 죄수 석방 · 소음)'):c.trt?(c.on&&!turRehack(c)?c.name+' 해킹 완료 · '+c.no+'번 포탑이 적을 공격 중':turRehack(c)?c.name+' 적 팀이 해킹함 · E '+TUR_HOLD+'초 유지로 재해킹 (포탑을 되찾음)':c.name+' 해킹 · E '+TUR_HOLD+'초 유지 ('+c.no+'번 포탑이 스캐브·적 플레이어를 공격)'):c.brk?(c.on?c.name+' 해킹 완료':c.name+' 해킹 · E '+BRK_HOLD+'초 유지 (소음 발생)'):(c.on?c.name+' 가동 중':c.name+' 가동 · E 8초 유지 (소음 발생)')):c.lock?lockPrompt(c):c.corpse?'시체 수색':c.ground?'바닥 물건 줍기':c.name+' 수색');if(txtCache.pr!==ph){txtCache.pr=ph;pr.innerHTML=ph}pr.hidden=false}
  else if(R.dm&&!lootC){var ph2='<kbd>E</kbd>'+(R.dm.barr?(R.dm.wreck?'바리케이드 잔해 회수':'바리케이드 회수')+' · '+defT(R.dm)+'초 유지':R.dm.own?'설치한 지뢰 회수 · '+defT(R.dm)+'초 유지':'지뢰 해체 · '+defT(R.dm)+'초 유지 (소음 발생)');if(txtCache.pr!==ph2){txtCache.pr=ph2;pr.innerHTML=ph2}pr.hidden=false}
  else if(R.da&&!lootC){var ph3='<kbd>E</kbd>동료 소생 · 5초 유지'+' · <kbd>H</kbd> 치료 아이템 사용';if(txtCache.pr!==ph3){txtCache.pr=ph3;pr.innerHTML=ph3}pr.hidden=false}
  else if(R.mt&&!lootC){var hs0=selHeal(),ph4='<kbd>Y</kbd>'+R.mt.name+(R.mt.dn?' 소생 · ':' 치료 · ')+(hs0?MEDS[hs0].name+' ×'+medCount(hs0)+(healList().length>1?' · U 변경':''):'치료 아이템 없음');if(txtCache.pr!==ph4){txtCache.pr=ph4;pr.innerHTML=ph4}pr.hidden=false}
  else pr.hidden=true;
  var ew=$('exWrap');
  if(!(P.exT>0)&&R.revT>0){ew.hidden=false;$('exFill').style.width=(R.revT/ALLY_REV_T*100)+'%';setTxt('exTxt','동료 소생 중 '+Math.max(0,ALLY_REV_T-R.revT).toFixed(1)+'초 · E 유지')}
  else if(!(P.exT>0)&&R.pt>0){ew.hidden=false;$('exFill').style.width=(R.pt/MINE_PLANT_T*100)+'%';setTxt('exTxt','지뢰 설치 중 '+Math.max(0,MINE_PLANT_T-R.pt).toFixed(1)+'초 · G 유지 · 제자리')}
  else if(!(P.exT>0)&&R.dc>0){ew.hidden=false;$('exFill').style.width=(R.dc/defT(R.dcM)*100)+'%';setTxt('exTxt',(R.dcM&&R.dcM.own?'지뢰 회수 중 ':'지뢰 해체 중 ')+Math.max(0,defT(R.dcM)-R.dc).toFixed(1)+'초 · E 유지')}
  else if(!(P.exT>0)&&R.gc>0){var gh0=genHold(R.near);ew.hidden=false;$('exFill').style.width=(R.gc/gh0*100)+'%';setTxt('exTxt',(R.near&&R.near.mc!=null?'진열장 여는 중 ':R.near&&R.near.mpanel?'보안 패널 조작 중 ':R.near&&R.near.slot?(R.near.safe?'금고 여는 중 ':R.near.rl?'룰렛 베팅 ':'슬롯 스핀 '):R.near&&R.near.alt?'제단 활성화 중 ':R.near&&R.near.vlt?'금고 드릴 작업 중 ':R.near&&R.near.brk?'배전함 해킹 중 ':R.near&&R.near.trt?'포탑 제어기 해킹 중 ':R.near&&R.near.ctl?'제어실 해킹 중 ':'발전기 가동 중 ')+Math.max(0,gh0-R.gc).toFixed(1)+'초 · E 유지')}
  else if(!(P.exT>0)&&R.hosp&&R.hosp.hold>0){ew.hidden=false;$('exFill').style.width=(R.hosp.hold/.8*100)+'%';setTxt('exTxt','계단 이동 중 · 제자리')}
  else if(P.exT>0){ew.hidden=false;$('exFill').style.width=(P.exT/(R.exT||6)*100)+'%';setTxt('exTxt','탈출 중 '+Math.max(0,((R.exT||6)-P.exT)).toFixed(1)+'초')}else ew.hidden=true;
  $('dmg').style.opacity=clamp(P.hurt/0.7,0,1)*.9+(P.hp<30?.25:0);
}

/* ============ HUB (MENU) ============ */
var HUB={tab:'stash',filt:'all',shop:'gear',confirm:'',cpw:5,ammoGrade:1,sfilt:'all',sel:{}};
var SLOTS=[['helmet','방탄 헬멧'],['armor','방탄복'],['pack','배낭'],['rig','체스트 리그'],['w0','주무기 1'],['w1','주무기 2'],['w2','보조무기'],['mel','근접 무기']];
var msgT=0;
function hubMsg(t,col){var e=$('hubMsg');if(!e)return;e.textContent=t;e.style.color=col||'';clearTimeout(msgT);msgT=setTimeout(function(){e.textContent=''},3500)}
function cands(slot){
  var out=[];
  SAVE.stash.forEach(function(it){
    if(slot==='helmet'||slot==='armor'||slot==='pack'||slot==='rig'){if(it.k==='gear'&&it.t===slot)out.push(it)}
    else if(slot==='mel'){if(it.k==='melee'&&MELEE[it.id])out.push(it)}
    else if(it.k==='weapon'){var sec=!!WEAP[it.w.id].sec;if(slot==='w2'?sec:!sec)out.push(it)}
  });
  out.sort(function(a,b){return itemRar(b)-itemRar(a)});
  return out;
}
function neededCals(){var n={};['w0','w1','w2'].forEach(function(k){var it=LD[k]?stashFind(LD[k]):null;if(it&&!WEAP[it.w.id].free){n[WEAP[it.w.id].cal]=true;if(WEAP[it.w.id].bow)ARROW_CALS.forEach(function(c){n[c]=true})}});return n}
function ldCap(){var p=LD.pack?stashFind(LD.pack):null,r=LD.rig?stashFind(LD.rig):null;return 4+(p?GEAR.pack.slots[p.c]:0)+(r?GEAR.rig.slots[r.c]:0)}
function ldUsed(){
  if(SAVE.issue)return 0;
  var need=neededCals(),u=0;
  u+=Math.max(0,Math.floor(+LD.pick)||0);
  TOOL_IDS.forEach(function(id){u+=ldToolCount(id)});
  MEDNAMES.forEach(function(m){u+=Math.ceil(Math.max(0,LD.med[m]-MED_CAP[m])/MEDS[m].stack)});
  ldMineList().forEach(function(l){u+=Math.ceil(l.n/MINE_STACK)});
  Object.keys(THR).forEach(function(id){u+=Math.ceil((LD.tp[id]||0)/THR_STACK)});
  return u;
}
function ldValue(){
  if(SAVE.issue)return SAVE.issue.val; /* v445: 제식 세트 대기 중이면 세트 가치로 입장 조건 확인 */
  var v=0;
  SLOTS.forEach(function(s){var it=LD[s[0]]?stashFind(LD[s[0]]):null;if(it)v+=itemValue(it)});
  var need=neededCals();
  Object.keys(need).forEach(function(c){v+=roundVal(c,LD.ammo[c].c)*LD.ammo[c].n});
  MEDNAMES.forEach(function(m){v+=MEDS[m].val*LD.med[m]});
  ldMineList().forEach(function(l){v+=mineVal(l.pw)*l.n});
  Object.keys(THR).forEach(function(id){v+=THR[id].val*(LD.tp[id]||0)});
  v+=PICK_RECIPE.val*Math.max(0,Math.floor(+LD.pick)||0);
  TOOL_IDS.forEach(function(id){v+=TOOLS[id].val*ldToolCount(id)});
  return v;
}
function fixLD(){
  var used={};
  SLOTS.forEach(function(s){
    var k=s[0],it=LD[k]?stashFind(LD[k]):null;
    if(!it||used[it.uid]||!cands(k).some(function(c){return c.uid===it.uid}))LD[k]=0;else used[it.uid]=1;
  });
  Object.keys(CAL).forEach(function(c){
    var a=LD.ammo[c];a.c=clamp(+a.c||1,1,6);if(isGL(c))a.c=glC(a.c);
    if(stashCount(c,a.c)<=0){var bc=0,bn=0;for(var k=1;k<=6;k++){var q=stashCount(c,k);if(q>bn){bn=q;bc=k}}if(bc)a.c=bc}
    var av=stashCount(c,a.c);
    a.n=clamp(Math.floor(+a.n)||0,0,av);
  });
  MEDNAMES.forEach(function(m){LD.med[m]=Math.max(0,Math.min(LD.med[m]||0,stashMedCount(m)))});
  LD.pick=Math.max(0,Math.min(Math.floor(+LD.pick)||0,stashPickCount()));
  TOOL_IDS.forEach(function(id){toolSetLD(id,ldToolCount(id))});
  var tot=0,np={};
  Object.keys(LD.mp||{}).map(Number).sort(function(a,b){return b-a}).forEach(function(pw){
    var n=Math.max(0,Math.min(Math.floor(+LD.mp[pw])||0,stashMineBy(pw),MINE_LD_MAX-tot));
    if(n>0){np[pw]=n;tot+=n}
  });
  LD.mp=np;LD.mine=tot;
  var ntp={};Object.keys(THR).forEach(function(id){var n=Math.max(0,Math.min(Math.floor(+(LD.tp&&LD.tp[id]))||0,stashThrCount(id),THR_LD_MAX));if(n>0)ntp[id]=n});LD.tp=ntp;
}
function defaultLD(){
  var used={};
  SLOTS.forEach(function(s){if(s[0]==='mel')return;var c=cands(s[0]).filter(function(it){return !used[it.uid]})[0];if(c){LD[s[0]]=c.uid;used[c.uid]=1}});
  var want={c556:120,c762:60,g12:16,a50:28,c9:90,c45:75,c545:120},need=neededCals();
  Object.keys(need).forEach(function(c){
    var bc=0,bn=0;for(var k=1;k<=6;k++){var q=stashCount(c,k);if(q>bn){bn=q;bc=k}}
    if(bc){LD.ammo[c].c=bc;var best=0;QTY[c].forEach(function(q){if(q<=Math.min(bn,want[c]||60))best=q});LD.ammo[c].n=best}
  });
  LD.med.bandage=Math.min(2,stashMedCount('bandage'));LD.med.ifak=Math.min(1,stashMedCount('ifak'));
  fixLD();saveLD();
}
function chipHtml(act,k,v,label,pressed,col){
  return '<button type="button" class="chip" data-act="'+act+'" data-k="'+k+'" data-v="'+v+'" aria-pressed="'+pressed+'"'+(col?' style="--c:'+col+'"':'')+'>'+label+'</button>';
}
function lrw(label,inner){return '<div class="lrw"><span class="lb">'+label+'</span><div class="chips">'+inner+'</div></div>'}
function chipLabel(it){
  if(it.k==='gear')return ROMAN[it.c]+'급'+(it.max?' · '+Math.ceil(it.dur)+'/'+it.max:'');
  var d=WEAP[it.w.id];return d.short+(it.w.mag.n?' · '+it.w.mag.n+'발':'');
}
function relief(){
  var w=SAVE.cash;SAVE.stash.forEach(function(it){w+=itemValue(it)*SELL});
  if(w<3000){SAVE.cash+=3000;persist();hubMsg('긴급 보급금 ₩3,000이 지급되었습니다','#e8a33a')}
}
function unitSell(it){return Math.round(itemValue(Object.assign({},it,{n:1}))*SELL)}
function shopPrice(it){return Math.max(10,Math.round(itemValue(it)*BUY/10)*10)}
function equippedCal(){var ids=['w0','w1','w2'],it=null;for(var i=0;i<ids.length;i++){var u=LD[ids[i]],q=u?stashFind(u):null;if(q&&q.k==='weapon'&&!WEAP[q.w.id].free){it=q;break}}return it?WEAP[it.w.id].cal:null}
function shopWeaponGroup(w){if(w.bow)return 'bow';if(w.gl)return 'gl';if(w.sec)return 'pistol';if(w.shell||w.cal==='g12'||w.cal==='g12s')return 'shotgun';if(w.mag>=80)return 'lmg';if(!w.auto&&w.mag<=8&&w.range>=850)return 'sniper';if(w.auto&&w.mag<=40&&w.range<=750)return 'smg';return 'rifle'}
function shopList(cat){
  var out=[],c;
  if(cat==='gear'){['helmet','armor','pack','rig'].forEach(function(t){for(c=1;c<=6;c++)out.push(gearItem(t,mkGear(t,c)))})}
  else if(cat.indexOf('gun:')===0){weapIds().filter(function(id){return shopWeaponGroup(WEAP[id])===cat.slice(4)}).sort(function(a,b){return WEAP[a].val-WEAP[b].val}).forEach(function(id){out.push({k:'weapon',w:{id:id,mag:{n:0,cls:1},sel:1},r:WEAP[id].rar,n:1})})}
  else if(cat==='melee'){meleeIds().sort(function(a,b){return MELEE[a].val-MELEE[b].val}).forEach(function(id){out.push(meleeItem(id))})}
  else if(cat==='ammo'){var first=equippedCal(),last=first?null:/^c22/;Object.keys(CAL).sort(function(a,b){return (a===first?-1:b===first?1:(last&&last.test(a)!==last.test(b))?(last.test(a)?1:-1):CAL[a].name.localeCompare(CAL[b].name,'ko'))}).forEach(function(cal){out.push({k:'ammo',cal:cal,c:CAL[cal].gl?glC(HUB.ammoGrade):HUB.ammoGrade,n:CAL[cal].gl?2:CAL[cal].sh?16:CAL[cal].hv?10:30})})}
  else if(cat==='thr')Object.keys(THR).filter(function(id){return THR[id].shop}).forEach(function(id){out.push(thrItem(id,1))});
  else MEDNAMES.forEach(function(m){if(!MEDS[m].craft)out.push({k:'med',id:m,n:1})});
  return out;
}
function doSell(uid,mode){
  var it=stashFind(uid);if(!it)return;
  var p=mode==='all'?Math.round(itemValue(it)*SELL):unitSell(it),key=uid+':'+mode;
  if(p>=8000&&HUB.confirm!==key){HUB.confirm=key;return}
  HUB.confirm='';
  var nm=itemInfo(it).name;
  if(mode==='all'||it.n<=1)stashDel(uid);else it.n--;
  SAVE.cash+=p;persist();hubMsg(nm+' 판매 +₩'+fmt(p),'#79b665');
}
function sellAllVal(){
  var tot=0,cnt=0;
  SAVE.stash=SAVE.stash.filter(function(it){if(it.k==='val'){tot+=Math.round(itemValue(it)*SELL);cnt++;return false}return true});
  if(cnt){SAVE.cash+=tot;persist();hubMsg('물품 '+cnt+'개 판매 +₩'+fmt(tot),'#79b665')}
}
function doBuy(i){
  var it=shopList(HUB.shop)[i];if(!it)return;
  var p=shopPrice(it);
  if(SAVE.cash<p){hubMsg('잔액이 부족합니다','#e0533f');return}
  var c=JSON.parse(JSON.stringify(it));
  if(!stashAdd(c)){hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return}
  SAVE.cash-=p;persist();hubMsg(itemInfo(it).name+' 구매 −₩'+fmt(p),'#79b665');
}
function ammoBundle(cal){return cal==='cdart'||CAL[cal].arrow?5:CAL[cal].gl?2:CAL[cal].sh?16:CAL[cal].hv?10:30}
function ammoBuyItem(cal,mult){return {k:'ammo',cal:cal,c:CAL[cal].gl?glC(HUB.ammoGrade):HUB.ammoGrade,n:ammoBundle(cal)*mult}}
function buyAmmo(cal,mult){
  if(!CAL[cal]||!(mult>0))return;
  var it=ammoBuyItem(cal,mult),p=shopPrice(it);
  if(SAVE.cash<p){hubMsg('잔액이 부족합니다','#e0533f');return}
  if(!stashAdd(JSON.parse(JSON.stringify(it)))){hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return}
  SAVE.cash-=p;
  var a=LD.ammo[cal],av=stashCount(cal,it.c);
  if(a.c!==it.c){a.c=it.c;a.n=0}
  var tgt=a.n+it.n,best=a.n;QTY[cal].forEach(function(q){if(q<=tgt&&q<=av&&q>best)best=q});a.n=best;
  persist();hubMsg(itemInfo(it).name+' 구매 −₩'+fmt(p)+' · 출격 탄약 '+a.n+'발','#79b665');
}
function equipItem(uid){
  var it=stashFind(uid);if(!it)return;
  if(it.k==='gear'){LD[it.t]=uid;return}
  if(it.k==='melee'){LD.mel=uid;return}
  if(it.k==='weapon'){
    var sec=!!WEAP[it.w.id].sec;
    ['w0','w1','w2'].forEach(function(k){if(LD[k]===uid)LD[k]=0});
    var slot=sec?'w2':!LD.w0?'w0':!LD.w1?'w1':'w0';
    LD[slot]=uid;
  }
}
function isEquipped(uid){return SLOTS.some(function(s){return LD[s[0]]===uid})}
function packItem(uid){
  var it=stashFind(uid);if(!it)return;
  if(it.k==='ammo'){
    if(!neededCals()[it.cal]){hubMsg('이 탄약을 쓰는 무기를 먼저 장착하세요','#e0533f');return}
    var a=LD.ammo[it.cal],av=stashCount(it.cal,it.c);
    if(a.c!==it.c){a.c=it.c;a.n=0}
    var nxt=0;QTY[it.cal].forEach(function(q){if(!nxt&&q>a.n&&q<=av)nxt=q});
    if(nxt)a.n=nxt;else hubMsg('가져갈 수 있는 최대 수량입니다');
  }else if(it.k==='med'){
    var mx=MED_CAP[it.id];
    if(LD.med[it.id]>=Math.min(mx,stashMedCount(it.id)))hubMsg('가져갈 수 있는 최대 수량입니다');
    LD.med[it.id]=Math.min(mx,stashMedCount(it.id),LD.med[it.id]+1);
  }else if(it.k==='mine'){
    var pwm=mkey(it),curm=LD.mp[pwm]||0;
    if(ldMineTotal()>=MINE_LD_MAX||curm>=stashMineBy(pwm))hubMsg('보유한 지뢰를 모두 담았습니다');
    else LD.mp[pwm]=curm+1;
  }else if(it.k==='thr'){
    var curt=LD.tp[it.id]||0;
    if(curt>=Math.min(THR_LD_MAX,stashThrCount(it.id)))hubMsg('보유한 수량을 모두 담았습니다');
    else LD.tp[it.id]=curt+1;
  }else if(it.k==='pick'){if((LD.pick|0)>=stashPickCount())hubMsg('보유한 락픽을 모두 담았습니다');else LD.pick=(LD.pick|0)+1}
  else if(it.k==='tool'){if(ldToolCount(it.id)>=ldToolMax(it.id))hubMsg(TOOLS[it.id].name+'은(는) 더 담을 수 없습니다 (최대 '+TOOLS[it.id].max+'개)');else toolSetLD(it.id,ldToolCount(it.id)+1)}
}
/* v459: 분류 하나만 해제 — 'gear'(장비 슬롯·락픽·도구), 'med:<분류>', 'thr', 'mine' */
function clearLDGroup(g){
  if(g==='gear'){SLOTS.forEach(function(s){LD[s[0]]=0});LD.pick=0;LD.tl={}}
  else if(g==='thr')LD.tp={};
  else if(g==='mine'){LD.mine=0;LD.mp={}}
  else if(g.indexOf('med:')===0){var c=g.slice(4);MEDNAMES.forEach(function(m){if(medCat(MEDS[m])===c)LD.med[m]=0})}
}
function clearLD(){
  SLOTS.forEach(function(s){LD[s[0]]=0});
  Object.keys(CAL).forEach(function(c){LD.ammo[c].n=0});
  MEDNAMES.forEach(function(m){LD.med[m]=0});
  LD.mine=0;LD.mp={};LD.tp={};
  LD.pick=0;LD.tl={};
}
/* v456: 자동 선택은 '있는 만큼 전부'가 아니라 한 판에 쓸 만큼만 챙긴다. 양과 추가 항목은 SAVE.auto 에 저장 */
var AUTO_LV=[
  {name:'적게',small:3,mid:1,big:0,mags:3},
  {name:'보통',small:4,mid:2,big:1,mags:5},
  {name:'많이',small:6,mid:3,big:2,mags:8}
];
/* 앞에 있는 것부터 (싸고 무난한 순) 개수만큼 채운다 */
var AUTO_SMALL=['bandage','gauze'],AUTO_MID=['ifak','fieldK','herbK','pain','trauma','frostM','catM','powM'],AUTO_BIG=['grizzly','surg','fastInj','regen','nanoK','rescueI','blood'];
var AUTO_EXTRA=[['cure','해독·화상약'],['rep','수리 키트'],['guard','방호제'],['thr','투척류']];
/* v457: 무기 구성·총 등급·탄 등급·총알값·방어구 재활용까지 직접 고른다. 0 = 제한 없음 */
var AUTO_DEF={lv:1,small:4,mid:2,big:1,mags:5,cure:1,rep:0,guard:0,thr:0,mel:0,gun:0,gunMax:0,ammoMax:0,ammoWon:0,reuse:0,durMin:0,armMax:0,bagMax:0};
var AUTO_GUN=['전부 (주무기 2 + 보조)','주무기 1 + 보조','주무기 1만','보조무기만'];
var AUTO_FLAG={cure:1,rep:1,guard:1,thr:1,mel:1,reuse:1};
function autoCfg(){
  var c=SAVE.auto;if(!c||typeof c!=='object')c=SAVE.auto={};
  Object.keys(AUTO_DEF).forEach(function(k){if(typeof c[k]!=='number'||!(c[k]>=0))c[k]=AUTO_DEF[k]});
  if(!AUTO_LV[c.lv])c.lv=1;return c;
}
function autoSet(k,v){
  var c=autoCfg();if(!(k in AUTO_DEF))return;
  v=Math.max(0,Math.floor(+v)||0);
  if(k==='lv'){var L=AUTO_LV[v];if(!L)return;c.lv=v;c.small=L.small;c.mid=L.mid;c.big=L.big;c.mags=L.mags}
  else if(AUTO_FLAG[k])c[k]=c[k]?0:1;
  else c[k]=v;
  persist();
}
/* ids 순서대로 합계 n 개까지 담고, 담은 개수를 돌려준다 */
function autoMeds(ids,n){
  var got=0;
  ids.forEach(function(m){
    if(got>=n||!MEDS[m])return;
    var q=Math.min(n-got,stashMedCount(m),MED_CAP[m]);
    if(q>0){LD.med[m]=q;got+=q}
  });
  return got;
}
/* 설정에 맞는 장비 한 개. 재활용이면 쓰던(내구가 깎인) 것을 먼저, 그중 높은 등급·더 닳은 것부터 */
function autoGear(slot,used,cfg){
  var gear=slot==='helmet'||slot==='armor'||slot==='pack'||slot==='rig';
  var mx=!gear?cfg.gunMax:(slot==='pack'||slot==='rig')?cfg.bagMax:cfg.armMax;
  var l=cands(slot).filter(function(it){
    if(used[it.uid])return false;
    if(slot!=='mel'&&mx&&(gear?it.c:itemRar(it))>mx)return false;
    return !(gear&&it.max&&it.dur/it.max*100<cfg.durMin);
  });
  if(gear&&cfg.reuse){
    var old=l.filter(function(it){return it.max&&it.dur<it.max});
    old.sort(function(a,b){return b.c-a.c||a.dur/a.max-b.dur/b.max});
    if(old.length)return old[0];
  }
  return l[0];
}
/* 총알: 상한 등급 안에서 가장 좋은 탄. 총알값 상한이 있으면 그 안에 다 들어가는 등급으로 낮추고, 그래도 비싸면 발수를 줄인다 */
function autoAmmo(c,n,cfg,money){
  var top=cfg.ammoMax||6,list=[],k;
  for(k=6;k>=1;k--)if((!isGL(c)||GL_GR[k])&&k<=top&&stashCount(c,k)>0)list.push(k);
  if(!list.length)return false;
  var use=list[0],q=Math.min(n,stashCount(c,use));
  if(cfg.ammoWon){
    var fit=list.filter(function(g){return roundVal(c,g)*Math.min(n,stashCount(c,g))<=money})[0];
    use=fit||list[list.length-1];q=Math.min(n,stashCount(c,use),Math.floor(money/roundVal(c,use)));
  }
  LD.ammo[c].c=use;LD.ammo[c].n=Math.max(0,q);return true;
}
function autoBest(){
  clearLD();
  var cfg=autoCfg(),used={},short=[];
  var slots=['helmet','armor','pack','rig'].concat([['w0','w1','w2'],['w0','w2'],['w0'],['w2']][cfg.gun]||['w0','w1','w2']);
  if(cfg.mel)slots.push('mel');
  slots.forEach(function(k){
    var it=autoGear(k,used,cfg);
    if(it){LD[k]=it.uid;used[it.uid]=1}
    else if(k!=='mel'&&k!=='w1')short.push(SLOTS.filter(function(s){return s[0]===k})[0][1]);
  });
  var need=neededCals(),want={},arrow=false;
  ['w0','w1','w2'].forEach(function(k){var it=LD[k]?stashFind(LD[k]):null;if(!it||WEAP[it.w.id].free)return;var d=WEAP[it.w.id];want[d.cal]=(want[d.cal]||0)+d.mag*cfg.mags});
  var cals=Object.keys(need).filter(function(c){
    if(!cfg.mags)return false;
    if(ARROW_CALS.indexOf(c)>=0){ /* 화살은 한 종류만 */
      if(arrow||![1,2,3,4,5,6].some(function(k){return stashCount(c,k)>0&&(!cfg.ammoMax||k<=cfg.ammoMax)}))return false;
      arrow=true;want[c]=cfg.mags*3;return true;
    }
    return !!want[c];
  });
  var money=cfg.ammoWon;
  cals.forEach(function(c,i){
    var n=want[c];
    if(ARROW_CALS.indexOf(c)<0)n=isGL(c)?Math.min(n,cfg.mags*2):Math.max(cfg.mags*4,Math.min(n,cfg.mags*30));
    if(!autoAmmo(c,n,cfg,money/(cals.length-i))){short.push(CAL[c].name+' 탄');return}
    money=Math.max(0,money-roundVal(c,LD.ammo[c].c)*LD.ammo[c].n);
  });
  if(autoMeds(AUTO_SMALL,cfg.small)<cfg.small)short.push('작은 회복');
  if(autoMeds(AUTO_MID,cfg.mid)<cfg.mid)short.push('중간 회복');
  if(autoMeds(AUTO_BIG,cfg.big)<cfg.big)short.push('큰 회복');
  var mp=MAPS[SAVE.map]||{};
  if(cfg.cure){
    if(mp.gas||mp.rad){autoMeds(['antiD','antiGel','serumP'],2);autoMeds(['gasF'],2)}
    else if(mp.fire||mp.corn)autoMeds(['burnk','antiGel'],2);
  }
  if(cfg.rep){if(LD.armor)autoMeds(['repA','repB'],1);if(LD.helmet)autoMeds(['repH','repHB'],1)}
  if(cfg.guard)autoMeds(['guard','guardL','guardH','guardP','guardX'],2);
  if(cfg.thr)[[['tShopFrag','tFrag'],2],[['tShopFlash','tFlash'],1],[['tShopSmoke','tSmoke'],1]].forEach(function(g){
    var left=g[1];g[0].forEach(function(id){if(!THR[id]||left<=0)return;var q=Math.min(left,stashThrCount(id));if(q>0){LD.tp[id]=q;left-=q}});
  });
  /* 가방 칸이 넘치면 투척류, 그다음 탄부터 줄인다 */
  var guard=0;
  while(ldUsed()>ldCap()&&guard++<60){
    var t=Object.keys(LD.tp).filter(function(id){return LD.tp[id]>0})[0];
    if(t){LD.tp[t]--;continue}
    var c2=Object.keys(need).filter(function(c){return LD.ammo[c].n>0})[0];
    if(!c2)break;
    LD.ammo[c2].n=Math.max(0,LD.ammo[c2].n-30);
  }
  var low=MODES[SAVE.mode]&&ldValue()<MODES[SAVE.mode].minVal;
  hubMsg('자동 선택 완료'+(short.length?' · 조건에 맞는 것이 없거나 부족: '+short.join(', '):'')+(low?' · ['+MODES[SAVE.mode].name+'] 최소 장비 가치에 못 미칩니다':''),short.length||low?'#e8a33a':'#79b665');
}
/* 자동 선택 설정 (접기) */
function autoCfgHtml(){
  var c=autoCfg();
  function row(label,inner){return '<div class="ammorow"><span class="lb">'+label+'</span><div class="chips">'+inner+'</div></div>'}
  function opts(k,list){return list.map(function(x){return chipHtml('autoOpt',k,x[0],x[1],c[k]===x[0],x[2])}).join('')}
  function num(k,label){return '<input class="numin" type="number" inputmode="numeric" min="0" step="1" value="'+c[k]+'" data-num="autoN" data-k="'+k+'" aria-label="'+label+'">'}
  function flag(k,label){return chipHtml('autoOpt',k,0,label,!!c[k])}
  function grades(k,names){return opts(k,[[0,'제한 없음']].concat([1,2,3,4,5,6].map(function(g){return [g,names(g),RC[g]]})))}
  function cls(g){return ROMAN[g]+'급'}
  var b='<div class="sub" style="margin:8px 0 4px">총</div>'+
    row('무기 구성',opts('gun',AUTO_GUN.map(function(x,i){return [i,x]})))+
    row('총 등급 상한',grades('gunMax',function(g){return RN[g]}))+
    row('근접 무기',flag('mel','챙기기'))+
    '<div class="sub" style="margin:10px 0 4px">총알</div>'+
    row('탄 등급 상한',grades('ammoMax',cls))+
    row('총알값 상한',opts('ammoWon',[[0,'제한 없음'],[5000,'5천'],[10000,'1만'],[30000,'3만'],[50000,'5만'],[100000,'10만']])+num('ammoWon','총알값 상한 직접 입력')+'<span style="align-self:center;color:var(--mute);font-size:12px">원</span>')+
    row('탄창 몇 개분',num('mags','탄창 몇 개분'))+
    '<div class="sub" style="margin:10px 0 4px">방어구·가방</div>'+
    row('방어구 재활용',flag('reuse','쓰던 것 먼저'))+
    row('최소 내구',opts('durMin',[[0,'상관없음'],[30,'30% 이상'],[50,'50% 이상'],[70,'70% 이상'],[100,'새것만']]))+
    row('헬멧·방탄복 상한',grades('armMax',cls))+
    row('배낭·리그 상한',grades('bagMax',cls))+
    '<div class="sub" style="margin:10px 0 4px">회복·기타</div>'+
    row('챙기는 양',AUTO_LV.map(function(x,i){return chipHtml('autoOpt','lv',i,x.name,c.small===x.small&&c.mid===x.mid&&c.big===x.big&&c.mags===x.mags)}).join(''))+
    row('작은 회복 개수',num('small','작은 회복 개수'))+row('중간 회복 개수',num('mid','중간 회복 개수'))+row('큰 회복 개수',num('big','큰 회복 개수'))+
    row('같이 챙기기',AUTO_EXTRA.map(function(x){return flag(x[0],x[1])}).join(''))+
    '<div class="hint">설정을 바꾼 뒤 \'자동 선택\'을 누르면 적용됩니다. 총알값은 장전돼 있는 탄을 뺀 예비탄 기준입니다</div>';
  return foldBox('auto','자동 선택 설정',AUTO_GUN[c.gun]?AUTO_GUN[c.gun].split(' (')[0]:'',false,'#4fd1c5',b);
}
function sellBtn(it,mode){
  var p=mode==='all'?Math.round(itemValue(it)*SELL):unitSell(it),key=it.uid+':'+mode,conf=HUB.confirm===key;
  var lab=conf?'정말 판매?':(mode==='one'?'1개 판매 ':(it.n>1?'전체 판매 ':'판매 '))+'₩'+fmt(p);
  return '<button type="button" class="btn sm'+(conf?' primary':'')+'" data-act="sell" data-k="'+it.uid+'" data-v="'+mode+'">'+lab+'</button>';
}
/* v303: 다음 탐사 장비 — 구역별 접기/펼치기 (HUB.fd 에 상태 저장) */
function foldOpen(id,def){return HUB.fd&&HUB.fd[id]!==undefined?!!HUB.fd[id]:!!def}
function foldBox(id,title,cnt,def,col,body,clr){ /* v459: clr 가 있으면 제목 옆에 그 분류만 '전체 해제' (버튼 안에 버튼을 못 넣어 나란히 둔다) */
  var open=foldOpen(id,def);
  var head='<button type="button" class="grp" data-act="fold" data-k="'+esc2(id)+'" data-v="'+(def?1:0)+'" aria-expanded="'+open+'" style="--gc:'+col+';width:100%;box-sizing:border-box;cursor:pointer;background:none;border:0;border-bottom:1px solid #2b342a;text-align:left;font:inherit;color:inherit"><span style="width:14px;display:inline-block">'+(open?'▾':'▸')+'</span>'+title+'<span class="cnt">'+(cnt||'')+'</span></button>';
  if(clr)head='<div style="display:flex;align-items:center;gap:6px"><div style="flex:1;min-width:0">'+head+'</div><button type="button" class="btn sm" data-act="grpClr" data-k="'+esc2(clr)+'" style="flex:none">전체 해제</button></div>';
  return head+(open?body:'');
}
function renderStash(){
  fixLD();
  var lv=ldValue(),m0=MODES[SAVE.mode],h='<div class="sub" style="margin:0 0 6px">맵 선택</div><div class="maps">';
  Object.keys(MAPS).forEach(function(id){
    var mp=MAPS[id];
    h+='<button type="button" class="mode" data-act="map" data-v="'+id+'" aria-pressed="'+(SAVE.map===id)+'" style="--mc:'+mp.col+'"><b>'+mp.name+'</b><small>'+mp.desc+'</small><small style="color:#8e978a">'+Math.round(mp.W/12)+'m × '+Math.round(mp.H/12)+'m</small></button>';
  });
  h+='</div>'+casinoBar()+'<div class="sub" style="margin:0 0 6px">작전 모드</div><div class="modes">';
  Object.keys(MODES).forEach(function(id){
    var m=MODES[id],lock=lv<m.minVal;
    h+='<button type="button" class="mode'+(lock?' lock':'')+'" data-act="mode" data-v="'+id+'" aria-pressed="'+(SAVE.mode===id)+'" style="--mc:'+m.col+'"><b>'+m.name+'</b><small>'+m.desc+'</small><small style="color:'+(lock?'#e0533f':'#8e978a')+'">최소 장비 가치 ₩'+fmt(m.minVal)+'</small></button>';
  });
  h+='</div><div class="split">';
  var cap=ldCap(),used=ldUsed(),over=used>cap,lock0=lv<m0.minVal;
  /* 왼쪽: 다음 탐사 장비 */
  h+='<div class="pane"><h4>다음 탐사 장비<small>출격하면 보관함에서 반출</small></h4>';h+=typeof issBannerHtml==='function'?issBannerHtml():'';var hS0=h;h='<div class="rows" style="margin-bottom:8px">';
  SLOTS.forEach(function(s){
    var it=LD[s[0]]?stashFind(LD[s[0]]):null,inf=it?itemInfo(it):null;
    var dmg=!!(it&&it.k==='gear'&&it.max&&it.dur<it.max-0.01); /* v458: 닳은 장착 방어구는 여기서 바로 수리 */
    h+='<div class="sr slot" style="--rc:'+(it?RC[itemRar(it)]:'#2b342a')+'"><span class="t">'+s[1]+'</span><span class="n">'+(it?inf.name+'<small>'+rarTxt(it,itemRar(it))+' · '+(inf.det||inf.sub)+(dmg?' · <b style="color:#e8a33a">수리하면 최대 내구 −'+repairWearOf(it)+'</b>':'')+'</small>':'<small>비어 있음 · 오른쪽 창고에서 장착</small>')+'</span><span class="btns">'+(dmg?'<button type="button" class="btn sm primary" data-act="repG" data-k="'+it.uid+'"'+(SAVE.cash<repairCost(it)?' disabled title="현금 부족"':'')+'>수리 ₩'+fmt(repairCost(it))+'</button>':'')+(it?'<button type="button" class="btn sm" data-act="sel" data-k="'+s[0]+'" data-v="0">해제</button>':'')+'</span></div>';
  });
  h+='<div class="sr slot'+(LD.pick?' eq':'')+'" style="--rc:'+(LD.pick?RC[PICK_RECIPE.rar]:'#2b342a')+'"><span class="t">락픽</span><span class="n">'+(LD.pick?'락픽 '+LD.pick+'개':'락픽 미지참')+'<small>잠긴 문에 설치 후 10초 · 개당 가방 1칸 · 보유 '+stashPickCount()+'개</small></span><span class="btns"><button type="button" class="btn sm" data-act="loadPick" data-v="'+Math.max(0,(LD.pick|0)-1)+'"'+(!LD.pick?' disabled':'')+'>−1</button><button type="button" class="btn sm primary" data-act="loadPick" data-v="'+((LD.pick|0)+1)+'"'+((LD.pick|0)>=stashPickCount()?' disabled':'')+'>+1</button><button type="button" class="btn sm" data-act="loadPick" data-v="'+stashPickCount()+'"'+((LD.pick|0)>=stashPickCount()?' disabled':'')+'>전부</button></span></div>';
  TOOL_IDS.forEach(function(id){var t=TOOLS[id],n=ldToolCount(id),max=ldToolMax(id);
    h+='<div class="sr slot'+(n?' eq':'')+'" style="--rc:'+(n?RC[t.rar]:'#2b342a')+'"><span class="t">'+t.ico+'</span><span class="n">'+(n?t.name+' '+n+'개':t.name+' 미지참')+'<small>'+t.desc+' · 가방 1칸 · 보유 '+stashToolCount(id)+'개 (최대 '+t.max+'개 휴대)</small></span><span class="btns"><button type="button" class="btn sm" data-act="loadTool" data-k="'+id+'" data-v="'+(n-1)+'"'+(!n?' disabled':'')+'>−1</button><button type="button" class="btn sm primary" data-act="loadTool" data-k="'+id+'" data-v="'+(n+1)+'"'+(n>=max?' disabled':'')+'>+1</button></span></div>';
  });
  h+='</div>';
  var nEq=SLOTS.filter(function(s2){return LD[s2[0]]&&stashFind(LD[s2[0]])}).length+(LD.pick?1:0)+TOOL_IDS.filter(ldToolCount).length;
  h=hS0+foldBox('slots','장비 슬롯',nEq?'선택 '+nEq+'개':'',true,'#79b665',h,nEq?'gear':'');
  var need=neededCals(),hA0=h;h='';
  Object.keys(CAL).forEach(function(c){
    if(!need[c])return;
    var a=LD.ammo[c],cl='',qt='',any=false,k;
    for(k=1;k<=6;k++){var st=stashCount(c,k);if(st>0){any=true;cl+=chipHtml('ammoC',c,k,(isGL(c)?GL_GR[glC(k)]:ROMAN[k])+' ×'+st,a.c===k,RC[k])}}
    var buyH='<div class="ammorow"><span class="lb">'+CAL[c].name+' 탄 구매</span><div class="chips">';
    for(k=1;k<=6;k++)buyH+=chipHtml('ammoGrade','g',k,RN[k]+'급',HUB.ammoGrade===k);
    [1,3,10].forEach(function(m){var bp=shopPrice(ammoBuyItem(c,m));buyH+='<button type="button" class="btn sm primary" data-act="buyAmmo" data-k="'+c+'" data-v="'+m+'"'+(SAVE.cash<bp?' disabled':'')+'>+'+(ammoBundle(c)*m)+'발 ₩'+fmt(bp)+'</button>'});
    buyH+='</div></div>';
    if(!any){h+='<div class="ammorow"><span class="lb">'+CAL[c].name+' 총 탄약</span><div class="chips"><span style="color:var(--mute);font-size:12px;align-self:center">창고에 탄약 없음 · 아래에서 바로 구매</span></div></div>'+buyH;return}
    var av=stashCount(c,a.c);
    QTY[c].forEach(function(q){if(q<=av)qt+=chipHtml('ammoN',c,q,q+'발',a.n===q)});
    qt+='<input class="numin" type="number" inputmode="numeric" min="0" max="'+av+'" step="1" value="'+a.n+'" data-num="ammoN" data-k="'+c+'" title="직접 입력 (최대 '+av+')" aria-label="'+CAL[c].name+' 탄 수량 직접 입력"><span style="align-self:center;color:var(--mute);font-size:12px">발 직접 입력</span>';
    h+='<div class="ammorow"><span class="lb">'+CAL[c].name+' 총 탄약</span><div class="chips">'+cl+'</div><div class="chips">'+qt+'</div></div>'+buyH;
  });
  if(h){var nAm=0;Object.keys(need).forEach(function(c2){if(need[c2]&&LD.ammo[c2]&&LD.ammo[c2].n>0)nAm++});h=hA0+foldBox('ammo','탄약',nAm?'선택 '+nAm+'종':'',false,'#e8a33a',h)}else h=hA0;
  /* 소모품·투척·지뢰: 분류별로 묶고, 보유 없는 항목은 숨기고, 맨 위에 선택 요약 */
  function ldRow(name,desc,have,cur,inner,col){return '<div class="lr2'+(cur>0?' sel':'')+'" style="--gc:'+col+'"><div class="top"><span class="nm">'+name+(cur>0?' <b style="color:'+col+'">×'+cur+'</b>':'')+'</span><span class="ds">'+desc+' · 보유 '+have+'</span></div><div class="chips">'+inner+'</div></div>'}
  function ldGrp(name,sub,col,sel,body,clr){return foldBox('g:'+name,name+(sub?'<small>'+sub+'</small>':''),sel>0?'선택 '+sel+'개':'',false,col,body,sel>0?clr:'')}
  var gB={},gS={},hidN=0,pills='';
  MCAT.forEach(function(c){gB[c[0]]='';gS[c[0]]=0});
  MEDNAMES.forEach(function(m){
    var md=MEDS[m],st=stashMedCount(m),cur=LD.med[m]||0;
    if(st<=0&&cur<=0){hidN++;return}
    var ct=medCat(md),col=MCAT.filter(function(c){return c[0]===ct})[0][2],inner='';
    for(var q=0;q<=Math.min(MED_CAP[m],st);q++)inner+=chipHtml('med',m,q,q,cur===q);
    inner+='<input class="numin" type="number" inputmode="numeric" min="0" max="'+st+'" step="1" value="'+cur+'" data-num="med" data-k="'+m+'" title="직접 입력 (최대 '+st+')" aria-label="'+md.name+' 수량 직접 입력"><span style="align-self:center;color:var(--mute);font-size:12px">개 직접 입력</span>';
    gB[ct]+=ldRow(md.name,medDesc(md)+' · 별도 보관 '+MED_CAP[m]+'개',st,cur,inner,col);
    if(cur>0){gS[ct]+=cur;pills+='<span class="pill" style="--gc:'+col+'">'+md.name+' ×'+cur+'</span>'}
  });
  var medH='';
  MCAT.forEach(function(c){if(gB[c[0]])medH+=ldGrp(c[1],'',c[2],gS[c[0]],gB[c[0]],'med:'+c[0])});
  var thrIds=Object.keys(THR).filter(function(id){return stashThrCount(id)>0||(LD.tp[id]||0)>0}),thrH='',thrS=0;
  thrIds.forEach(function(id){
    var have=stashThrCount(id),cur=LD.tp[id]||0,mx=Math.min(have,THR_LD_MAX),inn='';
    for(var qt=0;qt<=Math.min(mx,10);qt++)inn+=chipHtml('thr',id,qt,qt,cur===qt);if(mx>10)inn+=chipHtml('thr',id,mx,'전부 '+mx,cur===mx);
    inn+='<input class="numin" type="number" inputmode="numeric" min="0" max="'+mx+'" step="1" value="'+cur+'" data-num="thr" data-k="'+id+'" title="직접 입력" aria-label="'+THR[id].name+' 수량 직접 입력">';
    thrH+=ldRow(THR[id].name,THR[id].desc,have,cur,inn,'#e8583f');
    if(cur>0){thrS+=cur;pills+='<span class="pill" style="--gc:#e8583f">'+THR[id].name+' ×'+cur+'</span>'}
  });
  if(thrH)medH+=ldGrp('투척류','보유 수량만큼 · 출격 후 Q 투척 / Z 선택','#e8583f',thrS,thrH,'thr');
  var smn=stashMineCount(),mpws=stashMinePws(),mineH='';
  if(smn>0||ldMineTotal()>0){
    mpws.forEach(function(pw){
      var have=stashMineBy(pw),cur=LD.mp[pw]||0,mx=Math.min(have,MINE_LD_MAX),inn='';
      for(var qm=0;qm<=Math.min(mx,10);qm++)inn+=chipHtml('mine',pw,qm,qm,cur===qm);if(mx>10)inn+=chipHtml('mine',pw,mx,'전부 '+mx,cur===mx);
      inn+='<input class="numin" type="number" inputmode="numeric" min="0" max="'+mx+'" step="1" value="'+cur+'" data-num="mine" data-k="'+pw+'" title="직접 입력" aria-label="'+mineLabel(pw)+' 수량 직접 입력"><span style="align-self:center;color:var(--mute);font-size:12px">개 직접 입력</span>';
      mineH+=ldRow(mineLabel(pw),'반경 '+mineBlast(pw)+' · 피해 '+mineDmg(pw),have,cur,inn,'#e8a33a');
      if(cur>0)pills+='<span class="pill" style="--gc:#e8a33a">'+mineLabel(pw)+' ×'+cur+'</span>';
    });
    medH+=ldGrp('대인지뢰','합계 '+ldMineTotal()+'개 · 출격 후 X 위력 선택 / G 설치','#e8a33a',ldMineTotal(),mineH,'mine');
  }
  h+='<div class="sub" style="margin:12px 0 4px">지참 요약</div><div class="sumbar">'+(pills||'<span class="none">선택한 소모품 없음</span>')+'</div>'+medH;
  if(hidN)h+='<div class="hint" style="margin-top:8px">보관함에 없는 소모품 '+hidN+'종은 숨겼습니다</div>';
  h+='<div class="capbar'+(over?' over':'')+'"><span>가방 슬롯</span><span>'+used+' / '+cap+(over?' · 초과':'')+'</span></div><div class="capline"><i style="width:'+Math.min(100,used/cap*100)+'%"></i></div>';
  h+='<div class="rowbar"><span>반입 장비 가치 ₩'+fmt(lv)+'</span><span style="color:'+(lock0?'#e0533f':'#79b665')+'">['+m0.name+'] 최소 ₩'+fmt(m0.minVal)+(lock0?' · 부족':'')+'</span></div>';
  h+='<div class="btns"><button type="button" class="btn sm" data-act="auto">설정대로 자동 선택</button><button type="button" class="btn sm" data-act="clear">모두 해제</button></div>'+autoCfgHtml();
  h+='<button class="btn primary" id="go" type="button" data-act="go"'+((over||lock0)?' disabled':'')+'>'+(SAVE.issue?'제식 세트로 출격 · ':'출격 · ')+m0.name+'</button>';
  h+=prRowHtml('pc');
  h+='</div>';
  /* 오른쪽: 창고 */
  var f=HUB.filt,cats=[['all','전체'],['gear','방어구'],['weapon','무기'],['ammo','탄약'],['med','의료'],['mine','지뢰·재료·투척'],['pick','도구'],['val','물품']];
  var list=SAVE.stash.filter(function(it){return f==='all'||it.k===f||(f==='weapon'&&it.k==='melee')||(f==='pick'&&it.k==='tool')||(f==='mine'&&(it.k==='part'||it.k==='mat'||it.k==='thr'))});
  list.sort(function(a,b){return itemRar(b)-itemRar(a)||itemValue(b)-itemValue(a)});
  var worth=0,vcnt=0;SAVE.stash.forEach(function(it){worth+=itemValue(it)*SELL;if(it.k==='val')vcnt++});
  h+='<div class="pane"><h4>창고<small>'+SAVE.stash.length+' / '+stashCap()+' · 판매가치 ₩'+fmt(worth)+'</small></h4>'+stashWarn();
  h+='<div class="chips" style="margin-bottom:8px">'+cats.map(function(c){return chipHtml('filt','f',c[0],c[1],f===c[0])}).join('')+'</div>';
  if(f==='weapon'){ /* v314: 총기 탭 맨 위 — 종류별 체크박스(여러 개 선택 가능, 아무것도 안 고르면 전체) */
    var wg=HUB.wg||{},wn=WGROUPS.filter(function(g){return wg[g[0]]}).length;
    h+='<div class="wgrow"><label><input type="checkbox" data-act="wg" data-v="all"'+(wn?'':' checked')+'> 전체</label>'+WGROUPS.map(function(g){return '<label><input type="checkbox" data-act="wg" data-v="'+g[0]+'"'+(wg[g[0]]?' checked':'')+'> '+g[1]+'</label>'}).join('')+'</div>';
  }
  h+='<div class="rowbar"><span>보관함 확장 +'+STASH_STEP+'칸 (현재 '+stashCap()+'칸)</span><button type="button" class="btn sm" data-act="expand"'+(SAVE.cash<expandPrice()?' disabled':'')+'>확장 ₩'+fmt(expandPrice())+'</button></div>';
  h+='<div class="rowbar"><span>장착·담기로 왼쪽에 챙기고, 현금화는 판매처에서</span><button type="button" class="btn sm" data-act="tab" data-v="sell">판매처로 이동 →</button></div>';
  h+='<div class="rowbar" style="gap:6px"><input id="stashQ" type="search" value="'+esc2(HUB.q||'')+'" placeholder="장비 검색 (이름·종류·등급 · 6 또는 Ⅵ)" autocomplete="off" aria-label="창고 검색" style="flex:1;min-width:0;box-sizing:border-box;padding:7px 10px;background:#141913;color:#d8dfcf;border:1px solid #2b342a;border-radius:6px;font:inherit;font-size:13px"></div>';
  h+='<div id="stashRows">'+stashRowsHtml()+'</div>';
  h+='</div></div>';
  return h;
}
/* v302: 창고 — 검색, 상점처럼 종류별 묶음, 같은 아이템은 한 줄로 묶고 눌러서 펼쳐 하나 고르기 */
var STASH_CATS=[['gear','방어구·배낭'],['rifle','소총'],['smg','기관단총'],['pistol','권총'],['shotgun','산탄총'],['sniper','저격총'],['lmg','기관총'],['gl','유탄발사기'],['bow','활'],['melee','근접무기'],['ammo','탄약'],['thr','투척'],['med','의료'],['mine','지뢰·설치물'],['mat','재료·부품'],['pick','도구'],['val','물품']];
var WGROUPS=[['rifle','소총'],['smg','기관단총'],['pistol','권총'],['shotgun','산탄총'],['sniper','저격총'],['lmg','기관총'],['gl','유탄발사기'],['bow','활'],['melee','근접무기']];
function esc2(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function stashCatId(it){
  switch(it.k){case 'gear':return 'gear';case 'weapon':return shopWeaponGroup(WEAP[it.w.id]);case 'melee':return 'melee';case 'ammo':return 'ammo';case 'thr':return 'thr';case 'med':return 'med';case 'mine':return 'mine';case 'part':case 'mat':return 'mat';case 'pick':case 'tool':return 'pick';default:return 'val'}
}
function gHash(t){var h=5381,i;for(i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return 'g'+(h>>>0).toString(36)}
function stashRowHtml(it,need,child){
      var inf=itemInfo(it),rar=itemRar(it),eq=isEquipped(it.uid),b='',tag='';
      if(it.k==='gear'||it.k==='weapon'||it.k==='melee'){
        b+=eq?'<button type="button" class="btn sm" data-act="unequip" data-k="'+it.uid+'">해제</button>':'<button type="button" class="btn sm primary" data-act="equip" data-k="'+it.uid+'">장착</button>';
        if(eq)tag=' · 출격 예정';
      }else if(it.k==='ammo'){
        var ca=LD.ammo[it.cal],q=(ca.c===it.c&&need[it.cal])?ca.n:0;
        b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">담기</button>';
        if(q)tag=' · 출격 '+q+'발';
      }else if(it.k==='mine'){
        b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">+1 담기</button>';
        var qmp=LD.mp[mkey(it)];if(qmp)tag=' · 출격 '+qmp+'개';
      }else if(it.k==='thr'){
        b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">+1 담기</button>';
        var qth=LD.tp[it.id];if(qth)tag=' · 출격 '+qth+'개';
      }else if(it.k==='med'){
        var q2=LD.med[it.id];
        b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">+1 담기</button>';
        if(q2)tag=' · 출격 '+q2+'개';
      }else if(it.k==='pick'){
        b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">+1 담기</button>';
        if(LD.pick){b+='<button type="button" class="btn sm" data-act="loadPick" data-v="0">해제</button>';tag=' · 출격 '+LD.pick+'개'}
      }else if(it.k==='tool'){
        var qt=ldToolCount(it.id);b+='<button type="button" class="btn sm primary" data-act="pack" data-k="'+it.uid+'">+1 담기</button>';
        if(qt){b+='<button type="button" class="btn sm" data-act="loadTool" data-k="'+it.id+'" data-v="0">해제</button>';tag=' · 출격 '+qt+'개'}
      }
      return '<div class="sr'+(tag?' eq':'')+'" data-uid="'+it.uid+'" style="--rc:'+RC[rar]+(child?';margin-left:16px;border-left:2px solid var(--rc)':'')+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+(it.n>1?' ×'+it.n:'')+'<small>'+rarTxt(it,rar)+' · '+(inf.det||inf.sub)+tag+'</small></span><span class="btns">'+b+'</span></div>';
}
function stashRowsHtml(){
  var f=HUB.filt,need=neededCals(),q=String(HUB.q||'').toLowerCase().split(/\s+/).filter(Boolean),catName={};
  STASH_CATS.forEach(function(c){catName[c[0]]=c[1]});
  var wgOn=HUB.wg&&WGROUPS.some(function(g){return HUB.wg[g[0]]})?HUB.wg:null;
  var list=SAVE.stash.filter(function(it){
    if(!(f==='all'||it.k===f||(f==='pick'&&it.k==='tool')||(f==='weapon'&&it.k==='melee')||(f==='mine'&&(it.k==='part'||it.k==='mat'||it.k==='thr'))))return false;
    if(f==='weapon'&&wgOn&&!wgOn[stashCatId(it)])return false;
    if(!q.length)return true;
    var inf=itemInfo(it),hay=(inf.name+' '+(inf.det||inf.sub||'')+' '+rarTxt(it,itemRar(it))+' '+catName[stashCatId(it)]).toLowerCase();
    return q.every(function(t){return srchHas(hay,t)});
  });
  list.sort(function(a,b){return itemRar(b)-itemRar(a)||itemValue(b)-itemValue(a)});
  if(!list.length)return '<div class="hint">'+(q.length?'검색 결과가 없습니다.':'비어 있습니다.')+'</div>';
  var cats={};
  list.forEach(function(it){var c=stashCatId(it),inf=itemInfo(it),key=it.k+'|'+inf.name+'|'+itemRar(it);(cats[c]=cats[c]||{o:[],m:{}});var g=cats[c].m[key];if(!g){g=cats[c].m[key]={key:key,it:[]};cats[c].o.push(g)}g.it.push(it)});
  if(!HUB.xg)HUB.xg={};
  var h='<div class="rows list">';
  STASH_CATS.forEach(function(c){
    var cc=cats[c[0]];if(!cc)return;
    var tot=0;cc.o.forEach(function(g){tot+=g.it.length});
    h+='<div class="grp" style="--gc:#8d9685;margin-top:8px">'+c[1]+'<span class="cnt">'+tot+'칸</span></div>';
    cc.o.forEach(function(g){
      if(g.it.length===1){h+=stashRowHtml(g.it[0],need,false);return}
      var it0=g.it[0],inf=itemInfo(it0),rar=itemRar(it0),id=gHash(g.key),open=!!HUB.xg[id],cnt=0,use=0;
      g.it.forEach(function(x){cnt+=(x.n>1?x.n:1);if(isEquipped(x.uid)||(x.k==='ammo'&&LD.ammo[x.cal]&&LD.ammo[x.cal].c===x.c&&need[x.cal]&&LD.ammo[x.cal].n)||(x.k==='mine'&&LD.mp[mkey(x)])||(x.k==='thr'&&LD.tp[x.id])||(x.k==='med'&&LD.med[x.id])||(x.k==='pick'&&LD.pick)||(x.k==='tool'&&ldToolCount(x.id)))use++});
      h+='<div class="sr'+(use?' eq':'')+'" data-gu="'+g.it.map(function(x){return x.uid}).join(',')+'" style="--rc:'+RC[rar]+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+' ×'+cnt+'<small>'+rarTxt(it0,rar)+' · '+g.it.length+'개 묶음'+(use?' · 출격 선택 포함':'')+'</small></span><span class="btns"><button type="button" class="btn sm" data-act="xg" data-k="'+id+'" aria-expanded="'+open+'">'+(open?'접기 ▴':'펼치기 ▾')+'</button></span></div>';
      if(open)g.it.forEach(function(x){h+=stashRowHtml(x,need,true)});
    });
  });
  return h+'</div>';
}
/* v73: 판매처 — 보관함과 분리된 매입 상인 */
var SFILT=[['all','전체'],['val','물품'],['gear','방어구'],['weapon','무기'],['ammo','탄약'],['med','의료'],['mine','지뢰·재료·투척'],['pick','도구']];
function sellMatch(it,f){return f==='all'||it.k===f||(f==='pick'&&it.k==='tool')||(f==='mine'&&(it.k==='part'||it.k==='mat'||it.k==='thr'||it.k==='mine'))}
function sellList(){
  var f=HUB.sfilt||'all';
  return SAVE.stash.filter(function(it){return sellMatch(it,f)}).sort(function(a,b){return itemValue(b)-itemValue(a)||itemRar(b)-itemRar(a)});
}
function sellPriceAll(it){return Math.round(itemValue(it)*SELL)}
function sellSelUids(){return Object.keys(HUB.sel).map(Number).filter(function(u){return !!stashFind(u)})}
function sellSelectAll(on){
  HUB.sel={};
  if(on)sellList().forEach(function(it){if(!isEquipped(it.uid))HUB.sel[it.uid]=1});
  HUB.confirm='';
}
function sellSelected(){
  var uids=sellSelUids();if(!uids.length)return;
  var tot=0;uids.forEach(function(u){tot+=sellPriceAll(stashFind(u))});
  if(HUB.confirm!=='sel'){HUB.confirm='sel';return}
  HUB.confirm='';
  uids.forEach(function(u){stashDel(u)});
  HUB.sel={};SAVE.cash+=tot;fixLD();persist();
  hubMsg('선택한 '+uids.length+'종 판매 +₩'+fmt(tot),'#79b665');
}
function renderSell(){
  Object.keys(HUB.sel).forEach(function(u){if(!stashFind(+u))delete HUB.sel[u]});
  var f=HUB.sfilt||'all',list=sellList(),uids=sellSelUids(),selTot=0,worth=0,vcnt=0,vtot=0;
  uids.forEach(function(u){selTot+=sellPriceAll(stashFind(u))});
  SAVE.stash.forEach(function(it){worth+=sellPriceAll(it);if(it.k==='val'){vcnt++;vtot+=sellPriceAll(it)}});
  var h='<div class="pane"><h4>판매처<small>암시장 매입상 · 시세의 '+Math.round(SELL*100)+'%로 매입</small></h4>';
  h+='<div class="hint" style="margin:0 0 8px">보관함 물건은 여기서만 팔 수 있습니다. 여러 개를 골라 한 번에 팔거나 줄마다 따로 팔 수 있어요. 출격 예정 장비는 일괄 선택에서 빠집니다.</div>';
  h+=stashWarn()+'<div class="rowbar"><span>보관함 '+SAVE.stash.length+' / '+stashCap()+' · 전체 매입가 ₩'+fmt(worth)+'</span><button type="button" class="btn sm" data-act="sellval"'+(vcnt?'':' disabled')+'>물품 전부 판매 ('+vcnt+') ₩'+fmt(vtot)+'</button></div>';
  h+='<div class="chips" style="margin-bottom:8px">'+SFILT.map(function(c){var n=SAVE.stash.filter(function(it){return sellMatch(it,c[0])}).length;return chipHtml('sfilt','f',c[0],c[1]+' '+n,f===c[0])}).join('')+'</div>';
  var conf=HUB.confirm==='sel';
  h+='<div class="rowbar"><span>선택 '+uids.length+'종 · ₩'+fmt(selTot)+'</span><span class="btns" style="margin:0"><button type="button" class="btn sm" data-act="sselAll" data-v="1"'+(list.length?'':' disabled')+'>이 분류 전체 선택</button><button type="button" class="btn sm" data-act="sselAll" data-v="0"'+(uids.length?'':' disabled')+'>선택 해제</button><button type="button" class="btn sm primary" data-act="sellSel"'+(uids.length?'':' disabled')+'>'+(conf?'정말 판매? ₩'+fmt(selTot):'선택 판매 ₩'+fmt(selTot))+'</button></span></div>';
  if(!list.length)h+='<div class="hint">팔 물건이 없습니다.</div>';
  else{
    h+='<div class="rows list">'+list.map(function(it){
      var inf=itemInfo(it),rar=itemRar(it),eq=isEquipped(it.uid),on=!!HUB.sel[it.uid];
      var b='<button type="button" class="btn sm'+(on?' primary':'')+'" data-act="ssel" data-k="'+it.uid+'" aria-pressed="'+on+'">'+(on?'✓ 선택됨':'선택')+'</button>';
      b+=(it.n>1?sellBtn(it,'one'):'')+sellBtn(it,'all');
      return '<div class="sr'+(on?' eq':'')+'" style="--rc:'+RC[rar]+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+(it.n>1?' ×'+it.n:'')+'<small>'+rarTxt(it,rar)+' · '+(inf.det||inf.sub)+(eq?' · <b style="color:#e8a33a">출격 예정</b>':'')+'</small></span><span class="btns">'+b+'</span></div>';
    }).join('')+'</div>';
  }
  h+='</div>';
  return h;
}
function renderShop(){
  var cats=[['gear','방어구·배낭'],['gun:rifle','소총'],['gun:smg','기관단총'],['gun:pistol','권총'],['gun:shotgun','산탄총'],['gun:sniper','저격총'],['gun:lmg','기관총'],['gun:gl','유탄발사기'],['gun:bow','활'],['melee','근접무기'],['ammo','탄약'],['thr','투척'],['med','의료']];
  var list=shopList(HUB.shop);
  var h='<div class="chips" style="margin-bottom:8px">'+cats.map(function(c){return chipHtml('shop','s',c[0],c[1],HUB.shop===c[0])}).join('')+'</div>';
  h+=stashWarn()+'<div class="rowbar"><span>보관함 '+SAVE.stash.length+' / '+stashCap()+'</span><span>구매가 시세 125% · 판매는 판매처(70%)</span></div>';
  if(HUB.shop==='ammo'){
    h+='<div class="hint" style="margin:0 0 8px">장착 무기 탄종이 맨 위에 표시됩니다. 탄종마다 한 줄에서 1~6급을 선택해 구매하세요.</div><div class="lrw"><span class="lb">탄 등급 선택</span><div class="chips">';
    for(var g=1;g<=6;g++)h+=chipHtml('ammoGrade','g',g,RN[g]+'급',HUB.ammoGrade===g);
    h+='</div></div>';
  }else h+='<div class="hint" style="margin:0 0 8px">무기 피해는 Ⅰ급 탄 기준이며 탄 등급이 오를수록 올라갑니다.</div>';
  h+='<div class="rows list">'+list.map(function(it,i){
    var inf=itemInfo(it),rar=itemRar(it),p=shopPrice(it),equipped=it.k==='ammo'&&it.cal===equippedCal();
    return '<div class="sr" style="--rc:'+RC[rar]+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+(it.n>1?' ×'+it.n:'')+'<small>'+rarTxt(it,rar)+' · '+(inf.det||inf.sub)+(equipped?' · 장착 무기 탄종':'')+'</small></span><span class="btns"><button type="button" class="btn sm primary" data-act="buy" data-k="'+i+'"'+(SAVE.cash<p?' disabled':'')+'>구매 ₩'+fmt(p)+'</button></span></div>';
  }).join('')+'</div>';
  return h;
}
/* ============ v322: 할인 상점 ============
   20분마다 바뀌는 유저별 상점. 저장의 dsSeed(유저마다 다른 난수 씨앗) + 20분 칸 번호로 같은 목록을 언제든 다시 만들 수 있어서,
   관리자가 다른 플레이어의 목록도 그대로 계산해서 볼 수 있다. 구매 현황은 SAVE.ds={slot,buys:[..]} 에 저장 (칸이 바뀌면 초기화).
   가격 = 정가(시세 125%)에서 DS_MIN% 이상 깎되, 바로 판매처에 되팔아도(70%) 이득이 나지 않는 선(= 판매가) 아래로는 내리지 않는다. */
var DS_JACKPOT=.03,DS_JACKPOT_OFF=.9,DS_MIN=5,DS_N=10,DS_PERIOD=20*60*1000,DS_REROLL=20000; /* 리롤: 같은 20분 칸 안에서 목록을 다시 뽑는다 (구매 횟수도 새로 시작) */
/* 방어구·배낭·리그(gear)와 총(weapon)이 주력, 맵 고유 재료(mat)는 낮은 확률 */
var DS_CATS=[['gear',36],['weapon',34],['melee',4],['ammo',6],['med',5],['thr',4],['mine',3],['mat',8]];
function dsMul(a,b){return Math.imul?Math.imul(a,b):(((a&0xffff)*b)+((((a>>>16)*b)&0xffff)<<16))|0}
function dsHash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=dsMul(h,16777619)}return h>>>0}
function dsRng(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;var t=dsMul(a^(a>>>15),a|1);t^=t+dsMul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function dsSlot(t){return Math.floor((t==null?Date.now():t)/DS_PERIOD)}
function dsLeft(){return DS_PERIOD-(Date.now()%DS_PERIOD)}
function dsClock(ms){var s=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(s/60);s%=60;return m+':'+(s<10?'0':'')+s}
function dsWhen(ts){var d=new Date(ts);return (d.getMonth()+1)+'/'+d.getDate()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)}
function dsPick(r,a){return a[Math.floor(r()*a.length)]}
/* 내 씨앗 — 없으면 만들어 곧바로 저장한다 (새로고침으로 목록을 다시 뽑지 못하게) */
function dsEnsure(){
  if(!(SAVE.dsSeed>0)){if(window.__noPersist)return 1;SAVE.dsSeed=1+Math.floor(Math.random()*2147483646);persist()}
  return SAVE.dsSeed;
}
/* 완전 무작위 물품 1개 + 쓰다 만 상태(내구도 닳은 방어구, 탄창이 덜 찬 총, 덜 남은 탄약, 손상된 바리케이드) */
function dsRoll(r){
  var tot=0,x,i,cat='gear',used=false,it=null,id;
  DS_CATS.forEach(function(c){tot+=c[1]});x=r()*tot;
  for(i=0;i<DS_CATS.length;i++){x-=DS_CATS[i][1];if(x<0){cat=DS_CATS[i][0];break}}
  if(cat==='gear'){
    var t=dsPick(r,['helmet','armor','pack','rig']),c=1+Math.floor(r()*6),g=mkGear(t,c);
    if(g.max&&r()<.45){
      used=true;g.dur=Math.max(1,Math.round(g.max*(.2+r()*.65)));
      if(r()<.35){g.max=Math.max(gearMinMax(t,c),Math.round(g.max*(.75+r()*.2)));g.dur=Math.min(g.dur,g.max)}
    }
    it=gearItem(t,g);
  }else if(cat==='weapon'){
    id=dsPick(r,weapIds());var wd=WEAP[id];
    it={k:'weapon',w:newW(id,1+Math.floor(r()*6)),r:wd.rar,n:1};
    if(!wd.free&&r()<.5){used=true;it.w.mag.n=Math.floor(r()*wd.mag)}
  }else if(cat==='melee'){
    it=meleeItem(dsPick(r,meleeIds()));
  }else if(cat==='ammo'){
    id=dsPick(r,Object.keys(CAL));var ac=1+Math.floor(r()*6);if(isGL(id))ac=glC(ac);
    var bn=ammoBundle(id)*(1+Math.floor(r()*3));
    if(r()<.35){used=true;bn=Math.max(1,Math.round(bn*(.3+r()*.5)))}
    it={k:'ammo',cal:id,c:ac,n:bn};
  }else if(cat==='med'){
    id=dsPick(r,MEDNAMES);it={k:'med',id:id,n:1+Math.floor(r()*Math.min(3,MEDS[id].stack))};
  }else if(cat==='thr'){
    it=thrItem(dsPick(r,Object.keys(THR)),1+Math.floor(r()*3));
  }else if(cat==='mat'){
    it=matItem(dsPick(r,Object.keys(MATS)),1+Math.floor(r()*4));
  }else{
    var ty=Math.floor(r()*(BARR_TY+1)),pw;
    if(ty===BARR_TY){pw=2+Math.floor(r()*9);used=pw<10}else pw=1+Math.floor(r()*MINE_PW_MAX);
    it=mineItem(1+Math.floor(r()*2),pw+100*ty);
  }
  return {it:it,used:used};
}
function dsOffer(r){
  var q=dsRoll(r),it=q.it,v=itemValue(it),base=shopPrice(it);
  var fl=Math.round(v*SELL);if((it.n||1)>1)fl=Math.max(fl,unitSell(it)*it.n); /* 바로 되팔 때 받는 돈 (낱개로 팔아도 이 값을 넘지 못함) */
  var lo=Math.ceil(fl/10)*10,hi=Math.floor(base*(1-DS_MIN/100)/10)*10;
  var roll=r(),stk=it.k==='ammo'||it.k==='med'||it.k==='thr'||it.k==='mat',mx=1+Math.floor(r()*(stk?3:2)),jp=r()<DS_JACKPOT; /* v343: 3% 확률 특가 */
  if(!(v>0)||!(hi>=lo))return null;
  var maxOff=1-lo/base,off=DS_MIN/100+roll*Math.max(0,maxOff-DS_MIN/100);
  var price=Math.min(hi,Math.max(lo,Math.round(base*(1-off)/10)*10));
  if(jp)price=Math.max(10,Math.round(base*(1-DS_JACKPOT_OFF)/10)*10); /* 특가는 되팔기 하한선도 무시하고 정가의 90% 할인 */
  return {it:it,used:q.used,base:base,price:price,off:Math.round((1-price/base)*100),max:mx,jp:jp};
}
/* v342: 같은 종류는 등급·수량이 달라도 한 목록에 한 번만 (배낭 2급과 5급이 같이 나오지 않는다) */
function dsKind(it){
  var k=it.k;
  if(k==='gear')return 'gear:'+it.t;
  if(k==='weapon')return 'weapon:'+(it.w&&it.w.id);
  if(k==='melee'||k==='med'||k==='thr'||k==='mat')return k+':'+it.id;
  if(k==='ammo')return 'ammo:'+it.cal;
  if(k==='mine')return 'mine:'+it.ty;
  return k+':'+itemInfo(it).name;
}
function dsGen(seed,slot,rr){
  var r=dsRng(dsHash(seed+':'+slot+(rr>0?':r'+rr:''))),out=[],seen={},tries=0;
  while(out.length<DS_N&&tries++<300){
    var o=dsOffer(r);if(!o)continue;
    var key=dsKind(o.it);
    if(seen[key])continue;seen[key]=1;out.push(o);
  }
  return out;
}
function dsRr(sv,slot){var d=sv&&sv.ds;return d&&d.slot===slot?(d.rr|0):0}
/* v354: 목록당 구매 횟수 제한은 없다 — 품절(상품별 재고)이 될 때까지 계속 살 수 있다 */
function dsBought(buys){var n=0;for(var i=0;i<buys.length;i++)n+=buys[i]|0;return n}
function dsBuys(sv,slot){var d=sv&&sv.ds;return d&&d.slot===slot&&Array.isArray(d.buys)?d.buys:[]}
function dsRowsHtml(offers,buys,live,slot){
  return offers.map(function(o,i){
    var it=o.it,inf=itemInfo(it),rar=itemRar(it),got=buys[i]|0,left=Math.max(0,o.max-got),b='';
    if(live)b='<button type="button" class="btn sm primary" data-act="dbuy" data-k="'+i+'" data-v="'+slot+'"'+(left<=0||SAVE.cash<o.price?' disabled':'')+'>'+(left<=0?'품절':'구매 ₩'+fmt(o.price))+'</button>';
    return '<div class="sr" style="--rc:'+RC[rar]+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+(it.n>1?' ×'+it.n:'')+'<small>'+rarTxt(it,rar)+' · '+(inf.det||inf.sub)+(o.jp?' · <b style="color:#ff7a59">🔥 특가</b>':'')+(o.used?' · <b style="color:#e8a33a">쓰다 만 물품</b>':'')+'</small><small><s style="opacity:.6">₩'+fmt(o.base)+'</s> → <b style="color:#79b665">₩'+fmt(o.price)+' (−'+o.off+'%)</b> · '+(live?'남은 구매 '+left:'구매 '+got)+' / '+o.max+'</small></span>'+(b?'<span class="btns">'+b+'</span>':'')+'</div>';
  }).join('');
}
function renderDShop(){
  var seed=dsEnsure(),slot=dsSlot(),rr=dsRr(SAVE,slot),offers=dsGen(seed,slot,rr),buys=dsBuys(SAVE,slot),conf=HUB.confirm==='dsr';HUB.dsSlot=slot;
  return stashWarn()+'<div class="rowbar"><span>보관함 '+SAVE.stash.length+' / '+stashCap()+'</span><span>다음 갱신까지 <b id="dsTimer" style="color:#e8a33a">'+dsClock(dsLeft())+'</b></span></div>'+
    '<div class="hint" style="margin:0 0 8px">20분마다 상품이 바뀌고, 플레이어마다 목록이 다릅니다. 정가(시세 125%)에서 '+DS_MIN+'% 이상 할인되며, 바로 판매처에 되팔아도(70%) 이득이 나지 않는 가격까지만 내려갑니다. 3% 확률로 정가의 90%가 할인되는 특가 상품이 섞여 있고(되팔기 하한선 무시), 쓰다 만 물품이 섞여 있을 수 있고, 상품마다 구매 횟수(재고)가 정해져 있어 품절될 때까지 살 수 있습니다.</div>'+
    '<div class="rowbar"><span>이번 칸 리롤 '+rr+'회 · 이번 목록 구매 <b>'+dsBought(buys)+'</b>번</span><button type="button" class="btn sm'+(conf?' primary':'')+'" data-act="dreroll" data-v="'+slot+'"'+(SAVE.cash<DS_REROLL?' disabled':'')+'>'+(conf?'정말 리롤? ':'목록 리롤 ')+'₩'+fmt(DS_REROLL)+'</button></div>'+
    '<div class="rows list">'+dsRowsHtml(offers,buys,true,slot)+'</div>';
}
function doDsBuy(i,slot){
  var cur=dsSlot();
  if(slot!==cur){hubMsg('할인 상점이 갱신되었습니다. 새 상품을 확인하세요','#e8a33a');return}
  HUB.confirm='';
  var o=dsGen(dsEnsure(),cur,dsRr(SAVE,cur))[i];if(!o)return;
  if(!SAVE.ds||SAVE.ds.slot!==cur||!Array.isArray(SAVE.ds.buys))SAVE.ds={slot:cur,buys:[],rr:0};
  while(SAVE.ds.buys.length<DS_N)SAVE.ds.buys.push(0);
  var got=SAVE.ds.buys[i]|0;
  if(got>=o.max){hubMsg('이 상품은 구매 횟수를 모두 사용했습니다','#e0533f');return}
  if(SAVE.cash<o.price){hubMsg('잔액이 부족합니다','#e0533f');return}
  var c=JSON.parse(JSON.stringify(o.it));
  if(!stashAdd(c)){hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return}
  SAVE.cash-=o.price;SAVE.ds.buys[i]=got+1;persist();
  hubMsg(itemInfo(o.it).name+' 할인 구매 −₩'+fmt(o.price)+' ('+(got+1)+'/'+o.max+')','#79b665');
}
function doDsReroll(slot){
  var cur=dsSlot();
  if(slot!==cur){HUB.confirm='';hubMsg('할인 상점이 갱신되었습니다. 새 상품을 확인하세요','#e8a33a');return}
  if(SAVE.cash<DS_REROLL){HUB.confirm='';hubMsg('잔액이 부족합니다','#e0533f');return}
  if(HUB.confirm!=='dsr'){HUB.confirm='dsr';return}
  HUB.confirm='';dsEnsure();
  var rr=dsRr(SAVE,cur)+1;
  var pv=SAVE.ds&&SAVE.ds.slot===cur?SAVE.ds:null,hist=((pv&&pv.hist)||[]).slice(); /* hist[j] = j번째 리롤 목록에서의 구매 횟수 (관리자가 지난 리롤까지 볼 수 있게 남긴다) */
  hist.push(((pv&&pv.buys)||[]).slice());
  SAVE.cash-=DS_REROLL;SAVE.ds={slot:cur,buys:[],rr:rr,hist:hist};persist();
  hubMsg('할인 상점 리롤 −₩'+fmt(DS_REROLL)+' (이번 칸 '+rr+'회)','#79b665');
}
/* 관리자: 모든 플레이어의 할인 상점 (보기 전용). rows=[{name,o(저장 객체),ts(저장 시각)}] */
var DSV=null;
function dsvHtml(){
  var slot=DSV.slot,h='<div class="vwhd"><b>할인 상점</b> <small>보기 전용</small><span class="cash">다음 갱신 <b data-dst>'+dsClock(dsLeft())+'</b></span><button type="button" class="btn sm" data-vwx="1">닫기</button></div>'+
    '<div class="hint" style="margin:0 0 8px">플레이어마다 다른 상품이 20분마다 바뀝니다. 구매 횟수는 그 플레이어의 저장이 서버에 올라온 시점 기준입니다.</div>';
  DSV.rows.forEach(function(p){
    var o=p.o,seed=o?+o.dsSeed:0,op=p.name===DSV.open?' open':'',box='<details'+op+' style="margin:0 0 8px;border:1px solid #2b342a;padding:6px 8px">';
    if(!(seed>0)){h+=box+'<summary style="cursor:pointer"><b>'+vwEsc(p.name)+'</b> <small style="color:#8d9685">할인 상점 정보 없음</small></summary><div class="hint">이 플레이어는 아직 새 버전으로 접속해 저장하지 않았습니다.</div></details>';return}
    var rr=dsRr(o,slot),hist=(o.ds&&o.ds.slot===slot&&Array.isArray(o.ds.hist))?o.ds.hist:[],n=0,m=0,body='';
    function sum(offers,buys){var a=0,b=0;offers.forEach(function(q,i){a+=buys[i]|0;b+=q.max});n+=a;m+=b;return a+' / '+b}
    for(var j=0;j<=rr;j++){ /* 이 칸에서 뽑은 모든 목록: 지난 리롤 + 지금 목록 */
      var of=dsGen(seed,slot,j),bu=j<rr?(Array.isArray(hist[j])?hist[j]:[]):dsBuys(o,slot),cur=j===rr;
      body+='<details'+(cur?' open':'')+' style="margin:6px 0"><summary style="cursor:pointer;color:'+(cur?'#e4e1d3':'#aab3a2')+'">'+(j===0?'처음 목록':'리롤 '+j+'회째')+(cur?' (지금)':'')+' · 구매 '+sum(of,bu)+'</summary><div class="rows" style="margin-top:4px">'+dsRowsHtml(of,bu,false,slot)+'</div></details>';
    }
    body+='<details style="margin:6px 0"><summary style="cursor:pointer;color:#8d9685">다음 리롤 미리 보기 (아직 뽑지 않음)</summary><div class="rows" style="margin-top:4px">'+dsRowsHtml(dsGen(seed,slot,rr+1),[],false,slot)+'</div></details>';
    h+=box+'<summary style="cursor:pointer"><b>'+vwEsc(p.name)+'</b> <small style="color:#8d9685">구매 '+n+' / '+m+(rr?' · 리롤 '+rr+'회':'')+(p.ts?' · 저장 '+dsWhen(p.ts):'')+'</small></summary>'+body+'</details>';
  });
  return h;
}
function dsvRender(){if(!DSV)return;DSV.slot=dsSlot();DSV.el.innerHTML='<div class="vwbody">'+dsvHtml()+'</div>'}
function dsvOpen(rows,openName){
  if(state!=='menu'){toast('메인 화면에서만 볼 수 있습니다','#e8a33a');return}
  var el=$('dsv');
  if(!el){
    el=document.createElement('div');el.id='dsv';el.className='vwr';el.hidden=true;document.body.appendChild(el);
    el.addEventListener('click',function(e){var t=e.target.closest('button');if(t&&t.dataset.vwx){DSV=null;el.hidden=true}});
    document.addEventListener('keydown',function(e){if(DSV&&e.code==='Escape'){DSV=null;el.hidden=true;e.stopPropagation()}},true);
  }
  DSV={rows:rows||[],open:openName||'',slot:dsSlot(),el:el};el.hidden=false;el.scrollTop=0;dsvRender();
}
/* 1초마다: 남은 시간 표시, 20분 칸이 바뀌면 화면 갱신 */
setInterval(function(){
  try{
    if(DSV&&DSV.el&&!DSV.el.hidden){
      if(DSV.slot!==dsSlot())dsvRender();
      else{var tt=DSV.el.querySelector('[data-dst]');if(tt)tt.textContent=dsClock(dsLeft())}
    }
    if(state==='menu'&&HUB.tab==='dshop'){
      var te=$('dsTimer');if(!te)return;
      if(HUB.dsSlot!==dsSlot())renderHub();else te.textContent=dsClock(dsLeft());
    }
  }catch(e){}
},1000);
function doCraft(cnt){
  var pw=HUB.cpw||MINE_PW_BASE,need=pw*cnt,have=stashPartCount();
  if(have<need){hubMsg('부품이 부족합니다 (필요 '+need+' · 보유 '+have+')','#e0533f');return}
  stashTakePart(need);
  if(!stashAdd(mineItem(cnt,pw))){
    var back=partItem(need);back.uid=nid();SAVE.stash.push(back);
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg('위력 '+pw+' 대인지뢰 ×'+cnt+' 제작 (부품 −'+need+')','#79b665');
}
function doCraftMax(){
  var pw=HUB.cpw||MINE_PW_BASE,parts=stashPartCount(),cnt=Math.floor(parts/pw),rem=parts-cnt*pw;
  function giveBack(n){var b=partItem(n);if(!stashAdd(b)){b.uid=nid();SAVE.stash.push(b)}}
  if(cnt<1){hubMsg('부품이 부족합니다 (필요 '+pw+' · 보유 '+parts+')','#e0533f');return}
  stashTakePart(cnt*pw);
  if(!stashAdd(mineItem(cnt,pw))){giveBack(cnt*pw);hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return}
  var msg='위력 '+pw+' 대인지뢰 ×'+cnt+' 제작';
  if(rem>0){
    stashTakePart(rem);
    if(stashAdd(mineItem(1,rem)))msg+=' + 남은 부품으로 위력 '+rem+' ×1';
    else{giveBack(rem);msg+=' (남은 부품 '+rem+'개는 보관함이 가득 차 유지)'}
  }
  persist();hubMsg(msg+' (부품 전부 사용)','#79b665');
}
function doCraftSpecial(ty,q){
  var id=MTY[ty],pw=HUB.cpw||MINE_PW_BASE;if(!id||!(q>0))return;
  var hb=stashMineBy(pw),ht=stashThrCount(id);
  if(hb<q||ht<q){hubMsg('재료가 부족합니다 (위력 '+pw+' 대인지뢰 '+q+'개 · '+THR[id].name+' '+q+'개 필요 · 보유 '+hb+' / '+ht+')','#e0533f');return}
  var tk=stashTakeMine((function(o){o[pw]=q;return o})({}));stashTakeThr(id,q);
  if(!stashAdd(mineItem(q,pw+100*ty))){
    var b1=mineItem(q,pw),b2=thrItem(id,q);
    if(!stashAdd(b1)){b1.uid=nid();SAVE.stash.push(b1)}if(!stashAdd(b2)){b2.uid=nid();SAVE.stash.push(b2)}
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg(mineLabel(pw+100*ty)+' ×'+q+' 조합 (위력 '+pw+' 지뢰 + '+THR[id].name+' 각 '+q+')','#79b665');
}
function doUnmake(uid,mode){
  var it=stashFind(uid);if(!it||it.k!=='mine')return;
  if(it.ty===BARR_TY){hubMsg('바리케이드는 분해할 수 없습니다 (수리하거나 판매하세요)','#e8a33a');return}
  if(it.ty){
    var c0=mode==='all'?it.n:1,t0=it.ty,pw0=it.pw||MINE_PW_BASE;
    it.n-=c0;if(it.n<=0)stashDel(uid);
    var r1=mineItem(c0,pw0),r2=thrItem(MTY[t0],c0);
    if(!stashAdd(r1)){r1.uid=nid();SAVE.stash.push(r1)}if(!stashAdd(r2)){r2.uid=nid();SAVE.stash.push(r2)}
    persist();hubMsg(MTY_NAME[t0]+' ×'+c0+' 분해 → 위력 '+pw0+' 대인지뢰 + '+THR[MTY[t0]].name+' 각 '+c0,'#79b665');return;
  }
  var pw=it.pw||MINE_PW_BASE,cnt=mode==='all'?it.n:1,parts=pw*cnt,had=it.n;
  it.n-=cnt;if(it.n<=0)stashDel(uid);
  if(!stashAdd(partItem(parts))){
    if(it.n<=0)stashAdd(it);else it.n=had;
    hubMsg('보관함이 가득 차 분해할 수 없습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg('위력 '+pw+' 지뢰 ×'+cnt+' 분해 → 부품 +'+parts,'#79b665');
}
function craftMedHtml(){
  var th0='<div class="sub" style="margin:14px 0 6px">특수 장비 제작</div><div class="rows">';
  TOOL_IDS.forEach(function(id){var t=TOOLS[id],have=toolMatHave(id),mx=Math.floor(have/t.n);
    th0+='<div class="sr" style="--rc:'+RC[t.rar]+'"><span class="t">'+t.ico+'</span><span class="n">'+t.name+'<small>'+t.desc+'</small><small>'+toolMatName(id)+' ×'+t.n+' (보유 '+have+' · '+MATS[t.mat].src+' 전용'+') · 완성품 '+stashToolCount(id)+'개</small></span><span class="btns"><button type="button" class="btn sm primary" data-act="craftTool" data-k="'+id+'" data-v="1"'+(mx<1?' disabled':'')+'>제작</button><button type="button" class="btn sm primary" data-act="craftTool" data-k="'+id+'" data-v="'+mx+'"'+(mx<1?' disabled':'')+'>최대 ×'+mx+'</button></span></div>';
  });
  th0+='</div>';
  var ph=stashMatCount(PICK_RECIPE.mat),h='<div class="sub" style="margin:14px 0 6px">락픽 제작 · 잠긴 보안문에 설치하면 10초 뒤 개방</div><div class="rows"><div class="sr" style="--rc:'+RC[PICK_RECIPE.rar]+'"><span class="t">락픽</span><span class="n">락픽<small>설치 후 10초 · 잠긴 보안문 개방</small><small>'+MATS[PICK_RECIPE.mat].name+' ×'+PICK_RECIPE.n+' (보유 '+ph+' · '+MATS[PICK_RECIPE.mat].src+' 전용)</small></span><span class="btns"><button type="button" class="btn sm primary" data-act="craftPick" data-v="1"'+(ph<PICK_RECIPE.n?' disabled':'')+'>제작</button><button type="button" class="btn sm primary" data-act="craftPick" data-v="'+Math.floor(ph/PICK_RECIPE.n)+'"'+(ph<PICK_RECIPE.n?' disabled':'')+'>최대 ×'+Math.floor(ph/PICK_RECIPE.n)+'</button></span></div></div><div class="sub" style="margin:14px 0 6px">소모품 제작 · 맵 고유 재료로 만드는 범용 소모품 (어느 맵에서나 사용)</div><div class="rows">';
  CRAFTS.slice().sort(function(a,b){return (stashMatCount(b.mat)>=b.n?1:0)-(stashMatCount(a.mat)>=a.n?1:0)}).forEach(function(c){
    var md=MEDS[c.id],mt=MATS[c.mat],have=stashMatCount(c.mat);
    h+='<div class="sr" style="--rc:'+RC[md.rar]+'"><span class="t">의료</span><span class="n">'+md.name+'<small>'+medDesc(md)+'</small><small>'+mt.name+' ×'+c.n+' (보유 '+have+' · '+mt.src+' 전용)</small></span><span class="btns">';
    [1,5].forEach(function(q){h+='<button type="button" class="btn sm primary" data-act="craftM" data-k="'+c.id+'" data-v="'+q+'"'+(have<c.n*q?' disabled':'')+'>×'+q+'</button>'});
    var mxm=Math.floor(have/c.n);h+='<button type="button" class="btn sm primary" data-act="craftM" data-k="'+c.id+'" data-v="'+mxm+'"'+(mxm<1?' disabled':'')+'>최대 ×'+mxm+'</button>';
    h+='</span></div>';
  });
  h+='</div>'+barrHubHtml()+'<div class="sub" style="margin:14px 0 6px">투척류 제작 · Q 로 던져 쓰는 범용 투척 장비</div><div class="rows">';
  CRAFT_THR.slice().sort(function(a,b){return (stashMatCount(THR[b].mat)>=THR[b].n?1:0)-(stashMatCount(THR[a].mat)>=THR[a].n?1:0)}).forEach(function(id){
    var t=THR[id],mt=MATS[t.mat],have=stashMatCount(t.mat);
    h+='<div class="sr" style="--rc:'+RC[t.rar]+'"><span class="t">투척</span><span class="n">'+t.name+'<small>'+t.desc+'</small><small>'+mt.name+' ×'+t.n+' (보유 '+have+' · '+mt.src+' 전용)</small></span><span class="btns">';
    [1,3].forEach(function(q){h+='<button type="button" class="btn sm primary" data-act="craftT" data-k="'+id+'" data-v="'+q+'"'+(have<t.n*q?' disabled':'')+'>×'+q+'</button>'});
    var mxt=Math.floor(have/t.n);h+='<button type="button" class="btn sm primary" data-act="craftT" data-k="'+id+'" data-v="'+mxt+'"'+(mxt<1?' disabled':'')+'>최대 ×'+mxt+'</button>';
    h+='</span></div>';
  });
  return th0+h+'</div><div class="hint">재료는 해당 맵에서만 나옵니다 (화학 공단: 촉매 앰풀 · 방사능 폐광: 우라늄 광석 · 설원 기지: 서리 결정 · 교도소 폭동: 락픽 부품 · 병원: 의료 약품 앰풀·드론 모듈 · 항구 야간: 컨테이너 봉인 · 백병전 구역: 단련 칼날 · 구조 작전지: 구조대 보급품 · 지하 연구소: 연구 샘플 · 은행 강도: 금괴 조각 · 군 보안 시설: 암호 키 조각 · 외곽 부지: 신호 화약 · 국경 검문소: 검문 인장 · 폐허 도심: 철근 다발 · 공단: 정제 강철 · 사막 기지: 사막 약초 · 황무지: 황무지 유물 파편 · 카지노 호텔: 금장 칩). 귀환해야 보관함에 반입되며, 만든 소모품은 분해해 재료로 되돌릴 수 있습니다.</div>';
}
function doCraftTool(id,q){
  var t=TOOLS[id];if(!t)return;q=Math.max(1,Math.floor(q)||1);var need=t.n*q;
  if(toolMatHave(id)<need){hubMsg('재료가 부족합니다 ('+toolMatName(id)+' '+need+'개 필요)','#e0533f');return}
  var before=JSON.stringify(SAVE.stash);
  stashTakeMat(t.mat,need);
  if(!stashAdd(toolItem(id,q))){SAVE.stash=JSON.parse(before);hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return}
  persist();hubMsg(t.name+' ×'+q+' 제작 ('+toolMatName(id)+' −'+need+')','#79b665');
}
function doCraftMed(id,q){
  var c=CRAFTS.filter(function(x){return x.id===id})[0];if(!c||!(q>0))return;
  var need=c.n*q,have=stashMatCount(c.mat);
  if(have<need){hubMsg('재료가 부족합니다 ('+MATS[c.mat].name+' '+need+'개 필요 · 보유 '+have+')','#e0533f');return}
  stashTakeMat(c.mat,need);
  if(!stashAdd({k:'med',id:id,n:q})){
    var back=matItem(c.mat,need);if(!stashAdd(back)){back.uid=nid();SAVE.stash.push(back)}
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg(MEDS[id].name+' ×'+q+' 제작 ('+MATS[c.mat].name+' −'+need+')','#79b665');
}
function doCraftPick(q){
  q=Math.max(1,Math.floor(q)||1);var need=PICK_RECIPE.n*q;
  if(stashMatCount(PICK_RECIPE.mat)<need){hubMsg('락픽 부품이 부족합니다','#e0533f');return}
  stashTakeMat(PICK_RECIPE.mat,need);
  if(!stashAdd({k:'pick',n:q,r:PICK_RECIPE.rar,v:PICK_RECIPE.val})){
    var back=matItem(PICK_RECIPE.mat,need);if(!stashAdd(back)){back.uid=nid();SAVE.stash.push(back)}
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg('락픽 ×'+q+' 제작 완료 · 출격 준비에서 원하는 만큼 담을 수 있습니다','#79b665');
}
function doCraftBarr(q){
  if(!(q>0))return;
  var need=BARR_CRAFT_N*q,have=stashMatCount(BARR_MATERIAL);
  if(have<need){hubMsg('재료가 부족합니다 ('+MATS[BARR_MATERIAL].name+' '+need+'개 필요 · 보유 '+have+')','#e0533f');return}
  stashTakeMat(BARR_MATERIAL,need);
  if(!stashAdd(mineItem(q,10+100*BARR_TY))){
    var back=matItem(BARR_MATERIAL,need);if(!stashAdd(back)){back.uid=nid();SAVE.stash.push(back)}
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg('접이식 바리케이드 ×'+q+' 제작 ('+MATS[BARR_MATERIAL].name+' −'+need+')','#79b665');
}
/* v306: 수리소 — 방어구(헬멧·방탄복) 내구도 수리. 복구되는 가치의 40%를 받고(판매가 70%보다 비싸 되팔이 이득이 안 됨) 전부 복구 */
function repairList(){return SAVE.stash.filter(function(it){return it.k==='gear'&&it.max&&it.dur<it.max-0.01}).sort(function(a,b){return itemRar(b)-itemRar(a)||(a.dur/a.max)-(b.dur/b.max)})}
function repairWearOf(it){var fl=gearMinMax(it.t,it.c);if(it.max<=fl)return 0;return Math.min(it.max-fl,Math.max(1,Math.round((it.max-it.dur)*REP_WEAR)))}
function repairCost(it){var miss=1-it.dur/it.max;return Math.max(10,Math.round(GEAR[it.t].val[it.c]*Math.min(1,it.max/GEAR[it.t].max[it.c])*miss*0.4/10)*10)}
function repairApply(it){var w=repairWearOf(it);it.max-=w;it.dur=it.max;return w}
function doRepairGear(uid){
  var it=stashFind(uid);if(!it||it.k!=='gear'||!it.max||it.dur>=it.max-0.01)return;
  var p=repairCost(it);
  if(SAVE.cash<p){hubMsg('현금이 부족합니다 (₩'+fmt(p)+' 필요)','#e0533f');return}
  SAVE.cash-=p;var w1=repairApply(it);persist();hubMsg(itemInfo(it).name+' 수리 완료 → 내구 '+it.max+'/'+it.max+(w1?' (최대 −'+w1+')':'')+' −₩'+fmt(p),'#79b665');
}
function doRepairAll(){
  var l=repairList(),tot=0,n=0;
  l.forEach(function(it){tot+=repairCost(it)});
  if(!l.length)return;
  if(SAVE.cash<tot){
    /* 돈이 모자라면 비싼 것부터가 아니라 등급 높은 순서대로 가능한 만큼 */
    l.forEach(function(it){var p=repairCost(it);if(SAVE.cash>=p){SAVE.cash-=p;repairApply(it);n++}});
    if(!n){hubMsg('현금이 부족합니다','#e0533f');return}
    persist();hubMsg('현금이 모자라 '+n+'개만 수리했습니다','#e8a33a');return;
  }
  SAVE.cash-=tot;l.forEach(function(it){repairApply(it)});persist();hubMsg('방어구 '+l.length+'개 전부 수리 −₩'+fmt(tot),'#79b665');
}
function renderRepair(){
  var l=repairList(),tot=0,all=SAVE.stash.filter(function(it){return it.k==='gear'&&it.max}).length;
  l.forEach(function(it){tot+=repairCost(it)});
  var h='<div class="pane"><h4>수리소<small>방어구 내구도 수리 · 복구되는 가치의 40%</small></h4>';
  h+='<div class="hint" style="margin:0 0 8px">출격에서 닳은 방어구(헬멧·방탄복)를 내구 100%로 되돌립니다. 대신 수리할 때마다 최대 내구도가 복구한 만큼의 10% 줄어들고(기본 최대치의 30%까지), 줄어든 만큼 장비 가치도 내려갑니다. 배낭과 체스트 리그는 내구가 없어 수리할 필요가 없습니다. 출격 중 수리 키트도 똑같이 적용됩니다.</div>';
  h+='<div class="rowbar"><span>수리 필요 '+l.length+'개 / 보유 방어구 '+all+'개 · 총 ₩'+fmt(tot)+'</span><button type="button" class="btn sm primary" data-act="repAll"'+(l.length?'':' disabled')+(SAVE.cash<tot&&l.length?' title="현금이 모자라면 가능한 만큼만 수리"':'')+'>전부 수리 ₩'+fmt(tot)+'</button></div>';
  if(!l.length)h+='<div class="hint">수리할 방어구가 없습니다.</div>';
  else h+='<div class="rows list">'+l.map(function(it){
    var inf=itemInfo(it),rar=itemRar(it),p=repairCost(it),pc=Math.round(it.dur/it.max*100),eq=isEquipped(it.uid);
    return '<div class="sr" style="--rc:'+RC[rar]+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+'<small>'+rarTxt(it,rar)+' · 내구 '+Math.ceil(it.dur)+'/'+it.max+' ('+pc+'%) · 수리 시 최대 −'+repairWearOf(it)+(it.max<GEAR[it.t].max[it.c]?' · 기본 '+GEAR[it.t].max[it.c]:'')+(eq?' · <b style="color:#e8a33a">출격 예정</b>':'')+'</small><span style="display:block;height:4px;margin-top:4px;background:#2b342a;border-radius:2px"><i style="display:block;height:100%;width:'+pc+'%;background:'+(pc<30?'#e0533f':pc<60?'#e8a33a':'#79b665')+';border-radius:2px"></i></span></span><span class="btns"><button type="button" class="btn sm primary" data-act="repG" data-k="'+it.uid+'"'+(SAVE.cash<p?' disabled':'')+'>수리 ₩'+fmt(p)+'</button></span></div>';
  }).join('')+'</div>';
  return h+'</div>';
}
function doRepairBarr(uid,how){
  var it=stashFind(uid);if(!it||it.k!=='mine'||it.ty!==BARR_TY)return;
  var pw=it.pw||1;if(pw>=10)return;
  var cost=(10-pw)*BARR_FIX_PER;
  if(how==='mat'){
    if(stashMatCount(BARR_MATERIAL)<1){hubMsg('수리 재료가 부족합니다 ('+MATS[BARR_MATERIAL].name+' 1개 필요)','#e0533f');return}
    stashTakeMat(BARR_MATERIAL,1);
  }else{
    if(SAVE.cash<cost){hubMsg('현금이 부족합니다 (₩'+fmt(cost)+' 필요)','#e0533f');return}
    SAVE.cash-=cost;
  }
  it.n--;if(it.n<=0)stashDel(uid);
  var nw=mineItem(1,10+100*BARR_TY);
  if(!stashAdd(nw)){nw.uid=nid();SAVE.stash.push(nw)}
  persist();hubMsg('바리케이드 수리 완료 → 내구 10/10 ('+(how==='mat'?MATS[BARR_MATERIAL].name+' −1':'₩'+fmt(cost))+')','#79b665');
}
function barrHubHtml(){
  var have=stashMatCount(BARR_MATERIAL),h='<div class="sub" style="margin:14px 0 6px">접이식 바리케이드 · G 로 설치(지뢰와 같은 슬롯, X 로 선택) · 총알(내 것 포함)을 막는 철판 · E 로 회수</div><div class="rows">';
  h+='<div class="sr" style="--rc:'+RC[3]+'"><span class="t">엄폐</span><span class="n">접이식 바리케이드<small>설치 '+BARR_ARM+'초 뒤 펴짐 · 내구 10 · 폭발에 2배 피해</small><small>'+MATS[BARR_MATERIAL].name+' ×'+BARR_CRAFT_N+' (보유 '+have+' · '+MATS[BARR_MATERIAL].src+')</small></span><span class="btns">';
  [1,3].forEach(function(q){h+='<button type="button" class="btn sm primary" data-act="craftB" data-k="b" data-v="'+q+'"'+(have<BARR_CRAFT_N*q?' disabled':'')+'>×'+q+'</button>'});
  var mxb=Math.floor(have/BARR_CRAFT_N);h+='<button type="button" class="btn sm primary" data-act="craftB" data-k="b" data-v="'+mxb+'"'+(mxb<1?' disabled':'')+'>최대 ×'+mxb+'</button></span></div>';
  SAVE.stash.filter(function(it){return it.k==='mine'&&it.ty===BARR_TY&&(it.pw||1)<10}).forEach(function(it){
    var cost=((10-(it.pw||1)))*BARR_FIX_PER;
    h+='<div class="sr" style="--rc:'+RC[2]+'"><span class="t">수리</span><span class="n">'+mineLabel(mkey(it))+' ×'+it.n+'<small>1개 수리 → 내구 10/10 · ₩'+fmt(cost)+' 또는 '+MATS[BARR_MATERIAL].name+' ×1</small></span><span class="btns"><button type="button" class="btn sm primary" data-act="repB" data-k="'+it.uid+'" data-v="cash"'+(SAVE.cash<cost?' disabled':'')+'>₩'+fmt(cost)+'</button><button type="button" class="btn sm" data-act="repB" data-k="'+it.uid+'" data-v="mat"'+(have<1?' disabled':'')+'>'+MATS[BARR_MATERIAL].name+' ×1</button></span></div>';
  });
  return h+'</div>';
}
function doCraftThr(id,q){
  var t=THR[id];if(!t||!(q>0))return;
  var need=t.n*q,have=stashMatCount(t.mat);
  if(have<need){hubMsg('재료가 부족합니다 ('+MATS[t.mat].name+' '+need+'개 필요 · 보유 '+have+')','#e0533f');return}
  stashTakeMat(t.mat,need);
  if(!stashAdd(thrItem(id,q))){
    var back=matItem(t.mat,need);if(!stashAdd(back)){back.uid=nid();SAVE.stash.push(back)}
    hubMsg('보관함이 가득 찼습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg(t.name+' ×'+q+' 제작 ('+MATS[t.mat].name+' −'+need+')','#79b665');
}
function doUnmakeThr(uid,mode){
  var it=stashFind(uid);if(!it||it.k!=='thr')return;
  var t=THR[it.id],cnt=mode==='all'?it.n:1,had=it.n,got=t.n*cnt;
  it.n-=cnt;if(it.n<=0)stashDel(uid);
  if(!stashAdd(matItem(t.mat,got))){
    if(it.n<=0)stashAdd(it);else it.n=had;
    hubMsg('보관함이 가득 차 분해할 수 없습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg(t.name+' ×'+cnt+' 분해 → '+MATS[t.mat].name+' +'+got,'#79b665');
}
function doUnmakeMed(uid,mode){
  var it=stashFind(uid);if(!it||it.k!=='med')return;
  var c=CRAFTS.filter(function(x){return x.id===it.id})[0];if(!c)return;
  var cnt=mode==='all'?it.n:1,had=it.n,got=c.n*cnt;
  it.n-=cnt;if(it.n<=0)stashDel(uid);
  var mi=matItem(c.mat,got);
  if(!stashAdd(mi)){
    if(it.n<=0)stashAdd(it);else it.n=had;
    hubMsg('보관함이 가득 차 분해할 수 없습니다. 판매처에서 물품을 판매하세요','#e0533f');return;
  }
  persist();hubMsg(MEDS[c.id].name+' ×'+cnt+' 분해 → '+MATS[c.mat].name+' +'+got,'#79b665');
}
function renderCraft(){
  var pw=HUB.cpw||MINE_PW_BASE,parts=stashPartCount(),h='<div class="split"><div class="pane"><h4>제작소<small>부품 n개 ↔ 위력 n 지뢰 1개 (분해 시 전량 환원)</small></h4>';
  h+='<div class="hint" style="margin:0 0 8px">지뢰를 해체할 때마다 부품 '+DEFUSE_PARTS[0]+'~'+DEFUSE_PARTS[1]+'개를 얻습니다(레이드 중 가방에 담김 · 귀환해야 반입). 위력이 높을수록 폭발 반경과 피해가 커집니다.</div>';
  h+='<div class="sub" style="margin:0 0 6px">위력 선택</div><div class="chips" style="margin-bottom:10px">';
  for(var i=1;i<=MINE_PW_MAX;i++)h+=chipHtml('cpw','p',i,i,pw===i);
  h+='</div><div class="sum"><span>소요 부품</span><b>'+pw+'개</b><span>보유 부품</span><b>'+parts+'개</b><span>폭발 반경</span><b>'+mineBlast(pw)+' ('+Math.round(mineBlast(pw)/12)+'m)</b><span>스캐브 중심 피해</span><b>'+mineDmg(pw)+'</b><span>플레이어 중심 피해(오폭)</span><b>'+mineSelf(pw)+'</b><span>가치</span><b>₩'+fmt(mineVal(pw))+'</b></div>';
  h+='<div class="btns">';
  [1,5,10].forEach(function(c){h+='<button type="button" class="btn primary" data-act="craft" data-k="'+c+'"'+(parts<pw*c?' disabled':'')+'>제작 ×'+c+' (부품 '+pw*c+')</button>'});
  var mxc=Math.floor(parts/pw),mxr=parts-mxc*pw;
  h+='<button type="button" class="btn primary" data-act="craftMax"'+(mxc<1?' disabled':'')+'>최대 제작 · 부품 전부 사용 (위력 '+pw+' ×'+mxc+(mxr>0?' + 위력 '+mxr+' ×1':'')+')</button>';
  h+='</div><div class="sub" style="margin:14px 0 6px">특수 지뢰 조합 · 위력 '+pw+' 대인지뢰 1 + 투척류 1 → 특수 지뢰 1 (폭발 피해 '+Math.round(MTY_DMG*100)+'%, 대신 투척 효과가 함께 발동 · 위력은 위 선택값)</div><div class="rows">';
  var craftTypes=[];for(var ty=1;ty<MTY.length;ty++)craftTypes.push(ty);
  craftTypes.sort(function(a,b){var ca=stashMineBy(pw)>=1&&stashThrCount(MTY[a])>=1,cb=stashMineBy(pw)>=1&&stashThrCount(MTY[b])>=1;return (cb?1:0)-(ca?1:0)}).forEach(function(ty){
    var tid=MTY[ty],tt=THR[tid],hb=stashMineBy(pw),ht=stashThrCount(tid),sk=pw+100*ty;
    h+='<div class="sr" style="--rc:'+RC[mineItem(1,sk).r]+'"><span class="t">'+(ty===C4_TY?'드론':'지뢰')+'</span><span class="n">'+mineLabel(sk)+'<small>'+(ty===C4_TY?'G 로 전개하면 마우스를 따라다니는 살포 드론 · B 로 소형 지뢰 3개 투하(위력 절반)':'폭발 후 '+tt.desc)+'</small><small>위력 '+pw+' 대인지뢰 ×1 (보유 '+hb+') + '+tt.name+' ×1 (보유 '+ht+')</small></span><span class="btns">';
    [1,3].forEach(function(q){h+='<button type="button" class="btn sm primary" data-act="craftS" data-k="'+ty+'" data-v="'+q+'"'+(hb<q||ht<q?' disabled':'')+'>×'+q+'</button>'});
    var mxs=Math.min(hb,ht);h+='<button type="button" class="btn sm primary" data-act="craftS" data-k="'+ty+'" data-v="'+mxs+'"'+(mxs<1?' disabled':'')+'>최대 ×'+mxs+'</button>';
    h+='</span></div>';
  });
  h+='</div>'+craftMedHtml()+'</div><div class="pane"><h4>보유 재료·제작품<small>보관함 '+SAVE.stash.length+' / '+stashCap()+'</small></h4><div class="rows">';
  var any=false;
  SAVE.stash.filter(function(it){return it.k==='mine'||it.k==='part'||it.k==='mat'||it.k==='thr'||it.k==='pick'||it.k==='tool'||(it.k==='med'&&MEDS[it.id].craft)}).sort(function(a,b){return (b.pw||0)-(a.pw||0)}).forEach(function(it){
    any=true;var inf=itemInfo(it);
    h+='<div class="sr" style="--rc:'+RC[itemRar(it)]+'"><span class="t">'+inf.ico+'</span><span class="n">'+inf.name+' ×'+it.n+'<small>'+(inf.det||inf.sub)+'</small></span><span class="btns">'+(it.k==='thr'?(it.n>1?'<button type="button" class="btn sm" data-act="unmakeT" data-k="'+it.uid+'" data-v="one">1개 분해</button>':'')+'<button type="button" class="btn sm" data-act="unmakeT" data-k="'+it.uid+'" data-v="all">'+(it.n>1?'전체 ':'')+'분해</button>':'')+(it.k==='med'?(it.n>1?'<button type="button" class="btn sm" data-act="unmakeM" data-k="'+it.uid+'" data-v="one">1개 분해</button>':'')+'<button type="button" class="btn sm" data-act="unmakeM" data-k="'+it.uid+'" data-v="all">'+(it.n>1?'전체 ':'')+'분해</button>':'')+(it.k==='mine'?(it.n>1?'<button type="button" class="btn sm" data-act="unmake" data-k="'+it.uid+'" data-v="one">1개 분해'+(it.ty?' → 지뢰+투척':' +'+(it.pw||MINE_PW_BASE))+'</button>':'')+'<button type="button" class="btn sm" data-act="unmake" data-k="'+it.uid+'" data-v="all">'+(it.n>1?'전체 ':'')+'분해'+(it.ty?' → 지뢰+투척':' +'+(it.pw||MINE_PW_BASE)*it.n)+'</button>':'')+'</span></div>';
  });
  if(!any)h+='<div class="hint">재료와 제작품이 없습니다. 재료는 맵마다 고유합니다 (지뢰밭 폐기지·지하 연구소·은행 강도·군 보안 시설·화학 공단·방사능 폐광·설원 기지·교도소 폭동·항구 야간).</div>';
  h+='</div></div></div>';
  return h;
}
/* v70: 친구 선물용 다리 — 클라우드 모듈이 보관함·현금을 안전하게 다룬다 */
var GOK={ticket:1,gear:1,ammo:1,med:1,mine:1,part:1,mat:1,thr:1,weapon:1,melee:1,val:1,pick:1};
function gOk(it){
  if(!it||typeof it!=='object'||!GOK[it.k])return false;
  if(it.n!=null){it.n=Math.round(+it.n);if(!(it.n>=1&&it.n<=999999))return false}
  switch(it.k){
    case 'ticket':return !!ISS_T[it.t]&&it.n>=1;
    case 'gear':return !!GEAR[it.t]&&it.c>=1&&it.c<=6;
    case 'ammo':return !!CAL[it.cal]&&it.n>=1;
    case 'med':return !!MEDS[it.id];
    case 'mat':return !!MATS[it.id];
    case 'thr':return !!THR[it.id];
    case 'weapon':if(it.w&&it.w.cw)cwReg(it.w);return !!it.w&&!!WEAP[it.w.id];
    case 'melee':if(it.cw)cwMelReg(it);return !!MELEE[it.id];
    case 'val':return typeof it.name==='string'&&it.name.length<40&&+it.v>=0&&+it.v<=1000000;
    default:return true;
  }
}
window.XZG={
  stash:function(){var o=[];SAVE.stash.forEach(function(it){if(!GOK[it.k])return;var inf=itemInfo(it);o.push({uid:it.uid,name:inf.name,sub:String(inf.sub||'').slice(0,46),k:it.k,n:it.n||1,r:itemRar(it)})});return o},
  viewStash:function(name,o,sz){vwOpen(name,o,sz)},
  viewShops:function(rows,openName){dsvOpen(rows,openName)},
  tile:function(it){try{return itemTile(it,0,'data-adi')}catch(e){return ''}},
  describe:function(it){try{var inf=itemInfo(it);return inf.name+((it.n||1)>1?' ×'+it.n:'')}catch(e){return '알 수 없는 아이템'}},
  take:function(uid,qty){
    var it=stashFind(uid);if(!it||!GOK[it.k])return null;
    var have=it.n||1,out;qty=Math.max(1,Math.min((qty|0)||1,have));
    if(have>1&&qty<have){out=JSON.parse(JSON.stringify(it));out.n=qty;it.n-=qty}
    else{out=JSON.parse(JSON.stringify(stashDel(uid)))}
    delete out.uid;if(out.w)delete out.w.uid;
    persist();try{fixLD();renderHub()}catch(e){}return out},
  give:function(it){
    if(!gOk(it))return false;
    if(it.k==='ticket'){issAdd(it.t,it.n);persist();try{renderHub()}catch(e){}return true}
    it=JSON.parse(JSON.stringify(it));delete it.uid;if(it.w)delete it.w.uid;
    var ok=stashAdd(it);if(ok){persist();try{renderHub()}catch(e){}}return ok},
  runlog:function(){return SAVE.runlog||[]},
  valid:function(it){return gOk(it)},
  fits:function(it){if(!gOk(it))return false;if(it.k==='ticket')return true;if(it.k==='ammo'||it.k==='med'||it.k==='mine'||it.k==='part'||it.k==='mat'||it.k==='thr'||it.k==='pick'||it.k==='tool'){for(var i=0;i<SAVE.stash.length;i++)if(sameStack(SAVE.stash[i],it))return true}return SAVE.stash.length<stashCap()},
  /* v73: 관리자 전용 — 모든 아이템 카탈로그와 생성기 */
  catalog:function(){
    var o=[],id;
    Object.keys(ISS_T).forEach(function(i){o.push({cat:'ticket',t:'ticket',id:i,name:ISS_T[i].name+' 티켓',r:6,sub:'제식 세트 · 보유 한도 '+ISS_T[i].max+'장 (넘치면 우편함)'})});
    weapIds().forEach(function(i){var w=WEAP[i];o.push({cat:'weapon',t:'weapon',id:i,name:w.name,r:w.rar,sub:'무기'})});
    Object.keys(GEAR).forEach(function(i){o.push({cat:'gear',t:'gear',id:i,name:GEAR[i].name,r:6,sub:'방어구 · 등급 선택'})});
    Object.keys(CAL).forEach(function(i){o.push({cat:'ammo',t:'ammo',id:i,name:CAL[i].name,r:4,sub:'탄약 · 등급 선택'})});
    Object.keys(MEDS).forEach(function(i){var m=MEDS[i];o.push({cat:'med',t:'med',id:i,name:m.name,r:m.rar||1,sub:'의약품'})});
    Object.keys(THR).forEach(function(i){o.push({cat:'thrmine',t:'thr',id:i,name:THR[i].name,r:THR[i].rar,sub:'투척류'})});
    for(var ty=0;ty<MTY_NAME.length;ty++)o.push({cat:'thrmine',t:'mine',id:String(ty),name:MTY_NAME[ty],r:ty?5:3,sub:'지뢰 · 위력 선택'});
    o.push({cat:'thrmine',t:'mine',id:String(BARR_TY),name:'접이식 바리케이드',r:3,sub:'엄폐물 · 내구 선택 (1~10)'});
    Object.keys(MATS).forEach(function(i){o.push({cat:'matpart',t:'mat',id:i,name:MATS[i].name,r:MATS[i].rar,sub:'재료 · '+(MATS[i].src||'')})});
    o.push({cat:'matpart',t:'part',id:'part',name:'지뢰 부품',r:2,sub:'재료'});
    o.push({cat:'matpart',t:'pick',id:'pick',name:'락픽',r:PICK_RECIPE.rar,sub:'락픽 전용 방 입장'});
    TOOL_IDS.forEach(function(i){o.push({cat:'matpart',t:'tool',id:i,name:TOOLS[i].name,r:TOOLS[i].rar,sub:'특수 장비'})});
    for(var r=1;r<=7;r++)(VALS[r]||[]).forEach(function(n){o.push({cat:'val',t:'val',id:n+'|'+r,name:n,r:r,sub:'고가 물품 · ₩'+fmt(VAL_PRICE[r])})});
    var seen={};Object.keys(PKR_LOOT).forEach(function(m){PKR_LOOT[m].forEach(function(e){if(seen[e[0]])return;seen[e[0]]=1;o.push({cat:'val',t:'val',id:e[0]+'|'+e[1]+'|x',name:e[0],r:e[1],sub:'락픽실 전용 · ₩'+fmt(VAL_PRICE[e[1]])})})});
    return o},
  make:function(sp,n,c,pw){
    n=Math.max(1,Math.min(999999,Math.round(+n)||1));c=Math.round(+c)||6;
    switch(sp.t){
      case 'ticket':return {k:'ticket',t:sp.id,n:Math.min(n,ISS_MAIL_MAX)};
      case 'weapon':{var wc=clamp(c,1,6);var cal=WEAP[sp.id].cal,mx=(QTY[cal]||[0,0,0]).length-1;return {k:'weapon',w:newW(sp.id,clamp(wc,1,Math.max(1,mx))),r:WEAP[sp.id].rar,n:1}}
      case 'gear':{var g=GEAR[sp.id],cc=clamp(c,1,6);return gearItem(sp.id,mkGear(sp.id,cc))}
      case 'ammo':{var mx2=(QTY[sp.id]||[0,0]).length-1;return {k:'ammo',cal:sp.id,c:clamp(c,1,Math.max(1,mx2)),n:n}}
      case 'med':return {k:'med',id:sp.id,n:n};
      case 'thr':return thrItem(sp.id,n);
      case 'mine':return mineItem(n,clamp(Math.round(+pw)||MINE_PW_BASE,1,+sp.id===BARR_TY?10:MINE_PW_MAX)+100*(+sp.id));
      case 'mat':return matItem(sp.id,n);
      case 'part':return partItem(n);
      case 'tool':return toolItem(sp.id,n);
      case 'pick':return {k:'pick',n:n,r:PICK_RECIPE.rar,v:PICK_RECIPE.val};
      case 'val':{var a=sp.id.split('|'),rr=+a[1];return {k:'val',name:a[0],r:rr,v:Math.round(VAL_PRICE[rr]*(a[2]?1.15:1)),n:1,pkx:a[2]?1:undefined}}
    }
    return null},
  grant:function(sp,n,c,pw){
    var it=XZG.make(sp,n,c,pw);if(!it)return 0;
    if(it.k==='ticket'){issAdd(it.t,it.n);persist();try{renderHub()}catch(e){}return it.n}
    var stack=it.k==='ammo'||it.k==='med'||it.k==='mine'||it.k==='part'||it.k==='mat'||it.k==='thr'||it.k==='pick'||it.k==='tool';
    var cnt=stack?1:Math.min(Math.max(1,Math.round(+n)||1),60),done=0;
    for(var i=0;i<cnt;i++){var x=i?XZG.make(sp,n,c,pw):it;if(!stashAdd(x))break;done++}
    persist();try{renderHub()}catch(e){}return stack?(done?Math.round(+n)||1:0):done},
  inRaid:function(){return state==='raid'},
  /* v215: 압수 — 지금 내 저장을 고쳐도 되는지 / 같은 물품인지 / 압수 명령 적용 */
  busy:function(){return state==='raid'||!!window.__mpOn||!!window.__noPersist},
  sig:function(it){return [it.k,it.t||'',it.id||'',it.cal||'',it.w?it.w.id:'',it.c||'',it.name||'',it.k==='mine'?mkey(it):'',it.k==='val'?it.r:''].join('|')},
  seize:function(orders){
    var done={},got=[];(SAVE.adq||[]).forEach(function(o){done[o.id]=1});
    (orders||[]).forEach(function(o){
      if(done[o.id])return;
      var c=Math.min(Math.max(0,+o.cash||0),Math.max(0,+SAVE.cash||0));
      if(c){SAVE.cash-=c;got.push('₩'+fmt(c))}
      (o.items||[]).forEach(function(w){
        var left=w.n||1,n=0,nm='';
        /* 같은 uid 를 먼저, 없으면(출격 후 번호가 바뀐 경우) 같은 종류에서 */
        var L=SAVE.stash.filter(function(x){return XZG.sig(x)===w.sig}).sort(function(a,b){return (b.uid===w.uid)-(a.uid===w.uid)});
        for(var i=0;i<L.length&&left>0;i++){
          var x=L[i],have=x.n||1,m=Math.min(have,left);if(!nm)nm=XZG.describe(Object.assign({},x,{n:1}));
          if(m>=have)SAVE.stash.splice(SAVE.stash.indexOf(x),1);else x.n=have-m;
          left-=m;n+=m}
        if(n)got.push(nm+(n>1?' ×'+n:''))
      })
    });
    SAVE.adq=(orders||[]).slice(-30);
    try{fixLD();saveLD()}catch(e){}persist();try{renderHub()}catch(e){}
    return got},
  notice:function(t){try{toast(t,'#e0533f')}catch(e){}try{qsFloat(t,'#e0533f')}catch(e){}},
  cash:function(){return SAVE.cash|0},
  addCash:function(n){n=Math.round(+n)||0;SAVE.cash=Math.max(0,SAVE.cash+n);persist();try{renderHub()}catch(e){}}
};

/* v214: 관리자 — 다른 플레이어의 보관함을 인게임 '보관함 · 출격 준비' 화면 그대로 본다 (읽기 전용) */
var VW=null;
function vwNorm(o){
  var sv=JSON.parse(JSON.stringify(o));
  if(!Array.isArray(sv.stash))sv.stash=[];
  /* v216: 압수 대상을 서버 저장과 맞춰 보려면 정리 전 식별값이 필요하다 */
  var raw={};sv.stash.forEach(function(it){raw[it.uid]=XZG.sig(it)});
  sv.stash.forEach(function(it){try{normAmmo(it)}catch(e){}});
  if(typeof sv.cash!=='number')sv.cash=30000;
  sv.cap=Math.max(100,Math.round(+sv.cap)||100);
  if(typeof sv.uid!=='number')sv.uid=1;
  sv.mode=MODES[sv.mode]?sv.mode:'n';sv.map=MAPS[sv.map]?sv.map:'o';
  sv._sig=raw;return sv
}
/* v216: 관리자 압수 — 보관함 화면 안에서 */
function vwSzUi(){
  var body=VW.el.querySelector('.vwbody'),cash=VW.save.cash||0;
  var bar=document.createElement('div');bar.className='vwtool';
  bar.innerHTML='<b>압수</b><input type="number" inputmode="numeric" min="1" max="'+cash+'" placeholder="금액" data-vamt="1" aria-label="압수할 금액">'+
    '<button type="button" class="vwb" data-vsz="cash">현금 압수</button><button type="button" class="vwb" data-vsz="cashall">현금 전액</button>'+
    '<button type="button" class="vwb" data-vsz="all"'+(VW.save.stash.length?'':' disabled')+'>보관함 전체</button>'+
    '<span class="vwnote" aria-live="polite">'+vwEsc(VW.note)+'</span>';
  body.insertBefore(bar,body.querySelector('.stats').nextSibling);
  vwSzRows(body);
}
function vwSzRows(body){
  /* v329: 묶음 줄에도 '묶음 전체 압수' (펼치지 않고 한 번에) */
  Array.prototype.forEach.call(body.querySelectorAll('.sr[data-gu]'),function(row){
    if(row.querySelector('.vwsz'))return;
    var sp=document.createElement('span');sp.className='vwsz';
    sp.innerHTML='<button type="button" class="vwb" data-vsz="grp" data-gu="'+row.getAttribute('data-gu')+'">묶음 압수</button>';
    row.appendChild(sp)});
  Array.prototype.forEach.call(body.querySelectorAll('.sr[data-uid]'),function(row){
    var uid=+row.getAttribute('data-uid'),it=VW.save.stash.filter(function(x){return x.uid===uid})[0];if(!it)return;
    var sp=document.createElement('span');sp.className='vwsz';
    sp.innerHTML=((it.n||1)>1?'<input type="number" inputmode="numeric" min="1" max="'+it.n+'" value="'+it.n+'" aria-label="압수 수량">':'')+'<button type="button" class="vwb" data-vsz="one" data-u="'+uid+'">압수</button>';
    row.appendChild(sp)});
}
function vwSzClick(t){
  if(VW.busy)return;
  if(!t.getAttribute('data-c')){t.setAttribute('data-c','1');t.setAttribute('data-l',t.textContent);t.textContent='정말 압수?';
    setTimeout(function(){if(t.getAttribute('data-c')){t.removeAttribute('data-c');t.textContent=t.getAttribute('data-l')}},4000);return}
  var kind=t.getAttribute('data-vsz'),amt=0,picks=[],v=VW;
  function pick(it,n){return {uid:it.uid,sig:v.save._sig[it.uid],n:n}}
  if(kind==='cash'){amt=Math.floor(+v.el.querySelector('[data-vamt]').value);if(!(amt>=1)){v.note='금액을 입력하세요';vwRender();return}}
  else if(kind==='cashall')amt=9e15;
  else if(kind==='all')picks=v.save.stash.map(function(it){return pick(it,it.n||1)});
  else if(kind==='grp'){var gu=String(t.getAttribute('data-gu')).split(',').map(Number);
    picks=v.save.stash.filter(function(it){return gu.indexOf(it.uid)>=0}).map(function(it){return pick(it,it.n||1)});
    if(!picks.length){v.note='압수할 물품이 없습니다';vwRender();return}}
  else{var u=+t.getAttribute('data-u'),it=v.save.stash.filter(function(x){return x.uid===u})[0],inp=t.parentNode.querySelector('input'),n=inp?Math.floor(+inp.value):1;
    if(!(n>=1)){v.note='수량을 확인하세요';vwRender();return}picks=[pick(it,n)]}
  v.busy=true;t.disabled=true;t.textContent='압수 중…';
  function done(){v.busy=false;if(VW!==v)return;var y=v.el.scrollTop,l=v.el.querySelector('.list'),ly=l?l.scrollTop:0;vwRender();v.el.scrollTop=y;l=v.el.querySelector('.list');if(l)l.scrollTop=ly}
  v.sz(amt,picks).then(function(res){v.save=vwNorm(res.o);v.ld=vwBuildLD(v.save.ld);v.note='압수했습니다: '+res.what;done()},function(why){v.note=String(why);done()})
}
function vwEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function vwBuildLD(src){
  var l={helmet:0,armor:0,pack:0,rig:0,w0:0,w1:0,w2:0,ammo:{},med:{},mine:0,mp:{},tp:{},pick:0};
  MEDNAMES.forEach(function(m){l.med[m]=0});Object.keys(CAL).forEach(function(c){l.ammo[c]={c:3,n:0}});
  if(src&&typeof src==='object'){
    ['helmet','armor','pack','rig','w0','w1','w2'].forEach(function(k){l[k]=+src[k]||0});
    Object.keys(CAL).forEach(function(c){if(src.ammo&&src.ammo[c])l.ammo[c]={c:clamp(+src.ammo[c].c||1,1,6),n:+src.ammo[c].n||0}});
    MEDNAMES.forEach(function(m){if(src.med&&typeof src.med[m]==='number')l.med[m]=src.med[m]});
    l.pick=Math.max(0,Math.floor(+src.pick)||0);
    l.tl={};TOOL_IDS.forEach(function(id){var n=Math.floor(+(src.tl&&src.tl[id]))||0;if(n>0)l.tl[id]=n});
    if(src.tp&&typeof src.tp==='object')Object.keys(THR).forEach(function(id){var n=Math.floor(+src.tp[id])||0;if(n>0)l.tp[id]=n});
    if(src.mp&&typeof src.mp==='object')Object.keys(src.mp).forEach(function(k){var n=Math.floor(+src.mp[k])||0;if(n>0)l.mp[k]=n});
  }
  return l;
}
/* v327: 관리자 보관함 뷰어도 창고의 펼치기·검색·총기 종류 선택이 되게 한다. 상태는 뷰어 전용(VW.*)으로 두어 내 창고 화면과 섞이지 않는다.
   v=null 이면 지금 HUB 상태를 저장해 돌려주고, 저장된 값을 넘기면 되돌린다 */
function vwHubSwap(v){
  if(v&&v.__hub){HUB.filt=v.filt;HUB.xg=v.xg;HUB.wg=v.wg;HUB.q=v.q;HUB.fd=v.fd;return}
  if(v){HUB.filt=v.f;HUB.xg=v.xg;HUB.wg=v.wg;HUB.q=v.q;HUB.fd=v.fd;return}
  return {__hub:1,filt:HUB.filt,xg:HUB.xg,wg:HUB.wg,q:HUB.q,fd:HUB.fd};
}
function vwList(){
  var box=VW&&VW.el.querySelector('#stashRows');if(!box)return;
  var sb=SAVE,lb=LD,fb=vwHubSwap(null);
  try{SAVE=VW.save;LD=VW.ld;vwHubSwap(VW);box.innerHTML=stashRowsHtml()}
  catch(e){box.innerHTML='<div class="hint">목록을 그릴 수 없습니다 ('+vwEsc(e.message||e)+')</div>'}
  finally{SAVE=sb;LD=lb;vwHubSwap(fb)}
  Array.prototype.forEach.call(box.querySelectorAll('input'),function(n){n.disabled=true});
  if(VW.sz)vwSzRows(box);
}
function vwRender(){
  if(!VW)return;
  var sb=SAVE,lb=LD,fb=vwHubSwap(null),html='';
  try{
    SAVE=VW.save;LD=VW.ld;vwHubSwap(VW);
    try{html=renderStash()}catch(e){html='<div class="hint">이 저장은 화면으로 그릴 수 없습니다 ('+vwEsc(e.message||e)+')</div>'}
    var st=VW.save;
    var hd='<div class="vwhd"><b>'+vwEsc(VW.name)+'</b> 의 보관함 <small>'+(VW.sz?'압수 가능':'보기 전용')+'</small><span class="cash">₩'+fmt(st.cash||0)+'</span><button type="button" class="btn sm" data-vwx="1">닫기</button></div>'+
      '<div class="stats" style="margin:6px 0 10px"><span>출격 <b>'+(st.raids|0)+'</b></span><span>탈출 <b>'+(st.ext|0)+'</b></span><span>사망·실종 <b>'+(st.dead|0)+'</b></span><span>최고 수익 <b>₩'+fmt(st.best||0)+'</b></span><span>누적 수익 <b>₩'+fmt(st.total||0)+'</b></span><span>스캐브 처치 <b>'+fmt(st.kills||0)+'</b></span></div>';
    VW.el.querySelector('.vwbody').innerHTML=hd+html;
  }finally{SAVE=sb;LD=lb;vwHubSwap(fb)}
  /* 조작 전용 부분(맵·모드 선택, 탄약·소모품 수량, 출격)은 빼고 창고와 지참 장비만 남긴다 */
  Array.prototype.forEach.call(VW.el.querySelectorAll('.maps,.modes'),function(n){var p=n.previousElementSibling;if(p&&p.classList.contains('sub'))p.remove();n.remove()});
  Array.prototype.forEach.call(VW.el.querySelectorAll('.ammorow,.lr2,.sumbar,.capbar,.capline,.rowbar,.stashwarn'),function(n){if(n.querySelector&&n.querySelector('#stashQ'))return;n.remove()});
  var ps=VW.el.querySelectorAll('.split > .pane');
  /* 왼쪽(다음 탐사 장비) 접기 버튼만 빼고, 오른쪽 창고의 종류 제목은 남긴다 */
  if(ps.length>0)Array.prototype.forEach.call(ps[0].querySelectorAll('.grp'),function(n){n.remove()});
  if(ps.length>1){var h0=ps[0].querySelector('.sub');Array.prototype.forEach.call(ps[0].querySelectorAll(':scope > .sub'),function(n){n.remove()})}
  var inputs=VW.el.querySelectorAll('input');for(var i=0;i<inputs.length;i++){if(inputs[i].id==='stashQ'||inputs[i].dataset.act==='wg')continue;inputs[i].disabled=true}
  if(VW.sz)vwSzUi();
}
function vwOpen(name,o,sz){
  if(state!=='menu'){toast('메인 화면에서만 볼 수 있습니다','#e8a33a');return}
  if(!o||typeof o!=='object'){toast('저장을 읽을 수 없습니다','#e0533f');return}
  var sv=vwNorm(o);
  var el=$('vwr');
  if(!el){el=document.createElement('div');el.id='vwr';el.className='vwr';el.innerHTML='<div class="vwbody"></div>';document.body.appendChild(el);
    el.addEventListener('click',function(e){
      var t=e.target.closest('button');
      if(VW&&(!t||!(t.dataset.vwx||t.dataset.vsz))){
        var ta=e.target.closest('[data-act]'),a=ta&&ta.dataset.act;
        if(a==='xg'){VW.xg[ta.dataset.k]=!VW.xg[ta.dataset.k];vwList();return}
        if(a==='fold'){VW.fd[ta.dataset.k]=!(VW.fd[ta.dataset.k]!==undefined?VW.fd[ta.dataset.k]:ta.dataset.v==='1');vwRender();return}
        if(a==='wg'){var w=ta.dataset.v;if(w==='all')VW.wg={};else{VW.wg[w]=!VW.wg[w];if(WGROUPS.every(function(g){return VW.wg[g[0]]}))VW.wg={}}vwRender();return}
      }
      if(!t||!VW)return;
      if(t.dataset.vwx){VW=null;el.hidden=true;return}
      if(t.dataset.vsz){vwSzClick(t);return}
      if(t.dataset.act==='filt'){VW.f=t.dataset.v;vwRender()}
    });
    el.addEventListener('input',function(e){var t=e.target;if(!VW||!t||t.id!=='stashQ')return;VW.q=t.value;vwList()});
    document.addEventListener('keydown',function(e){if(VW&&e.code==='Escape'){VW=null;el.hidden=true;e.stopPropagation()}},true)}
  VW={name:name,save:sv,ld:vwBuildLD(sv.ld),f:'all',xg:{},fd:{},wg:{},q:'',el:el,sz:sz||null,note:''};el.hidden=false;el.scrollTop=0;vwRender();
}
/* ===== v332: 공방 — 커스텀 무기 제작 ===== */
var CWF=null;
/* v340: 관리자(admin) 계정은 공방 제작이 무료. 아이템 가치는 그대로, 현금만 내지 않는다 */
function cwAdm(){try{return !!(window.xzIsAdm&&window.xzIsAdm())}catch(e){return false}}
function cwPay(price){return cwAdm()?0:price}
function cwBy(){var n='';try{n=(window.xzMyId&&window.xzMyId())||''}catch(e){}return cwTxt(n,20)||'게스트'}
function cwInit(){if(!CWF)CWF=cwClamp({n:'내 총',c:'c556',p:1,d:100,r:600,a:1,s:.03,k:.006,v:1100,g:90,m:30,t:'m',i:1,l:2.2,x:0,u:0})}
function cwF(k,lab,min,max,step,hint){return '<label class="cwl"><span>'+lab+'</span><input type="number" inputmode="decimal" data-cwf="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+CWF[k]+'">'+(hint?'<small>'+hint+'</small>':'')+'</label>'}
function cwSel(k,lab,opts,hint){return '<label class="cwl"><span>'+lab+'</span><select data-cwf="'+k+'">'+opts.map(function(o){return '<option value="'+o[0]+'"'+(String(CWF[k])===String(o[0])?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'+(hint?'<small>'+hint+'</small>':'')+'</label>'}
function cwPrevHtml(){
  var sp=cwClamp(CWF);sp.by=cwBy();var d=cwDef(sp),price=d.val,cal=CAL[sp.c];
  var dm3=Math.round(calDmg(sp.c,3)*d.mul),dm6=Math.round(calDmg(sp.c,6)*d.mul);
  var pay=cwPay(price),can=SAVE.cash>=pay,room=SAVE.stash.length<stashCap();
  return '<div class="sr" style="--rc:'+RC[6]+'"><span class="t">총</span><span class="n">'+vwEsc(sp.n)+'<small>6급 · '+cal.name+(cal.note?' ('+cal.note+'탄)':'')+' · 피해 '+dm3+'~'+dm6+(sp.p>1?' ×'+sp.p+'발':'')+(cwDbl(sp)?' · 쏠 때 탄창 2발 소모':'')+' (3~6급 탄) · '+Math.round(sp.r)+'RPM · '+(sp.a?'자동':'단발')+'</small><small>탄창 '+sp.m+'발 · '+(sp.t==='p'?'펌프식 · 한 번에 '+sp.i+'발 · 발당 '+sp.l+'초':'탄창식 · 장전 '+sp.l+'초')+' · 탄속 '+sp.v+' · 사거리 '+sp.g+'m · 탄퍼짐 '+sp.s+' · 반동 '+sp.k+(sp.x?' · 보조무기':'')+(sp.u?' · 소음기':'')+' · 제작: '+vwEsc(sp.by)+'</small></span></div>'+
    '<div class="rowbar"><span>제작 비용 <b style="color:'+(can?'#79b665':'#e0533f')+'">'+('₩'+fmt(price)+(pay?'':' <small style="color:#79b665">→ 관리자 무료 (₩0)</small>'))+'</b> <small style="color:#8d9685">(보유 ₩'+fmt(SAVE.cash)+')</small></span><button type="button" class="btn sm primary" data-cwa="make"'+(can&&room?'':' disabled')+'>'+(!room?'보관함 가득':can?'제작':'현금 부족')+'</button></div>';
}
/* v338: 펠릿이 2발 이상(산탄)이면 탄종은 12게이지 계열만 고를 수 있다 */
function cwCalOpts(){var sh=+CWF.p>2;return cwCals().filter(function(c){return !sh||/^g12/.test(c)}).map(function(c){return [c,CAL[c].name+(CAL[c].note?' ('+CAL[c].note+')':'')]})}
function cwSyncCal(hub){
  var sel=hub.querySelector('[data-cwf="c"]');if(!sel)return;
  if(+CWF.p>2&&!/^g12/.test(CWF.c))CWF.c='g12';
  sel.innerHTML=cwCalOpts().map(function(o){return '<option value="'+o[0]+'">'+o[1]+'</option>'}).join('');sel.value=CWF.c;
}
function cwGunForm(){
  cwInit();SAVE.cwHist=Array.isArray(SAVE.cwHist)?SAVE.cwHist:[];
  var sp=cwClamp(CWF),calOpts=cwCalOpts();
  var h='<div class="hint" style="margin:0 0 8px">총의 모든 수치를 직접 정해 만드는 공방입니다. 성능에 따라 비용이 크게 올라가며(최소 ₩400,000), 만든 총은 6급으로 보관함에 들어갑니다. 탄창은 빈 상태로 나옵니다. 설명창에 <b>제작: 내 아이디</b>가 표시됩니다.</div>'+
  '<div class="cwf">'+
  '<label class="cwl wide"><span>무기 이름</span><input type="text" maxlength="16" data-cwf="n" value="'+vwEsc(CWF.n)+'" autocomplete="off"><small>한글·영문·숫자·공백만 (16자)</small></label>'+
  cwSel('c','탄종',calOpts,'탄약은 이 탄종을 씁니다 · 펠릿 3발 이상(산탄)은 12게이지만 · 2발은 아무 탄종이지만 한 번 쏠 때 탄창 2발 소모')+
  cwF('p','펠릿 수 (산탄)',1,40,1,'1 = 단발탄 · 탄종 기본값으로 바뀜')+
  cwF('d','피해 배율 (%)',10,500,5,'탄 피해에 곱함')+
  cwF('r','RPM (분당 발사 수)',30,3000,10)+
  cwSel('a','발사 방식',[[1,'자동 (누르고 있으면 연사)'],[0,'단발 (한 번 누를 때마다)']])+
  cwF('s','탄퍼짐',0,.3,.001,'0 = 정밀 · 0.15 이상 = 산탄')+
  cwF('k','반동',0,.08,.001,'쏠수록 탄퍼짐이 커지는 정도')+
  cwF('v','총알 속도',300,3000,10)+
  cwF('g','사거리 (m)',15,250,1)+
  cwSel('t','장전 방식',[['m','탄창식 (한 번에 가득)'],['p','펌프식 (한 발씩 넣기)']],'')+
  cwF('m','탄창 용량',1,300,1)+
  cwF('i','한 번에 넣는 총알 수',1,300,1,'펌프식일 때 한 번 장전 동작당')+
  cwF('l','장전 시간 (초)',.2,12,.1,'탄창식 = 전체 · 펌프식 = 한 번 넣는 시간')+
  cwSel('x','분류',[[0,'주무기'],[1,'보조무기']])+
  cwSel('u','소음기',[[0,'없음'],[1,'있음 (소음 감소, 비용 +15%)']])+
  '</div><div id="cwPrev">'+cwPrevHtml()+'</div>'+
  '<div class="sub" style="margin:14px 0 6px">다시 만들 때 붙여넣는 텍스트</div>'+
  '<textarea id="cwTxt" class="cwta" readonly rows="3">'+vwEsc(cwText(sp))+'</textarea>'+
  '<div class="row" style="margin:6px 0"><button type="button" class="btn sm" data-cwa="copy">텍스트 복사</button></div>'+
  '<div class="sub" style="margin:14px 0 6px">텍스트로 불러오기</div>'+
  '<textarea id="cwIn" class="cwta" rows="3" placeholder="복사해 둔 XZW1{...} 텍스트를 여기에 붙여넣으세요"></textarea>'+
  '<div class="row" style="margin:6px 0"><button type="button" class="btn sm primary" data-cwa="apply">불러오기</button></div>';
  return h+cwHistHtml('XZW1');
}
/* ---- 근접무기 폼 ---- */
var CWM=null;
function cwMInit(){if(!CWM)CWM=cwMelClamp({n:'내 근접무기',rg:7,ar:110,dm:60,dl:.6,sp:100,nz:150,st:12,sn:0,bl:0,bd:14,bm:2.4,pc:0,kn:0,ks:0,cb:0})}
function cmF(k,lab,min,max,step,hint){return '<label class="cwl"><span>'+lab+'</span><input type="number" inputmode="decimal" data-cwm="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+CWM[k]+'">'+(hint?'<small>'+hint+'</small>':'')+'</label>'}
function cmSel(k,lab,opts,hint){return '<label class="cwl"><span>'+lab+'</span><select data-cwm="'+k+'">'+opts.map(function(o){return '<option value="'+o[0]+'"'+(String(CWM[k])===String(o[0])?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'+(hint?'<small>'+hint+'</small>':'')+'</label>'}
function cwMPrevHtml(){
  var sp=cwMelClamp(CWM);sp.by=cwBy();var d=cwMelDef(sp),price=d.val;
  var pay=cwPay(price),can=SAVE.cash>=pay,room=SAVE.stash.length<stashCap();
  return '<div class="sr" style="--rc:'+RC[6]+'"><span class="t">근접</span><span class="n">'+vwEsc(sp.n)+'<small>6급 · '+meleeBrief(d)+'</small><small>'+vwEsc(d.desc)+'</small></span></div>'+
    '<div class="rowbar"><span>제작 비용 <b style="color:'+(can?'#79b665':'#e0533f')+'">'+('₩'+fmt(price)+(pay?'':' <small style="color:#79b665">→ 관리자 무료 (₩0)</small>'))+'</b> <small style="color:#8d9685">(보유 ₩'+fmt(SAVE.cash)+')</small></span><button type="button" class="btn sm primary" data-cwa="make"'+(can&&room?'':' disabled')+'>'+(!room?'보관함 가득':can?'제작':'현금 부족')+'</button></div>';
}
function cwMelForm(){
  cwMInit();SAVE.cwHist=Array.isArray(SAVE.cwHist)?SAVE.cwHist:[];
  var sp=cwMelClamp(CWM);
  var h='<div class="hint" style="margin:0 0 8px">근접무기의 사거리·범위·피해·속도와 특수 효과를 직접 정해 만듭니다. 성능이 높을수록 비용이 기하급수로 오르고, 약하게 만들면 싸집니다. 만든 무기는 6급으로 보관함에 들어가며, 장비창 \'근접 무기\' 칸에 장착해 출격합니다. 들고 간 채 죽으면 잃습니다.</div>'+
  '<div class="cwf">'+
  '<label class="cwl wide"><span>무기 이름</span><input type="text" maxlength="16" data-cwm="n" value="'+vwEsc(CWM.n)+'" autocomplete="off"><small>한글·영문·숫자·공백만 (16자)</small></label>'+
  cmF('dm','피해',5,600,1,'군용 칼 38 · 대형 망치 150')+
  cmF('dl','공격 딜레이 (초)',.08,4,.01,'짧을수록 빠르게 연타')+
  cmF('rg','사거리 (m)',2,20,.1,'칼 5m · 창 10m · 파이크 11.7m')+
  cmF('ar','타격 각도 (도)',10,330,1,'부채꼴 전체 각도 · 좁으면 찌르기')+
  cmF('sp','이동 속도 (%)',50,150,1,'들고 있을 때(4번 키)')+
  cmF('nz','소음 반경',10,400,5,'작을수록 조용')+
  cmF('st','스태미너 소모',0,60,1,'휘두를 때마다')+
  cmF('sn','기절 (초)',0,5,.1,'0 = 없음 (기절 면역 중엔 안 걸림)')+
  cmF('bl','출혈 시간 (초)',0,10,.1,'0 = 없음')+
  cmF('bd','출혈 초당 피해',0,60,1)+
  cmF('bm','뒤통수 피해 배수',1,8,.1,'기본 2.4')+
  cmF('kn','밀치기 (px)',0,200,5,'0 = 없음')+
  cmF('ks','비틀거림 (초)',0,3,.1,'밀친 뒤 짧게 기절')+
  cmSel('pc','방어구 관통',[[0,'없음'],[1,'있음 (방어구 무시)']])+
  cmSel('cb','연타 보너스',[[0,'없음'],[1,'있음 (1.2초 안에 같은 적을 이어 베면 +20%씩)']])+
  '</div><div id="cwPrev">'+cwMPrevHtml()+'</div>'+
  '<div class="sub" style="margin:14px 0 6px">다시 만들 때 붙여넣는 텍스트</div>'+
  '<textarea id="cwTxt" class="cwta" readonly rows="3">'+vwEsc(cwMelText(sp))+'</textarea>'+
  '<div class="row" style="margin:6px 0"><button type="button" class="btn sm" data-cwa="copy">텍스트 복사</button></div>'+
  '<div class="sub" style="margin:14px 0 6px">텍스트로 불러오기</div>'+
  '<textarea id="cwIn" class="cwta" rows="3" placeholder="복사해 둔 XZM1{...} 텍스트를 여기에 붙여넣으세요"></textarea>'+
  '<div class="row" style="margin:6px 0"><button type="button" class="btn sm primary" data-cwa="apply">불러오기</button></div>';
  return h+cwHistHtml('XZM1');
}
function cwHistHtml(pre){
  var l=(SAVE.cwHist||[]).map(function(q,i){return {q:q,i:i}}).filter(function(x){return String(x.q.t).indexOf(pre)===0});
  if(!l.length)return '';
  return '<div class="sub" style="margin:14px 0 6px">최근 제작한 무기</div><div class="rows">'+l.map(function(x){return '<div class="sr" style="--rc:'+RC[6]+'"><span class="t">'+(pre==='XZM1'?'근접':'총')+'</span><span class="n">'+vwEsc(x.q.n)+'<small>'+vwEsc(x.q.t)+'</small></span><span class="btns"><button type="button" class="btn sm" data-cwa="hcopy" data-i="'+x.i+'">텍스트 복사</button><button type="button" class="btn sm" data-cwa="hload" data-i="'+x.i+'">불러오기</button></span></div>'}).join('')+'</div>';
}
function renderCustomShop(){
  var mel=HUB.cwk==='melee';
  return '<div class="chips" style="margin-bottom:8px"><button type="button" data-cwa="mode" data-v="gun" class="'+(mel?'':'cur')+'">총기</button><button type="button" data-cwa="mode" data-v="melee" class="'+(mel?'cur':'')+'">근접무기</button></div>'+(mel?cwMelForm():cwGunForm());
}
function cwRefresh(){
  if(HUB.cwk==='melee'){var pm=$('cwPrev');if(pm)pm.innerHTML=cwMPrevHtml();var tm=$('cwTxt');if(tm)tm.value=cwMelText(cwMelClamp(CWM));return}
  var pv=$('cwPrev');if(pv)pv.innerHTML=cwPrevHtml();
  var t=$('cwTxt');if(t)t.value=cwText(cwClamp(CWF));
}
function cwCopy(text,btn){
  function ok(){if(btn){var l=btn.getAttribute('data-l')||btn.textContent;btn.setAttribute('data-l',l);btn.textContent='복사됨';setTimeout(function(){btn.textContent=l},1200)}}
  function fb(){var ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;left:-999px';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');ok()}catch(e){hubMsg('복사하지 못했습니다. 직접 선택해서 복사하세요','#e0533f')}ta.remove()}
  try{navigator.clipboard.writeText(text).then(ok,fb)}catch(e){fb()}
}
/* 관리자 '전체 기록'에서 볼 수 있도록 서버 기록에 남긴다 (관리자 무료 제작은 ₩0 으로 적힌다) */
function cwLog(kind,name,price,text){try{if(window.xzLog)xzLog('craft','',kind+' 제작 · '+name+' · ₩'+fmt(price)+(price===0?' (관리자 무료)':'')+'\n'+text)}catch(e){}}
function cwMake(){
  cwInit();var sp=cwClamp(CWF);sp.by=cwBy();var price=cwPay(cwPrice(sp));
  if(SAVE.cash<price){hubMsg('현금이 부족합니다 (필요 ₩'+fmt(price)+')','#e0533f');return}
  if(SAVE.stash.length>=stashCap()){hubMsg('보관함이 가득 찼습니다','#e0533f');return}
  var w={id:cwId(sp),cw:sp,mag:{n:0,cls:3},sel:3},it={k:'weapon',w:w,r:6,n:1};
  cwReg(w);
  if(!stashAdd(it)){hubMsg('보관함이 가득 찼습니다','#e0533f');return}
  SAVE.cash-=price;
  var text=cwText(sp);SAVE.cwHist=(Array.isArray(SAVE.cwHist)?SAVE.cwHist:[]);
  SAVE.cwHist=SAVE.cwHist.filter(function(q){return q.t!==text});SAVE.cwHist.unshift({n:sp.n,t:text});SAVE.cwHist=SAVE.cwHist.slice(0,16);
  cwLog('총',sp.n,price,text);
  persist();renderHub();hubMsg(sp.n+' 제작 −₩'+fmt(price)+' · 제작: '+sp.by,'#79b665');
}
/* 붙여넣은 텍스트가 XZM1 이면 근접무기, 아니면 총 — 알맞은 폼으로 바꿔서 채운다 */
function cwLoadText(t){
  var isM=String(t).indexOf('XZM1')>=0,sp=isM?cwMelParse(t):cwParse(t);
  if(!sp){hubMsg('텍스트를 읽을 수 없습니다 (XZW1{...} 또는 XZM1{...} 형식)','#e0533f');return}
  delete sp.by;if(isM){CWM=sp;HUB.cwk='melee'}else{CWF=sp;HUB.cwk='gun'}
  renderHub();hubMsg('불러왔습니다 · '+sp.n,'#79b665');
}
function cwMelMake(){
  cwMInit();var sp=cwMelClamp(CWM);sp.by=cwBy();var real=cwMelPrice(sp),price=cwPay(real);
  if(SAVE.cash<price){hubMsg('현금이 부족합니다 (필요 ₩'+fmt(price)+')','#e0533f');return}
  if(SAVE.stash.length>=stashCap()){hubMsg('보관함이 가득 찼습니다','#e0533f');return}
  var it={k:'melee',id:cwMelId(sp),n:1,r:6,v:real,cw:sp};
  cwMelReg(it);
  if(!stashAdd(it)){hubMsg('보관함이 가득 찼습니다','#e0533f');return}
  SAVE.cash-=price;
  var text=cwMelText(sp);SAVE.cwHist=(Array.isArray(SAVE.cwHist)?SAVE.cwHist:[]);
  SAVE.cwHist=SAVE.cwHist.filter(function(q){return q.t!==text});SAVE.cwHist.unshift({n:sp.n,t:text});SAVE.cwHist=SAVE.cwHist.slice(0,16);
  cwLog('근접',sp.n,price,text);
  persist();renderHub();hubMsg(sp.n+' 제작 −₩'+fmt(price)+' · 제작: '+sp.by,'#79b665');
}
(function(){
  var hub=$('hub');if(!hub)return;
  function onF(e){
    var tm=e.target;
    if(tm&&tm.dataset&&tm.dataset.cwm&&CWM){CWM[tm.dataset.cwm]=tm.dataset.cwm==='n'?tm.value:+tm.value;cwRefresh();return}
    var t=e.target;if(!t||!t.dataset||!t.dataset.cwf||!CWF||HUB.cwk==='melee')return;
    var k=t.dataset.cwf;CWF[k]=(k==='n'||k==='c'||k==='t')?t.value:+t.value;
    if(k==='p'&&e.type==='change')cwSyncCal(hub);
    if(k==='c'&&e.type==='change'&&CAL[t.value]){CWF.p=CAL[t.value].pel;var pi=hub.querySelector('[data-cwf="p"]');if(pi)pi.value=CWF.p;cwSyncCal(hub)}
    cwRefresh();
  }
  hub.addEventListener('input',onF);hub.addEventListener('change',onF);
  hub.addEventListener('click',function(e){
    var b=e.target.closest('[data-cwa]');if(!b||b.disabled)return;
    var a=b.dataset.cwa;
    if(a==='mode'){HUB.cwk=b.dataset.v;renderHub();return}
    var mel=HUB.cwk==='melee';
    if(a==='make'){if(mel)cwMelMake();else cwMake()}
    else if(a==='copy')cwCopy(mel?cwMelText(cwMelClamp(CWM)):cwText(cwClamp(CWF)),b);
    else if(a==='hcopy'){var q=(SAVE.cwHist||[])[+b.dataset.i];if(q)cwCopy(q.t,b)}
    else if(a==='hload'){var q2=(SAVE.cwHist||[])[+b.dataset.i];if(q2)cwLoadText(q2.t)}
    else if(a==='apply'){var ta=$('cwIn');cwLoadText(ta?ta.value:'')}
  });
})();
function renderHub(sig){try{capCash()}catch(e){}
  if(typeof issTick==='function'&&state==='menu')issTick();
  normSave();relief();try{dsEnsure()}catch(e){}
  var tabs=[['stash','보관함 · 출격 준비'],['issue','제식'],['shop','상점'],['dshop','할인 상점'],['sell','판매처'],['repair','수리소'],['craft','제작소'],['cust','공방']];
  $('tabs').innerHTML=tabs.map(function(t){return '<button type="button" class="tab" role="tab" data-act="tab" data-v="'+t[0]+'" aria-selected="'+(HUB.tab===t[0])+'">'+t[1]+'</button>'}).join('')+'<span class="cash">₩'+fmt(SAVE.cash)+'</span>';
  var old=$('hubBody').querySelector('.list'),st=old?old.scrollTop:0;
  $('hubBody').innerHTML=HUB.tab==='issue'&&typeof issPaneHtml==='function'?issPaneHtml():HUB.tab==='shop'?renderShop():HUB.tab==='dshop'?renderDShop():HUB.tab==='sell'?renderSell():HUB.tab==='repair'?renderRepair():HUB.tab==='craft'?renderCraft():HUB.tab==='cust'?renderCustomShop():renderStash();
  var nl=$('hubBody').querySelector('.list');if(nl&&old)nl.scrollTop=st;
  $('stats').innerHTML='<span>출격 <b>'+SAVE.raids+'</b></span><span>탈출 <b>'+SAVE.ext+'</b></span><span>사망·실종 <b>'+SAVE.dead+'</b></span><span>최고 수익 <b>₩'+fmt(SAVE.best)+'</b></span><span>누적 수익 <b>₩'+fmt(SAVE.total||0)+'</b></span><span>스캐브 처치 <b>'+fmt(SAVE.kills||0)+'</b></span>';
  qsSync();
  if(sig){var els=$('hub').querySelectorAll('[data-act]');for(var i=0;i<els.length;i++){var el=els[i];if(el.dataset.act+'|'+(el.dataset.k||'')+'|'+(el.dataset.v||'')===sig){try{el.focus({preventScroll:true})}catch(e){}break}}}
}

/* v116: 폰의 '바로 출격' 버튼 — PC 출격 버튼과 달리 출격 불가 상태가 안 보였고, 거절 메시지는 화면 위쪽 hubMsg 에만 떠서 아무 반응이 없는 것처럼 보였다.
   버튼 글자로 지금 상태(출격 가능 / 장비 가치 부족 / 가방 초과)를 보여주고, 눌렀을 때 거절되면 버튼 바로 위에 이유를 띄운다 */
function qsSync(){
  var b=$('quickStart');if(!b)return;
  var m=MODES[SAVE.mode]||MODES.n,mp=MAPS[SAVE.map]||MAPS.o,t,bad='';
  try{var v=ldValue(),u=ldUsed(),c=ldCap();
    if(v<m.minVal)bad='장비 가치 부족 ₩'+fmt(v)+' / ₩'+fmt(m.minVal);
    else if(u>c)bad='가방 초과 '+u+' / '+c;}catch(e){}
  t=bad?'출격 불가 · '+bad:(SAVE.issue?'제식 출격':'바로 출격')+'<small style="display:block;font-size:12px;letter-spacing:.04em;opacity:.8">'+(mp.name||'')+' · '+m.name+'</small>';
  if(b.innerHTML!==t)b.innerHTML=t;
  b.classList.toggle('blocked',!!bad);
}
var qsFloatT=0;
function qsFloat(t,col){
  var e=$('qsFloat');if(!e){e=document.createElement('div');e.id='qsFloat';e.setAttribute('aria-live','polite');document.body.appendChild(e)}
  e.textContent=t;e.style.borderColor=col||'';e.style.color=col||'';e.hidden=false;
  clearTimeout(qsFloatT);qsFloatT=setTimeout(function(){e.hidden=true},3500);
}
/* ============ 설정 화면 ============ */
function setRow(g,k,name,desc){var on=SET[g][k];return '<div class="setrow"><span class="sn">'+name+(desc?'<small>'+desc+'</small>':'')+'</span><button type="button" class="btn sm'+(on?' primary':'')+'" data-sg="'+g+'" data-sk="'+k+'">'+(on?'켜짐':'꺼짐')+'</button></div>'}
function volRow(k,vk,name,desc){var on=SET.snd[k];return '<div class="setrow"><span class="sn">'+name+(desc?'<small>'+desc+'</small>':'')+'</span><input type="range" min="0" max="100" step="5" value="'+SET.snd[vk]+'" data-sv="'+vk+'" aria-label="'+name+' 음량"><span class="sv" id="sv_'+vk+'">'+SET.snd[vk]+'%</span><button type="button" class="btn sm'+(on?' primary':'')+'" data-sg="snd" data-sk="'+k+'">'+(on?'켜짐':'꺼짐')+'</button></div>'}
/* ============ v495: 키 설정 · 바로 쏘기 ============ */
/* [id, 이름, 기본 키]. id 가 'Key…' 처럼 키 코드면 게임은 그 키가 눌린 것으로 처리한다. 저장은 SET.key[id] = 바꾼 키 ('' = 없음) */
var KB_LIST=[
  ['이동'],['KeyW','위로','KeyW'],['KeyS','아래로','KeyS'],['KeyA','왼쪽','KeyA'],['KeyD','오른쪽','KeyD'],['ShiftLeft','달리기','ShiftLeft'],['KeyC','살금걸음 · 보트 시동','KeyC'],
  ['바로 쏘기 (들고 있는 무기는 그대로)'],['QuickSec','보조무기 바로 쏘기',''],['QuickP1','주무기 1 바로 쏘기',''],['QuickP2','주무기 2 바로 쏘기',''],['MeleeHold','칼 바로 휘두르기','MouseR'],['KeyV','칼 바로 휘두르기 (보조 키)','KeyV'],['KeyQ','투척','KeyQ'],['KeyG','지뢰 설치','KeyG'],['KeyH','치료','KeyH'],
  ['무기'],['Digit1','주무기 1 들기','Digit1'],['Digit2','주무기 2 들기','Digit2'],['Digit3','보조무기 들기','Digit3'],['Digit4','칼 들기','Digit4'],['Next','다음 무기',''],['Prev','이전 무기',''],['KeyR','재장전','KeyR'],['KeyT','탄종 전환','KeyT'],['KeyI','연발/단발','KeyI'],['KeyJ','화살 종류','KeyJ'],['KeyZ','투척 종류','KeyZ'],['KeyX','지뢰 위력','KeyX'],
  ['그 밖에'],['KeyE','수색 · 사용','KeyE'],['KeyF','자동 획득','KeyF'],['Tab','가방','Tab'],['KeyK','수리','KeyK'],['KeyY','팀원 치료','KeyY'],['KeyU','줄 치료템 선택','KeyU'],['KeyB','지뢰 투하 (드론)','KeyB'],['KeyN','드론 소음','KeyN'],['Scout','동료 수색 지시','MouseM'],['KeyM','소리 끄기','KeyM']
];
var KB_NAMES={MouseR:'우클릭',MouseM:'휠 클릭',Mouse4:'마우스 뒤로',Mouse5:'마우스 앞으로',ShiftLeft:'왼쪽 Shift',ShiftRight:'오른쪽 Shift',Space:'스페이스',Tab:'Tab',CapsLock:'CapsLock',AltLeft:'왼쪽 Alt',AltRight:'오른쪽 Alt',Enter:'Enter',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'};
var kbHeld={},kbWait=null,kbMsg='';
function kbName(c){return !c?'없음':KB_NAMES[c]||c.replace(/^Key|^Digit/,'').replace(/^Numpad/,'숫자패드 ')}
function kbGet(id){var v=SET.key[id];if(v!=null)return v;for(var i=0;i<KB_LIST.length;i++)if(KB_LIST[i][0]===id)return KB_LIST[i][2];return ''}
/* 눌린 키 → 동작 id. 어느 동작에도 없으면: 원래 그 키를 쓰던 동작이 다른 키로 옮겨 갔을 때는 무시, 아니면 그대로 통과 */
function kbAct(code){
  var i,e;for(i=0;i<KB_LIST.length;i++){e=KB_LIST[i];if(e.length>1&&kbGet(e[0])===code)return e[0]}
  if(code==='ShiftRight'&&kbGet('ShiftLeft')==='ShiftLeft')return 'ShiftLeft';
  for(i=0;i<KB_LIST.length;i++){e=KB_LIST[i];if(e.length>1&&(e[0]===code||e[2]===code))return null}
  return /^Mouse/.test(code)?null:code;
}
function kbCan(){return state==='raid'&&!paused&&P&&!P.downed&&!(R&&R.spec)}
function kbDown(code){
  var a=kbAct(code);if(!a)return;kbHeld[code]=a;
  if(a==='MeleeHold'){if(kbCan()){mouse.r=true;if(P.fireT<=0&&!P.heal)knifeAttack()}}
  else if(a==='QuickSec')quickFire(2);
  else if(a==='QuickP1')quickFire(0);
  else if(a==='QuickP2')quickFire(1);
  else if(a==='Next'||a==='Prev'){if(kbCan()&&!btPowered()&&!cnDriving())cycleWeapon(a==='Next'?1:-1)}
  else if(a==='Scout'){if(kbCan()&&R.map.ally)commandAllyScout(cam.x+(mouse.x-CW/2)/SC,cam.y+(mouse.y-CH/2)/SC)}
  else{keys[a]=true;onKey(a)}
}
function kbUp(code){
  var a=kbHeld[code]||kbAct(code);delete kbHeld[code];if(!a)return;
  if(a==='MeleeHold')mouse.r=false;
  else{keys[a]=false;if(a==='KeyQ'&&throwCharging&&TI.on){throwCharging=false;throwThr()}}
}
/* 다른 무기를 든 채로 slot(0·1 주무기, 2 보조무기)의 무기를 한 발 쏜다. 발사 간격·재장전은 그 무기 따로 센다 */
function quickFire(slot){
  if(!kbCan()||P.heal||lootC||hatchBlock())return;
  var w=P.w[slot];if(!w){toast((slot===2?'보조무기':'주무기 '+(slot+1))+'가 없습니다','#e8a33a');return}
  var d=WEAP[w.id],held=P.cur===slot;
  P.qcd=P.qcd||[0,0,0];if(P.qcd[slot]>0||(held&&P.fireT>0))return;
  if(!d.free&&w.mag.n<=0){if(held)startReload();else quickReload(slot);return}
  var ft=P.fireT;actx();fire(w);P.qcd[slot]=d.delay;
  if(!held)P.fireT=Math.max(ft,.08);
  if(P.rel&&P.rel.w===w&&P.rel.shell)P.rel=null;
  if(!d.free&&w.mag.n<=0&&!held)quickReload(slot);
}
function quickReload(slot){
  var w=P.w[slot],d=WEAP[w.id];P.qr=P.qr||[null,null,null];if(P.qr[slot])return;
  var c=w.sel;if(ammoCount(d.cal,c)<=0){c=0;for(var k=6;k>=1;k--)if(ammoCount(d.cal,k)>0){c=k;break}}
  if(!c){toast(d.name+' · 탄약이 없습니다','#e0533f');return}
  var need=d.mag-w.mag.n;
  P.qr[slot]={w:w,c:c,t:0,dur:d.shell?d.reload*Math.ceil(need/(d.ins||1)):d.reload};
  toast(d.name+' 재장전 중…','#d9d6c3');
}
function updQuick(dt){
  var i;if(P.qcd)for(i=0;i<3;i++)if(P.qcd[i]>0)P.qcd[i]-=dt;
  if(!P.qr)return;
  for(i=0;i<3;i++){var q=P.qr[i];if(!q)continue;
    if(P.w[i]!==q.w||P.cur===i||P.downed){P.qr[i]=null;continue} /* 그 무기를 들면 평소 재장전(R)으로 */
    q.t+=dt;if(q.t<q.dur)continue;
    var d=WEAP[q.w.id];
    if(q.w.mag.n>0&&q.w.mag.cls!==q.c){var back={k:'ammo',cal:d.cal,c:q.w.mag.cls,n:q.w.mag.n};q.w.mag.n=0;if(!addToInv(back))dropItem(back)}
    var got=removeAmmo(d.cal,q.c,d.mag-q.w.mag.n);q.w.mag.n+=got;q.w.mag.cls=q.c;q.w.sel=q.c;P.qr[i]=null;sfxTick(420,.07,.08);
    if(!$('inv').hidden)renderInv();
  }
}
function kbRows(){
  var h='<div class="setsec">마우스 휠</div><div class="btns">'+[[0,'시야 확대·축소'],[1,'무기 바꾸기']].map(function(x){return '<button type="button" class="btn'+(SET.wheel===x[0]?' primary':'')+'" data-wh="'+x[0]+'" aria-pressed="'+(SET.wheel===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>';
  if(SET.wheel===1)h+='<div class="hint" style="margin:0 0 6px">Shift + 휠을 돌리면 시야가 바뀝니다.</div>';
  h+='<div class="setsec">키 설정 (누르고 새 키나 마우스 버튼 입력 · Esc 취소 · Delete 비우기)</div><div class="hint" style="margin:0 0 6px">'+(kbMsg||'좌클릭(사격)과 Esc(정지)는 고정입니다. 예: 보조무기 바로 쏘기 → 우클릭')+'</div>';
  KB_LIST.forEach(function(e){
    if(e.length<2){h+='<div class="setsec">'+e[0]+'</div>';return}
    h+='<div class="setrow"><span class="sn">'+e[1]+'</span><button type="button" class="btn sm'+(kbWait===e[0]?' primary':'')+'" data-kb="'+e[0]+'">'+(kbWait===e[0]?'키를 누르세요…':kbName(kbGet(e[0])))+'</button></div>';
  });
  return h+'<div class="btns"><button type="button" class="btn" data-kbreset="1">키 설정 초기화</button></div>';
}
function kbRedraw(){var box=$('setBox').parentNode,s=$('settings'),a=s.scrollTop,b=box.scrollTop;renderSettings();s.scrollTop=a;box.scrollTop=b}
function kbAssign(code){
  var id=kbWait,old=kbGet(id),lost='';kbWait=null;
  if(code)KB_LIST.forEach(function(e){if(e.length>1&&e[0]!==id&&kbGet(e[0])===code){SET.key[e[0]]=old;lost=e[1]}});
  SET.key[id]=code;
  kbMsg=lost?'‘'+lost+'’ 에 있던 키라서 서로 바꿨습니다 ('+lost+' → '+kbName(old)+')':'';
  saveSet();kbRedraw();
}
var KB_BTN={1:'MouseM',2:'MouseR',3:'Mouse4',4:'Mouse5'};
window.addEventListener('keydown',function(e){
  if(!kbWait)return;e.preventDefault();e.stopImmediatePropagation();
  if($('settings').hidden){kbWait=null;return}
  if(e.code==='Escape'){kbWait=null;kbRedraw();return}
  if(e.code==='Delete'||e.code==='Backspace'){kbAssign('');return}
  if(/^(Control|Meta|OS|F\d)/.test(e.code)){kbMsg='Ctrl · 윈도우(⌘) 키 · F1~F12 는 지정할 수 없습니다';kbRedraw();return}
  kbAssign(e.code);
},true);
window.addEventListener('mousedown',function(e){
  if(!kbWait||$('settings').hidden||!KB_BTN[e.button])return;e.preventDefault();e.stopImmediatePropagation();kbAssign(KB_BTN[e.button]);
},true);
window.addEventListener('mouseup',function(e){if(e.button>2&&(state==='raid'||!$('settings').hidden))e.preventDefault()},true);
$('settings').addEventListener('contextmenu',function(e){e.preventDefault()});
function renderSettings(){
  var h='<h2>설정</h2><p class="why">변경 즉시 저장됩니다 · Esc 로 닫습니다.</p>';
  h+='<div class="setsec">소리</div>';
  h+=setRow('snd','all','전체 소리','끄면 아래 항목과 관계없이 모두 꺼집니다 · 게임 중 M 키로도 전환');
  h+=volRow('gun','gv','총소리','내 총 · 적 · 아군 총 발사음');
  h+=volRow('fx','fv','효과음','폭발 · 투척 · 상호작용 · 피격 등 총소리를 뺀 나머지 소리');
  h+='<div class="setsec">사거리 표시 (게임 화면에 겹쳐 그립니다 · 1m = 12px)</div>';
  h+=setRow('rng','me','내 총 유효사거리','들고 있는 총의 사거리를 초록 점선 원과 조준선 거리(m)로 표시');
  h+=setRow('rng','foe','적 총 유효사거리','보이는 적이 든 총의 사거리를 붉은 점선 원으로 표시');
  h+=setRow('rng','knife','내 근접 공격 범위','칼 공격이 닿는 부채꼴(반경 64)을 표시');
  h+=setRow('rng','foeM','적 근접 공격 범위','근접 전용·탄이 떨어진 적의 타격 반경(36)을 표시');
  h+=setRow('rng','noise','내 소음 반경','지금 내 행동(걷기·달리기·살금걸음)이 적에게 들리는 거리를 표시');
  h+=setRow('rng','snd','소리 인식 거리 (원)','소리가 날 때마다 그 소리가 들리는 거리를 0.3초간 원으로 표시 (걷기 등 지속되는 소리는 깜빡이지 않고 계속 표시) (청록=내 소리 · 주황=스캐브가 듣는 거리 · 노랑=내가 듣는 스캐브 소리)');
  h+='<div class="setsec">알림</div><div class="hint" style="margin:0 0 6px">'+(window.XZN?XZN.status():'')+'</div>';
  h+=setRow('ntf','on','알림 사용','처음 켤 때 브라우저가 허용 여부를 물어봅니다');
  h+=setRow('ntf','mail','우편·선물 도착','친구가 보낸 선물이나 쪽지가 도착했을 때');
  h+=setRow('ntf','req','친구 요청','친구 요청이나 수락이 왔을 때');
  h+=setRow('ntf','inv','방 초대','친구가 멀티 방에 초대했을 때');
  h+=setRow('ntf','chat','멀티 채팅','멀티 방에서 다른 사람이 채팅을 보냈을 때');
  h+='<div class="setsec">섬광 색 (섬광탄에 맞았을 때 내 화면)</div><div class="btns">'+[[0,'흰색'],[1,'검은색']].map(function(x){return '<button type="button" class="btn'+(SET.scr.dark===x[0]?' primary':'')+'" data-fc="'+x[0]+'" aria-pressed="'+(SET.scr.dark===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>';
  h+='<div class="setsec">쉐이더'+(SFX.ok?' (고급은 그래픽 성능을 더 씁니다 · F8 켜고 끄기)':' · 사용 불가 (WebGL 차단)')+'</div><div class="btns">'+[[0,'끄기'],[1,'기본'],[2,'✨ 고급']].map(function(x){var cur=!SFX.on?0:SFX.hq&&SFX.hqOk?2:1,dis=!SFX.ok||(x[0]===2&&!SFX.hqOk);return '<button type="button" class="btn'+(SFX.ok&&cur===x[0]?' primary':'')+'" data-sh="'+x[0]+'" aria-pressed="'+(cur===x[0])+'"'+(dis?' disabled':'')+'>'+x[1]+'</button>'}).join('')+'</div>';
  h+='<div class="setsec">화면</div><div class="btns"><button class="btn" id="setAuto" type="button">'+(GFX.auto?'자동 화질(60fps 유지) 켜짐 · 누르면 끄기':'자동 화질 꺼짐 · 누르면 켜기')+'</button>'+(GFX.auto?'':'<button class="btn" id="setQ" type="button">화질 고정 '+GFX.q+'/'+GFX.max+' · 누르면 변경</button>')+'<button class="btn" id="setGtex" type="button">'+(GTEX&&!GFX.flat?'바닥 질감 켜짐 · 누르면 끄기':GFX.flat?'바닥 질감 꺼짐 (입체 효과 꺼짐과 연동)':'바닥 질감 꺼짐 · 누르면 켜기')+'</button><button class="btn" id="setFlat" type="button">'+(GFX.flat?'입체 효과 꺼짐 · 누르면 켜기':'입체 효과 켜짐 · 누르면 끄기')+'</button></div>';
  h+=packRows();
  h+=kbRows();
  h+='<div class="setsec">도움말</div><div class="btns"><button class="btn" id="setTut" type="button">튜토리얼 다시 보기</button><button class="btn" id="setTutMap" type="button">🎯 연습 맵 열기</button></div>';
  h+='<div class="btns" style="margin-top:14px"><button class="btn primary" id="setClose" type="button">닫기</button></div>';
  $('setBox').innerHTML=h;
}
function openSettings(){renderSettings();$('settings').hidden=false}
function closeSettings(){kbWait=null;kbMsg='';$('settings').hidden=true}
$('settings').addEventListener('click',function(e){
  var t=e.target.closest('button');if(!t)return;
  if(t.id==='setClose'){closeSettings();return}
  if(t.dataset.kb){kbWait=t.dataset.kb;kbMsg='';kbRedraw();return}
  if(t.dataset.kbreset){SET.key={};kbWait=null;kbMsg='기본 키로 되돌렸습니다';saveSet();kbRedraw();return}
  if(t.dataset.wh){SET.wheel=+t.dataset.wh;saveSet();kbRedraw();return}
  if(t.dataset.pk){try{packClick(t)}catch(e){window.__xzErr('리소스팩 버튼',e)}return}
  if(t.id==='setAuto'){gfxAutoToggle();renderSettings();return}
  if(t.id==='setQ'){gfxManual();renderSettings();return}
  if(t.id==='setGtex'){gtexToggle();renderSettings();return}
  if(t.id==='setFlat'){flatToggle();renderSettings();return}
  if(t.dataset.sh){SFX.set(+t.dataset.sh);renderSettings();return}
  if(t.id==='setTut'){closeSettings();if(state==='menu')tutStart();else toast('튜토리얼은 메인 화면에서 볼 수 있습니다');return}
  if(t.id==='setTutMap'){closeSettings();if(state==='menu')startTutorialRaid();else toast('연습 맵은 메인 화면에서 열 수 있습니다');return}
  if(t.dataset.fc){SET.scr.dark=+t.dataset.fc;saveSet();renderSettings();return}
  if(t.dataset.sg==='ntf'&&t.dataset.sk==='on'&&!SET.ntf.on){ /* v304: 켤 때 브라우저 알림 권한 요청 */
    if(!window.XZN){return}
    XZN.enable(function(ok){SET.ntf.on=ok?1:0;saveSet();renderSettings()});return}
  if(t.dataset.sg){var g=t.dataset.sg,k=t.dataset.sk;SET[g][k]=SET[g][k]?0:1;saveSet();renderSettings()}
});
$('settings').addEventListener('input',function(e){
  var t=e.target;if(!t.dataset||!t.dataset.sv)return;
  SET.snd[t.dataset.sv]=+t.value;var l=$('sv_'+t.dataset.sv);if(l)l.textContent=t.value+'%';saveSet();
});
$('settings').addEventListener('change',function(e){
  var t=e.target;if(t.dataset&&t.dataset.pf){try{packFile(t)}catch(e){window.__xzErr('리소스팩 불러오기',e)}return}if(!t.dataset||!t.dataset.sv)return;
  if(t.dataset.sv==='gv')sfxShot(1500,.14,.12);else sfxTick(620,.12,.1,'square');
});
$('quickStart').addEventListener('click',function(){
  if(state!=='menu'){qsFloat('지금은 출격할 수 없습니다 · 메인 화면으로 돌아온 뒤 다시 눌러주세요','#e8a33a');return}
  startRaid();
  if(state==='menu'){var hm=$('hubMsg');qsFloat(hm&&hm.textContent?hm.textContent:'출격 조건을 확인하세요','#e0533f');qsSync()}
});
/* ===== v373: 연습 게임 — 지금 장비 그대로 실제 맵에 출격하되, 끝나면 저장을 출격 전으로 되돌린다 (잃는 것도 얻는 것도 없음). 시드는 선택 ===== */
var PR=null,prText=''; /* PR = 연습 중일 때의 출격 전 저장 사본 */
function prRowHtml(where){return '<div class="prow prow-'+where+'"><input class="prSeed" type="text" maxlength="24" autocomplete="off" placeholder="맵 시드 (선택)" aria-label="연습 게임 맵 시드 (비우면 무작위)" value="'+vwEsc(prText)+'"><button type="button" class="btn sm prGo">🧪 연습 게임</button></div>'}
/* 빈칸 = 무작위, 0~4294967295 숫자 = 그대로(기록의 시드와 같은 값), 그 밖의 글자 = 글자에서 만든 숫자 */
function prSeedOf(t){
  t=String(t||'').trim();if(!t)return (Math.random()*4294967296)>>>0;
  if(/^\d{1,10}$/.test(t)&&+t<=4294967295)return +t>>>0;
  var h=2166136261;for(var i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return h>>>0;
}
function prStart(seed){
  if(state!=='menu'||window.__mpOn){qsFloat('지금은 연습을 시작할 수 없습니다 · 메인 화면에서 눌러주세요','#e8a33a');return}
  normSave();fixLD();
  PR={save:JSON.stringify(SAVE),ld:JSON.stringify(LD),seed:seed};
  window.__noPersist=true;window.__prOn=true;window.__prSeed=seed;
  try{startRaid()}catch(e){prRestore();throw e}finally{window.__prOn=false;window.__prSeed=null}
  if(state!=='raid'){prRestore();var hm=$('hubMsg');qsFloat(hm&&hm.textContent?hm.textContent:'출격 조건을 확인하세요','#e0533f');return}
  R.practice=true;
  toast('연습 게임 · 죽거나 포기해도 잃지 않고, 얻은 것도 남지 않습니다 · 맵 시드 '+seed,'#4fd1c5');
}
function prRestore(){
  if(!PR)return;var k=PR;PR=null;
  var o=JSON.parse(k.save),zm=SAVE.zoom,tc=SAVE.touch;
  Object.keys(SAVE).forEach(function(n){delete SAVE[n]});Object.keys(o).forEach(function(n){SAVE[n]=o[n]});
  LD=JSON.parse(k.ld);
  SAVE.zoom=zm;SAVE.touch=tc;SAVE.set=SET; /* 연습 중에 바꾼 설정·배율은 유지 */
  window.__noPersist=false;persist();
}
/* v374: 연습 게임에서만 게임 시간 속도를 바꾼다. d=-1 느리게, 1 빠르게, 0 원래 속도 */
var PR_SPEEDS=[.25,.5,1,1.5,2,3,5];
function prSpeed(d){
  if(!R||!R.practice||state!=='raid')return;
  var i=PR_SPEEDS.indexOf(R.tspd||1);
  R.tspd=d?PR_SPEEDS[clamp(i+d,0,PR_SPEEDS.length-1)]:1;
  updateHUD();
}
['spdDn','spdVal','spdUp'].forEach(function(id,i){$(id).addEventListener('click',function(){prSpeed(i-1);$('stage').focus()})});
/* 결과 화면 문구를 연습용으로 바꾼다 */
function prResult(h){
  return h.replace('가지고 있던 모든 무장과 아이템을 잃었습니다.','연습이라 아무것도 잃지 않았습니다.')
    .replace('모든 장비가 보관함에 반입되었습니다.','연습이라 얻은 물건은 보관함에 들어가지 않습니다.')
    .replace('을 잃었습니다 (탈출 실패)','(연습이라 지참금은 그대로)')
    .replace('잃은 장비 총가치','연습에서 걸었던 장비 가치').replace('−₩','₩')
    .replace('<div class="btns">','<p class="why" style="color:#4fd1c5">🧪 연습 게임 · 맵 시드 <b>'+PR.seed+'</b></p><div class="btns"><button class="btn" id="prAgain" type="button" data-seed="'+PR.seed+'">같은 시드로 다시</button>');
}
/* 결과 화면 없이 메인으로 빠져나간 경우의 안전장치 */
setInterval(function(){if(PR&&state==='menu')prRestore()},700);
(function(){
  var q=$('quickStart');if(q)q.insertAdjacentHTML('afterend',prRowHtml('quick'));
  document.addEventListener('input',function(e){
    var t=e.target;if(!t.classList||!t.classList.contains('prSeed'))return;
    prText=t.value;var l=document.querySelectorAll('.prSeed');for(var i=0;i<l.length;i++)if(l[i]!==t)l[i].value=prText;
  });
  document.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('.prGo');if(t){prStart(prSeedOf(prText));return}
    if(e.target.id==='prAgain'){var sd=+e.target.getAttribute('data-seed');HUB.tab='stash';HUB.confirm='';state='menu';$('result').hidden=true;$('menu').hidden=false;R=null;P=null;renderHub();prStart(sd)}
  });
})();
$('setBtn').addEventListener('click',openSettings);
$('pSet').addEventListener('click',openSettings);
