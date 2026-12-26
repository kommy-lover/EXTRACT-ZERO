'use strict';
/* ===== v445: 제식 세트 (티켓) =====
   v446: 티켓 종류 × 성향(화력·생존·균형)마다 세트가 하나씩 정해져 있고(SAVE.tk.r), 구성이 전부 보인다. 마음에 안 들면
   돈을 내고 화력·생존·균형 세트를 각각 통째로 다시 뽑는다. '출격 준비'로 걸면(SAVE.issue) 다음 출격 때 평소 장비 대신 그 세트만 들고 나간다(보관함 장비는 그대로).
   티켓은 실제로 출격할 때 1장 쓰고, 그때 그 세트는 비워져 다음에는 새로 뽑힌다. 탈출해서 가져오면 내 것, 죽으면 사라진다.
   기본 티켓은 2시간마다 자동 보급 + 관리자 지급, 고급·정예·특수는 관리자 지급만(hr:0). 보유 한도를 넘는 티켓은 티켓 우편함(SAVE.tk.m = 종류별 [도착 시각, 장수])으로 가고 7일 안에 안 받으면 삭제된다. */
var ISS_T={
  b:{name:'기본 제식',col:'#79b665',cap:100000,max:5,hr:2,fee:5000},
  a:{name:'고급 제식',col:'#4aa3e0',cap:200000,max:3,hr:0,fee:15000},
  e:{name:'정예 제식',col:'#e8a33a',cap:500000,max:2,hr:0,fee:40000},
  x:{name:'특수 제식',col:'#c774e8',cap:1000000,max:2,hr:0,fee:80000}
};
var ISS_S={f:'화력 중심',s:'생존 중심',b:'균형'};
/* 등급 범위 [최소,최대]: h 헬멧 · ar 방탄복 · pk 배낭 · rg 리그 · am 총알 / w 주무기 후보 · sd 보조무기 후보 · mg 예비탄(탄창 몇 개분) · md 치료템 묶음 후보 */
var ISS_P={
  b:{f:{h:[1,2],ar:[1,2],pk:[1,2],rg:[1,1],am:[1,2],w:['ak74','aks74u','smg','uzi','mac10','mp5'],sd:['glock','makarov'],mg:4,md:[{bandage:2,ifak:1},{gauze:3,trauma:2},{bandage:3,pain:1}]},
     s:{h:[1,2],ar:[2,2],pk:[1,2],rg:[1,2],am:[1,2],w:['smg','uzi','shot','mini14','mosin','garand','mp5'],mg:3,md:[{bandage:3,ifak:2},{bandage:4,pain:2},{trauma:3,gauze:4}]},
     b:{h:[1,2],ar:[1,2],pk:[1,2],rg:[1,2],am:[1,2],w:['smg','uzi','mp5','mini14','aks74u','mosin'],mg:4,md:[{bandage:2,ifak:1},{bandage:3,trauma:2},{ifak:1,gauze:3}]}},
  a:{f:{h:[1,2],ar:[1,2],pk:[1,2],rg:[1,2],am:[2,4],w:['ak74','famas','brksmg','mac10','uzi','aks74u','smg','mp5'],sd:['glock','makarov','m1911'],mg:6,md:[{bandage:2,ifak:1},{gauze:3,trauma:2},{bandage:3,pain:1}]},
     s:{h:[2,3],ar:[2,3],pk:[2,3],rg:[2,3],am:[2,3],w:['smg','uzi','shot','mini14','mosin','garand','mp5'],mg:4,md:[{bandage:3,ifak:3,trauma:1},{bandage:4,ifak:2,pain:2},{trauma:4,ifak:2,gauze:4}]},
     b:{h:[2,3],ar:[2,3],pk:[2,3],rg:[1,2],am:[2,3],w:['ar','mp5','mini14','aks74u','spas','smg','sks'],mg:5,md:[{bandage:2,ifak:2},{bandage:3,trauma:3},{ifak:1,pain:2,gauze:3}]}},
  e:{f:{h:[2,3],ar:[2,3],pk:[3,4],rg:[3,4],am:[3,5],w:['scarh','hk416','rpk74','vector','aa12','lmg','m60','p90','honey'],sd:['deagle','anaconda','g18'],mg:6,md:[{bandage:2,ifak:2},{ifak:1,adren:2},{trauma:3,pain:2}]},
     s:{h:[4,5],ar:[4,5],pk:[3,4],rg:[3,4],am:[3,4],w:['ar','m14','mp5','spas','sks','asval','kar98','mp7'],mg:4,md:[{bandage:3,grizzly:2,surg:1,pain:2},{grizzly:3,surg:1,ifak:2},{bandage:3,surg:2,pain:3}]},
     b:{h:[3,4],ar:[3,4],pk:[3,4],rg:[3,4],am:[3,4],w:['hk416','m14','famas','vector','scarh','ar','mp7','saiga'],mg:5,md:[{bandage:2,grizzly:2,pain:1},{ifak:3,surg:1},{grizzly:1,adren:2,pain:2}]}},
  x:{f:{h:[4,5],ar:[4,5],pk:[4,5],rg:[4,5],am:[4,6],w:['hk416a','xm7','mg3','mk48','minigun','m110','awm','axmc','usas','negev'],sd:['revolver','deagle'],mg:6,md:[{grizzly:2,adren:2},{surg:2,adren:2},{blood:1,adren:3}]},
     s:{h:[5,6],ar:[5,6],pk:[4,5],rg:[4,5],am:[4,5],w:['hk416','hk416a','scarh','asval','vss','xm7','m110','sr25'],mg:5,md:[{grizzly:3,surg:3,blood:3},{surg:4,blood:3,adren:2},{grizzly:3,blood:4,pain:3}]},
     b:{h:[4,5],ar:[4,5],pk:[4,5],rg:[4,5],am:[4,5],w:['xm7','hk416a','m110','sr25','mg3','vss','lmgap','scarh','hk416'],mg:5,md:[{grizzly:2,surg:1,adren:1},{blood:2,grizzly:2},{surg:2,adren:2,pain:2}]}}
};
/* 투척류(상점 판매품만): 성향별 [기본, 고급, 정예, 특수] 개수 */
var ISS_THR={f:{tShopFrag:[1,2,3,4],tShopFlash:[0,0,1,1]},s:{tShopSmoke:[1,1,2,2],tShopFlash:[0,1,1,2]},b:{tShopFrag:[1,1,2,2],tShopSmoke:[0,1,1,1],tShopFlash:[0,0,0,1]}};
function issThr(k,s){var i={b:0,a:1,e:2,x:3}[k],o={};Object.keys(ISS_THR[s]).forEach(function(id){var n=ISS_THR[s][id][i];if(n)o[id]=n});return o}
var ISS_MAIL_MAX=999,ISS_TTL=7*864e5;

function issTk(){
  var t=SAVE.tk;
  if(!t||typeof t!=='object')t=SAVE.tk={n:{b:1},m:{},t:{},r:{}};
  if(!t.n)t.n={};if(!t.m)t.m={};if(!t.t)t.t={};if(!t.r)t.r={};
  Object.keys(t.m).forEach(function(k){if(typeof t.m[k]==='number')t.m[k]=t.m[k]>0?[[Date.now(),t.m[k]]]:[]}); /* v445 저장: 장수만 있었다 */
  return t;
}
function issMailN(k){var now=Date.now();return (issTk().m[k]||[]).reduce(function(a,x){return a+(now-x[0]<ISS_TTL?x[1]:0)},0)}
/* 7일 지난 티켓 우편 삭제. 지운 게 있으면 true */
function issPurge(){
  var t=issTk(),now=Date.now(),ch=false;
  Object.keys(t.m).forEach(function(k){var a=t.m[k],b=a.filter(function(x){return x[1]>0&&now-x[0]<ISS_TTL});if(b.length!==a.length){t.m[k]=b;ch=true}});
  return ch;
}
/* 티켓 지급: 한도까지는 보유, 넘치면 우편함(at = 도착 시각). 우편함으로 간 수를 돌려준다 */
function issAdd(k,n,at){
  if(!ISS_T[k]||!(n>=1))return 0;
  var t=issTk(),have=t.n[k]|0,put=Math.max(0,Math.min(Math.floor(n),ISS_T[k].max-have)),over=Math.floor(n)-put;
  t.n[k]=have+put;
  over=Math.min(over,ISS_MAIL_MAX-issMailN(k));
  if(over<=0||(at&&Date.now()-at>=ISS_TTL))return 0; /* 도착한 지 7일이 지난 우편은 만들자마자 삭제 */
  (t.m[k]||(t.m[k]=[])).push([at||Date.now(),over]);
  return over;
}
/* 자동 보급. 바뀐 게 있으면 true */
function issTick(){
  if(!ISS_T||window.__noPersist)return false;
  var t=issTk(),now=Date.now(),ch=issPurge(),mailed=0;
  Object.keys(ISS_T).forEach(function(k){
    var per=ISS_T[k].hr*36e5,last=+t.t[k];
    if(!per)return;
    if(!(last>0)||last>now){t.t[k]=now;ch=true;return}
    var c=Math.floor((now-last)/per);if(c<1)return;
    var i=1,free=Math.max(0,ISS_T[k].max-(t.n[k]|0)),fill=Math.min(c,free);
    if(fill){issAdd(k,fill);i+=fill}
    i=Math.max(i,c-Math.ceil(ISS_TTL/per)); /* 오래 비운 경우: 어차피 삭제될 것은 건너뛴다 */
    for(;i<=c;i++)mailed+=issAdd(k,1,last+i*per);
    t.t[k]=last+c*per;ch=true;
  });
  /* v454: 한도가 바뀌기 전에 뽑아 둔 세트는 지금 한도로 다시 뽑는다 (출격 준비해 둔 세트 포함) */
  Object.keys(t.r).forEach(function(x){var o=t.r[x];if(o&&ISS_T[o.tier]&&o.lim!==ISS_T[o.tier].cap){delete t.r[x];ch=true}});
  var q=SAVE.issue;if(q&&ISS_T[q.tier]&&q.lim!==ISS_T[q.tier].cap){var nq=issSet(q.tier,q.style);if(nq){if(q.v!==2)issAdd(q.tier,1);SAVE.issue=nq;ch=true}}
  /* 투척류가 생기기 전에 뽑아 둔 세트에는 채워 준다 */
  Object.keys(t.r).map(function(x){return t.r[x]}).concat(SAVE.issue||[]).forEach(function(o){if(o&&!o.th&&ISS_T[o.tier]&&WEAP[o.w]){o.th=issThr(o.tier,o.style);o.val=issValue(o);ch=true}
    if(o&&!o.fill&&ISS_T[o.tier]&&WEAP[o.w]){issTopUp(o);ch=true}});
  Object.keys(ISS_T).forEach(function(k){
    if((t.n[k]|0)>0)Object.keys(ISS_S).forEach(function(s){var had=t.r[k+s];if(issSet(k,s)!==had)ch=true});
  });
  if(ch)persist();
  if(mailed)hubMsg('보유 한도를 넘은 제식 티켓 '+mailed+'장이 우편함에 도착했습니다 (7일 안에 받으세요)','#e8a33a');
  return ch;
}
/* 티켓 우편함 → 보유 (한도까지만, 오래된 것부터) */
function issClaim(k){
  var t=issTk(),T=ISS_T[k];if(!T)return 0;
  issPurge();
  var have=issMailN(k),q=Math.max(0,Math.min(have,T.max-(t.n[k]|0))),left=q;
  if(!q){persist();hubMsg(have?T.name+' 티켓이 이미 가득 찼습니다 ('+T.max+'장)':'받을 티켓이 없습니다','#e8a33a');return 0}
  t.m[k].sort(function(a,b){return a[0]-b[0]}).forEach(function(x){var m=Math.min(x[1],left);x[1]-=m;left-=m});
  issPurge();t.n[k]=(t.n[k]|0)+q;persist();hubMsg(T.name+' 티켓 '+q+'장을 받았습니다','#79b665');return q;
}
/* ---- 세트 뽑기 ---- */
function issAmmoN(wid,mags){
  var d=WEAP[wid],c=CAL[d.cal];
  var lo=(c.sh||/^g12/.test(d.cal))?24:c.hv?20:40,hi=d.mag>=75?d.mag*2:(c.sh||/^g12/.test(d.cal))?48:240;
  return Math.round(clamp(d.mag*mags,lo,Math.max(lo,hi)));
}
function issRoll1(k,s){
  var p=ISS_P[k][s],g=function(r){return ri(r[0],r[1])};
  var o={v:2,tier:k,style:s,helmet:g(p.h),armor:g(p.ar),pack:g(p.pk),rig:g(p.rg),cls:g(p.am),w:pick(p.w),sec:p.sd?pick(p.sd):null,ammo:{},med:Object.assign({},pick(p.md)),th:issThr(k,s)};
  return issFill(o);
}
/* 총이 정해지면 예비탄과 총 가치를 다시 계산 */
function issFill(o){
  var p=ISS_P[o.tier][o.style];o.ammo={};
  [o.w,o.sec].forEach(function(id){if(!id)return;var cal=WEAP[id].cal,n=id===o.sec?Math.min(issAmmoN(id,3),90):issAmmoN(id,p.mg);o.ammo[cal]=(o.ammo[cal]||0)+n});
  o.val=issValue(o);return o;
}
function issValue(o){
  var v=0;
  ['helmet','armor','pack','rig'].forEach(function(t){v+=GEAR[t].val[o[t]]});
  [o.w,o.sec].forEach(function(id){if(id)v+=WEAP[id].val+WEAP[id].mag*roundVal(WEAP[id].cal,o.cls)});
  Object.keys(o.ammo).forEach(function(c){v+=roundVal(c,o.cls)*o.ammo[c]});
  Object.keys(o.med).forEach(function(m){v+=MEDS[m].val*o.med[m]});
  Object.keys(o.th||{}).forEach(function(id){v+=THR[id].val*o.th[id]});
  return Math.round(v);
}
/* 한도에 남은 돈은 힐템과 총알로 채운다. 힐템은 따로 보관 한도 안에서만 늘리고(가방 칸을 안 씀), 총알은 총 탄약 칸에 들어간다 */
var ISS_EXTRA={b:['bandage','trauma','ifak','pain'],a:['bandage','trauma','ifak','pain','grizzly'],e:['ifak','pain','grizzly','adren','surg'],x:['grizzly','adren','surg','blood']};
function issTopUp(o){
  var cap=ISS_T[o.tier].cap,val=issValue(o),base={},spentA=0,spentM=0;
  Object.keys(o.ammo).forEach(function(c){base[c]=o.ammo[c]});
  function ammoOpts(lim){return Object.keys(o.ammo).filter(function(c){return o.ammo[c]+10<=lim(c)&&roundVal(c,o.cls)*10<=cap-val})}
  for(var i=0;i<600;i++){
    var A=ammoOpts(function(c){return base[c]*3}),M=ISS_EXTRA[o.tier].filter(function(m){return (o.med[m]||0)<MED_CAP[m]&&MEDS[m].val<=cap-val});
    if(!A.length&&!M.length)A=ammoOpts(function(){return 999}); /* 힐템이 다 찼으면 총알을 더 */
    if(!A.length&&!M.length)break;
    if(A.length&&(!M.length||spentA<=spentM)){var c=pick(A),cost=roundVal(c,o.cls)*10;o.ammo[c]+=10;val+=cost;spentA+=cost}
    else{var m=pick(M);o.med[m]=(o.med[m]||0)+1;val+=MEDS[m].val;spentM+=MEDS[m].val}
  }
  o.fill=1;o.lim=cap;o.val=issValue(o);return o;
}
/* 한도 안의 후보 중에서 고른다. 되도록 한도의 60% 이상을 채운 것 */
function issRoll(k,s){
  var cap=ISS_T[k].cap,ok=[],low=null;
  for(var i=0;i<300;i++){var o=issRoll1(k,s);if(!low||o.val<low.val)low=o;if(o.val<=cap)ok.push(o)}
  if(!ok.length)return low.val<=cap?issTopUp(low):null;
  var good=ok.filter(function(o){return o.val>=cap*(k==='b'?.35:.6)}) /* 기본은 싼 총도 고루 나오게 */;
  return issTopUp(pick(good.length?good:ok));
}
/* 이 종류·성향의 세트 (없으면 지금 뽑아 둔다. 출격해서 쓰기 전까지 그대로) */
function issSet(k,s){
  var r=issTk().r,o=r[k+s];
  if(!o||o.lim!==ISS_T[k].cap||!WEAP[o.w]||(o.sec&&!WEAP[o.sec])){o=issRoll(k,s);if(o)r[k+s]=o}
  return o;
}
function issDraw(k,s){
  var T=ISS_T[k],t=issTk();if(!T||!ISS_S[s])return;
  if(!((t.n[k]|0)>0)){hubMsg(T.name+' 티켓이 없습니다','#e0533f');return}
  issDrop(true);
  var o=issSet(k,s);if(!o){hubMsg('세트를 뽑지 못했습니다','#e0533f');return}
  SAVE.issue=o;persist();
  hubMsg(T.name+' · '+ISS_S[s]+' 세트 출격 준비 (₩'+fmt(o.val)+') · 티켓은 출격할 때 씁니다',T.col);
}
function issDrop(quiet){
  var o=SAVE.issue;if(!o)return;
  SAVE.issue=null;
  if(o.v!==2)issAdd(o.tier,1); /* v445 에서 티켓을 이미 쓰고 뽑아 둔 세트는 돌려준다 */
  persist();if(!quiet)hubMsg('제식 세트를 해제했습니다. 티켓은 그대로이고 세트 구성도 남아 있습니다','#e8a33a');
}
/* 리롤: 돈을 내고 그 성향의 세트 전체를 지금과 다른 구성으로. 출격 준비해 둔 세트면 같이 바뀐다 */
function issReroll(k,s){
  var T=ISS_T[k],t=issTk();if(!T||!ISS_S[s]||!t.r[k+s]||!((t.n[k]|0)>0))return;
  if(SAVE.cash<T.fee){hubMsg('리롤 비용 ₩'+fmt(T.fee)+'이 부족합니다','#e0533f');return}
  var cur=JSON.stringify(t.r[k+s]),n=null;
  for(var i=0;i<10;i++){n=issRoll(k,s);if(n&&JSON.stringify(n)!==cur)break}
  if(!n||JSON.stringify(n)===cur){hubMsg('다른 세트를 뽑지 못했습니다 (비용 없음)','#e8a33a');return}
  SAVE.cash-=T.fee;t.r[k+s]=n;
  if(SAVE.issue&&SAVE.issue.tier===k&&SAVE.issue.style===s){if(SAVE.issue.v!==2)issAdd(k,1);SAVE.issue=n}
  persist();hubMsg(ISS_S[s]+' 리롤 완료 −₩'+fmt(T.fee)+' · 가치 ₩'+fmt(n.val),T.col);
}
/* ---- 출격 ---- */
function issMyAmmo(){
  var o=SAVE.issue,out=[];
  Object.keys(o.ammo).forEach(function(cal){for(var i=0;i<60;i++)out.push({cal:cal,c:o.cls})});
  return out;
}
/* newPlayer 에서 보관함 반출 대신 부른다. 세트는 여기서 소모된다 */
function issEquip(p){
  var o=SAVE.issue;SAVE.issue=null;
  if(o.v===2){var t=issTk();t.n[o.tier]=Math.max(0,(t.n[o.tier]|0)-1);delete t.r[o.tier+o.style]} /* 티켓은 여기서 쓴다 */
  ['helmet','armor','pack','rig'].forEach(function(t){var g=mkGear(t,o[t]);p.eq[t]={c:g.c,dur:g.dur,max:g.max,uid:nid()}});
  function gun(id){var w=newW(id,o.cls);w.uid=nid();return w}
  p.w[0]=gun(o.w);if(o.sec)p.w[2]=gun(o.sec);
  p.mel=null;p.ga={};
  Object.keys(o.ammo).forEach(function(c){p.ga[c]={c:o.cls,n:o.ammo[c]}});
  p.pouch={};p.kitRem={};MEDNAMES.forEach(function(m){p.pouch[m]=o.med[m]||0});
  p.cur=0;p.issue=o.tier;
  P=p;Object.keys(o.th||{}).forEach(function(id){addToInv(thrItem(id,o.th[id]))});
}
/* ---- 화면 ---- */
function issLeft(k){
  var t=issTk(),ms=Math.max(0,(+t.t[k]||Date.now())+ISS_T[k].hr*36e5-Date.now()),m=Math.ceil(ms/6e4);
  return (m>=60?Math.floor(m/60)+'시간 ':'')+(m%60)+'분';
}
/* 세트 구성: 출격 준비 탭처럼 칸별 목록. 눌러서 펼친다 */
function issListHtml(o){
  function row(label,it,extra){
    var inf=itemInfo(it),rar=itemRar(it);
    return '<div class="sr slot" style="--rc:'+RC[rar]+'"><span class="t">'+label+'</span><span class="n">'+inf.name+(extra?' <b>'+extra+'</b>':'')+'<small>'+rarTxt(it,rar)+' · '+(inf.det||inf.sub)+'</small></span></div>';
  }
  function grp(name,body){return '<div class="sub" style="margin:8px 0 4px">'+name+'</div><div class="rows">'+body+'</div>'}
  var eq='';
  SLOTS.forEach(function(sl){
    var k=sl[0],it=null,g,id;
    if(GEAR[k]){g=mkGear(k,o[k]);it={k:'gear',t:k,c:g.c,dur:g.dur,max:g.max}}
    else{id=k==='w0'?o.w:k==='w2'?o.sec:null;if(id){it={k:'weapon',w:newW(id,o.cls)}}}
    if(it)eq+=row(sl[1],it);
  });
  var am=Object.keys(o.ammo).map(function(c){return row('총알',{k:'ammo',cal:c,c:o.cls,n:o.ammo[c]},'×'+o.ammo[c]+'발')}).join('');
  var med=Object.keys(o.med).map(function(m){return row('회복',{k:'med',id:m,n:o.med[m]},'×'+o.med[m])}).join('');
  var th=Object.keys(o.th||{}).map(function(id){return row('투척',thrItem(id,o.th[id]),'×'+o.th[id])}).join('');
  return grp('장비 슬롯',eq)+grp('탄약 (장전분 별도)',am)+(med?grp('회복',med):'')+(th?grp('투척류',th):'');
}
var ISS_SHORT={f:'화력',s:'생존',b:'균형'};
function issCardHtml(k,s){
  var T=ISS_T[k],t=issTk(),a=SAVE.issue,on=!!(a&&a.tier===k&&a.style===s),o=on?a:t.r[k+s],can=(t.n[k]|0)>0;
  if(!o||!WEAP[o.w])return '';
  var b=on?'<button type="button" class="btn sm" data-act="issDrop">해제</button>':'<button type="button" class="btn sm primary" data-act="issDraw" data-k="'+k+'" data-v="'+s+'"'+(!can?' disabled':'')+'>출격 준비</button>';
  b+='<button type="button" class="btn sm" data-act="issRe" data-k="'+k+'" data-v="'+s+'"'+(!can||SAVE.cash<T.fee?' disabled':'')+'>'+ISS_SHORT[s]+' 리롤 ₩'+fmt(T.fee)+'</button>';
  return '<div class="sr slot'+(on?' eq':'')+'" style="--rc:'+T.col+'"><span class="t">'+ISS_SHORT[s]+'</span><span class="n">'+ISS_S[s]+' · ₩'+fmt(o.val)+(on?' · <b style="color:'+T.col+'">출격 준비됨</b>':'')+'<small>'+WEAP[o.w].name+(o.sec?' + '+WEAP[o.sec].name:'')+'</small>'+'</span><span class="btns" style="flex-direction:column;align-items:stretch">'+b+'</span></div>'+
    foldBox('iss:'+k+s,ISS_SHORT[s]+' 세트 구성','',false,T.col,issListHtml(o));
}
function issPaneHtml(){
  if(!ISS_T)return '';
  var t=issTk(),o=SAVE.issue,h='',sum=0;
  if(o&&ISS_T[o.tier])h+='<div class="hint" style="color:#e8a33a">다음 출격은 <b>'+ISS_T[o.tier].name+' · '+ISS_S[o.style]+'</b> 세트만 들고 갑니다 (티켓 1장 사용). 아래에서 고른 장비·소모품은 보관함에 남습니다. 탈출해 가져오면 내 것이 되고, 죽으면 사라집니다.</div>';
  Object.keys(ISS_T).forEach(function(k){
    var T=ISS_T[k],n=t.n[k]|0,mail=issMailN(k);sum+=n;
    var b=mail?'<button type="button" class="btn sm primary" data-act="issMail" data-k="'+k+'"'+(n>=T.max?' disabled':'')+'>우편 '+mail+'장 받기</button>':'';
    h+='<div class="sr slot" style="--rc:'+T.col+'"><span class="t">티켓</span><span class="n">'+T.name+' '+n+' / '+T.max+'장<small>한도 ₩'+fmt(T.cap)+' · '+(T.hr?T.hr+'시간마다 1장 · 다음 보급 '+issLeft(k):'관리자 지급 전용')+'</small></span><span class="btns">'+b+'</span></div>';
    if(n||(o&&o.tier===k))Object.keys(ISS_S).forEach(function(s){h+=issCardHtml(k,s)});
  });
  return '<div class="pane"><h4>제식 세트<small>'+(o?'출격 준비됨':'티켓 '+sum+'장')+'</small></h4><div class="rows">'+h+'</div></div>';
}
/* 출격 준비 탭: 제식 세트를 골라 두었으면 그 세트를 가져간다고 알려 준다 */
function issBannerHtml(){
  var o=SAVE.issue;if(!ISS_T||!o||!ISS_T[o.tier]||!WEAP[o.w])return '';
  var T=ISS_T[o.tier];
  return '<div style="margin:0 0 10px;padding:10px 12px;border:2px solid '+T.col+';border-radius:6px;background:#1c2318">'+
    '<b style="color:'+T.col+';font-size:15px">🎫 제식 세트를 가져갑니다 · '+T.name+' '+ISS_S[o.style]+'</b>'+
    '<div style="margin-top:4px;font-size:12px;line-height:1.6;color:#d8dfcf">아래에서 고른 장비·소모품 대신 제식 세트(₩'+fmt(o.val)+')만 들고 출격합니다. 고른 장비는 보관함에 남고, 티켓 1장을 씁니다.</div>'+
    '<div class="btns" style="margin-top:8px"><button type="button" class="btn sm" data-act="tab" data-v="issue">제식 탭으로</button><button type="button" class="btn sm" data-act="issDrop">제식 해제</button></div>'+
    '<div style="margin-top:8px">'+foldBox('iss:banner','가져가는 것','',true,T.col,issListHtml(o))+'</div></div>';
}
/* 계정 우편함 화면에 티켓 우편을 같이 보여 준다 */
window.XZT={
  mail:function(){issPurge();var t=issTk();return Object.keys(ISS_T).filter(function(k){return issMailN(k)>0}).map(function(k){
    var first=Math.min.apply(null,t.m[k].map(function(x){return x[0]}));
    return {k:k,text:ISS_T[k].name+' 티켓 '+issMailN(k)+'장 · 가장 오래된 것 '+Math.max(1,Math.ceil((first+ISS_TTL-Date.now())/36e5))+'시간 뒤 삭제'}})},
  claim:function(k){var q=issClaim(k);try{renderHub()}catch(e){}return q?ISS_T[k].name+' 티켓 '+q+'장을 받았습니다':ISS_T[k].name+' 티켓이 가득 차 받을 수 없습니다'}
};
setInterval(function(){if(typeof state!=='undefined'&&state==='menu'&&issTick())try{renderHub()}catch(e){}},30000);
issTick();try{renderHub()}catch(e){}
