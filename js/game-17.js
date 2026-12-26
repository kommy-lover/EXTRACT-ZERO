'use strict';
/* ===== v445: 제식 세트 (티켓) =====
   v446: 티켓 종류 × 성향(화력·생존·균형)마다 세트가 하나씩 정해져 있고(SAVE.tk.r), 구성이 전부 보인다. 마음에 안 드는 부위만
   돈을 내고 다시 뽑는다. '출격 준비'로 걸면(SAVE.issue) 다음 출격 때 평소 장비 대신 그 세트만 들고 나간다(보관함 장비는 그대로).
   티켓은 실제로 출격할 때 1장 쓰고, 그때 그 세트는 비워져 다음에는 새로 뽑힌다. 탈출해서 가져오면 내 것, 죽으면 사라진다.
   기본 티켓은 2시간마다 자동 보급 + 관리자 지급, 고급·정예는 관리자 지급만(hr:0). 보유 한도를 넘는 티켓은 티켓 우편함(SAVE.tk.m = 종류별 [도착 시각, 장수])으로 가고 7일 안에 안 받으면 삭제된다. */
var ISS_T={
  b:{name:'기본 제식',col:'#79b665',cap:180000,max:5,hr:2,fee:5000},
  a:{name:'고급 제식',col:'#4aa3e0',cap:450000,max:3,hr:0,fee:15000},
  e:{name:'정예 제식',col:'#e8a33a',cap:1000000,max:2,hr:0,fee:40000}
};
var ISS_S={f:'화력 중심',s:'생존 중심',b:'균형'};
/* 등급 범위 [최소,최대]: h 헬멧 · ar 방탄복 · pk 배낭 · rg 리그 · am 총알 / w 주무기 후보 · sd 보조무기 후보 · mg 예비탄(탄창 몇 개분) · md 치료템 묶음 후보 */
/* 리롤이 되도록 모든 범위·후보는 2가지 이상 */
var ISS_P={
  b:{f:{h:[1,2],ar:[1,2],pk:[1,2],rg:[1,2],am:[2,4],w:['ak74','famas','brksmg','mac10','uzi','aks74u','smg','mp5'],sd:['glock','makarov','m1911'],mg:6,md:[{bandage:2,ifak:1},{gauze:3,trauma:2},{bandage:3,pain:1}]},
     s:{h:[2,3],ar:[2,3],pk:[2,3],rg:[2,3],am:[2,3],w:['smg','uzi','shot','mini14','mosin','garand','mp5'],mg:4,md:[{bandage:3,ifak:3,trauma:1},{bandage:4,ifak:2,pain:2},{trauma:4,ifak:2,gauze:4}]},
     b:{h:[2,3],ar:[2,3],pk:[2,3],rg:[1,2],am:[2,3],w:['ar','mp5','mini14','aks74u','spas','smg','sks'],mg:5,md:[{bandage:2,ifak:2},{bandage:3,trauma:3},{ifak:1,pain:2,gauze:3}]}},
  a:{f:{h:[2,3],ar:[2,3],pk:[3,4],rg:[3,4],am:[3,5],w:['scarh','hk416','rpk74','vector','aa12','lmg','m60','p90','honey'],sd:['deagle','anaconda','g18'],mg:6,md:[{bandage:2,ifak:2},{ifak:1,adren:2},{trauma:3,pain:2}]},
     s:{h:[4,5],ar:[4,5],pk:[3,4],rg:[3,4],am:[3,4],w:['ar','m14','mp5','spas','sks','asval','kar98','mp7'],mg:4,md:[{bandage:3,grizzly:2,surg:1,pain:2},{grizzly:3,surg:1,ifak:2},{bandage:3,surg:2,pain:3}]},
     b:{h:[3,4],ar:[3,4],pk:[3,4],rg:[3,4],am:[3,4],w:['hk416','m14','famas','vector','scarh','ar','mp7','saiga'],mg:5,md:[{bandage:2,grizzly:2,pain:1},{ifak:3,surg:1},{grizzly:1,adren:2,pain:2}]}},
  e:{f:{h:[4,5],ar:[4,5],pk:[4,5],rg:[4,5],am:[4,6],w:['hk416a','xm7','mg3','mk48','minigun','m110','awm','axmc','usas','negev'],sd:['revolver','deagle'],mg:6,md:[{grizzly:2,adren:2},{surg:2,adren:2},{blood:1,adren:3}]},
     s:{h:[5,6],ar:[5,6],pk:[4,5],rg:[4,5],am:[4,5],w:['hk416','hk416a','scarh','asval','vss','xm7','m110','sr25'],mg:5,md:[{grizzly:3,surg:3,blood:3},{surg:4,blood:3,adren:2},{grizzly:3,blood:4,pain:3}]},
     b:{h:[4,5],ar:[4,5],pk:[4,5],rg:[4,5],am:[4,5],w:['xm7','hk416a','m110','sr25','mg3','vss','lmgap','scarh','hk416'],mg:5,md:[{grizzly:2,surg:1,adren:1},{blood:2,grizzly:2},{surg:2,adren:2,pain:2}]}}
};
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
  var o={v:2,tier:k,style:s,helmet:g(p.h),armor:g(p.ar),pack:g(p.pk),rig:g(p.rg),cls:g(p.am),w:pick(p.w),sec:p.sd?pick(p.sd):null,ammo:{},med:Object.assign({},pick(p.md))};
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
  return Math.round(v);
}
/* 한도 안의 후보 중에서 고른다. 되도록 한도의 60% 이상을 채운 것 */
function issRoll(k,s){
  var cap=ISS_T[k].cap,ok=[],low=null;
  for(var i=0;i<300;i++){var o=issRoll1(k,s);if(!low||o.val<low.val)low=o;if(o.val<=cap)ok.push(o)}
  if(!ok.length)return low.val<=cap?low:null;
  var good=ok.filter(function(o){return o.val>=cap*.6});
  return pick(good.length?good:ok);
}
/* 이 종류·성향의 세트 (없으면 지금 뽑아 둔다. 출격해서 쓰기 전까지 그대로) */
function issSet(k,s){
  var r=issTk().r,o=r[k+s];
  if(!o||!WEAP[o.w]||(o.sec&&!WEAP[o.sec])){o=issRoll(k,s);if(o)r[k+s]=o}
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
/* 리롤: 그 부위만 지금과 다른 것으로, 가치 한도 안에서 */
var ISS_PART={helmet:'h',armor:'ar',pack:'pk',rig:'rg',cls:'am'};
function issOptions(o,part){
  var p=ISS_P[o.tier][o.style],list=[],cur=o[part],r,i;
  if(ISS_PART[part]){r=p[ISS_PART[part]];for(i=r[0];i<=r[1];i++)if(i!==cur)list.push(i)}
  else if(part==='w')list=p.w.filter(function(x){return x!==cur});
  else if(part==='sec')list=(p.sd||[]).filter(function(x){return x!==cur});
  else if(part==='med'){var j=JSON.stringify(o.med);list=p.md.filter(function(x){return JSON.stringify(x)!==j})}
  return list.map(function(v){var n=JSON.parse(JSON.stringify(o));n[part]=part==='med'?Object.assign({},v):v;return issFill(n)}).filter(function(n){return n.val<=ISS_T[o.tier].cap});
}
function issReroll(part){
  var o=SAVE.issue;if(!o||o.v!==2)return;
  var T=ISS_T[o.tier],L=issOptions(o,part);
  if(!L.length){hubMsg('가치 한도 안에서 바꿀 수 있는 것이 없습니다 (비용 없음)','#e8a33a');return}
  if(SAVE.cash<T.fee){hubMsg('리롤 비용 ₩'+fmt(T.fee)+'이 부족합니다','#e0533f');return}
  SAVE.cash-=T.fee;
  var n=pick(L);SAVE.issue=n;issTk().r[n.tier+n.style]=n;persist();
  hubMsg('리롤 완료 −₩'+fmt(T.fee),T.col);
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
}
/* ---- 화면 ---- */
function issLeft(k){
  var t=issTk(),ms=Math.max(0,(+t.t[k]||Date.now())+ISS_T[k].hr*36e5-Date.now()),m=Math.ceil(ms/6e4);
  return (m>=60?Math.floor(m/60)+'시간 ':'')+(m%60)+'분';
}
/* 세트 구성 전부 + 부위별 리롤 버튼 */
function issSetHtml(o){
  var T=ISS_T[o.tier],rows=[];
  function add(part,label,name,sub){
    var can=o.v===2&&issOptions(o,part).length>0;
    rows.push('<div class="sr" style="--rc:'+T.col+'"><span class="t">'+label+'</span><span class="n">'+name+'<small>'+sub+'</small></span><span class="btns">'+(can?'<button type="button" class="btn sm" data-act="issRe" data-k="'+part+'"'+(SAVE.cash<T.fee?' disabled':'')+'>리롤 ₩'+fmt(T.fee)+'</button>':'<small style="color:var(--mute)">변경 불가</small>')+'</span></div>');
  }
  [['helmet','헬멧'],['armor','방탄복'],['pack','배낭'],['rig','리그']].forEach(function(a){
    var g=GEAR[a[0]],c=o[a[0]];add(a[0],a[1],g.name+' '+ROMAN[c]+'급',g.max?'내구 '+g.max[c]:g.slots[c]+'칸');
  });
  function gun(part,label,id){var d=WEAP[id];add(part,label,d.name,CAL[d.cal].name+' · 탄창 '+d.mag+' · 예비탄 '+o.ammo[d.cal]+'발')}
  gun('w','주무기',o.w);if(o.sec)gun('sec','보조',o.sec);
  add('cls','총알',ROMAN[o.cls]+'급 총알',Object.keys(o.ammo).map(function(c){return CAL[c].name+' 피해 '+Math.round(calDmg(c,o.cls))}).join(' · '));
  add('med','힐템',Object.keys(o.med).map(function(m){return MEDS[m].name+' ×'+o.med[m]}).join(' · '),'치료 아이템 묶음');
  return rows.join('');
}
function issPaneHtml(){
  if(!ISS_T)return '';
  var t=issTk(),o=SAVE.issue,h='',sum=0;
  if(o&&ISS_T[o.tier]){
    var T0=ISS_T[o.tier];
    h+='<div class="sr slot eq" style="--rc:'+T0.col+'"><span class="t">제식</span><span class="n">'+T0.name+' · '+ISS_S[o.style]+'<small>가치 ₩'+fmt(o.val)+' / 한도 ₩'+fmt(T0.cap)+' · 출격하면 티켓 1장 사용</small></span><span class="btns"><button type="button" class="btn sm" data-act="issDrop">해제</button></span></div>'+
      issSetHtml(o)+'<div class="hint" style="color:#e8a33a">다음 출격은 이 세트만 들고 갑니다. 아래에서 고른 장비·소모품은 보관함에 남습니다. 탈출해 가져오면 내 것이 되고, 죽으면 사라집니다.</div>';
  }
  Object.keys(ISS_T).forEach(function(k){
    var T=ISS_T[k],n=t.n[k]|0,mail=issMailN(k);sum+=n;
    var b=Object.keys(ISS_S).map(function(s){var on=o&&o.tier===k&&o.style===s;return '<button type="button" class="btn sm'+(on?' primary':'')+'" data-act="issDraw" data-k="'+k+'" data-v="'+s+'"'+(!n?' disabled':'')+'>'+ISS_S[s]+'</button>'}).join('');
    if(mail)b+='<button type="button" class="btn sm primary" data-act="issMail" data-k="'+k+'"'+(n>=T.max?' disabled':'')+'>우편 '+mail+'장 받기</button>';
    h+='<div class="sr slot" style="--rc:'+T.col+'"><span class="t">티켓</span><span class="n">'+T.name+' '+n+' / '+T.max+'장<small>한도 ₩'+fmt(T.cap)+' · '+(T.hr?T.hr+'시간마다 1장 · 다음 보급 '+issLeft(k):'관리자 지급 전용')+'</small></span><span class="btns">'+b+'</span></div>';
  });
  return foldBox('issue','제식 세트',o?'출격 준비됨':sum?'티켓 '+sum+'장':'',true,'#4fd1c5','<div class="rows" style="margin-bottom:8px">'+h+'</div>');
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
