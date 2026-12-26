'use strict';
/* ===== v445: 제식 세트 (티켓) =====
   티켓 1장 → 화력·생존·균형 중 하나를 골라, 가치 한도 안에서 장비를 무작위로 뽑는다. 뽑은 세트는 SAVE.issue 에 걸리고
   다음 출격 때 평소 장비 대신 그 세트만 들고 나간다(보관함 장비는 그대로). 탈출해서 가져오면 내 것, 죽으면 사라진다.
   기본 티켓은 2시간마다 자동 보급 + 관리자 지급, 고급·정예는 관리자 지급만(hr:0). 보유 한도를 넘는 티켓은 티켓 우편함(SAVE.tk.m)으로 간다. */
var ISS_T={
  b:{name:'기본 제식',col:'#79b665',cap:180000,max:5,hr:2},
  a:{name:'고급 제식',col:'#4aa3e0',cap:450000,max:3,hr:0},
  e:{name:'정예 제식',col:'#e8a33a',cap:1000000,max:2,hr:0}
};
var ISS_S={f:'화력 중심',s:'생존 중심',b:'균형'};
/* 등급 범위 [최소,최대]: h 헬멧 · ar 방탄복 · pk 배낭 · rg 리그 · am 총알 / w 주무기 후보 · sd 보조무기 후보 · mg 예비탄(탄창 몇 개분) · md 치료템 */
var ISS_P={
  b:{f:{h:[1,2],ar:[1,2],pk:[2,2],rg:[2,2],am:[3,4],w:['ak74','famas','brksmg','mac10','uzi','aks74u','smg','mp5'],sd:['glock','makarov','m1911'],mg:6,md:{bandage:2,ifak:1}},
     s:{h:[3,3],ar:[3,3],pk:[2,3],rg:[2,3],am:[2,3],w:['smg','uzi','shot','mini14','mosin','garand','mp5'],mg:4,md:{bandage:3,ifak:3,trauma:1}},
     b:{h:[2,3],ar:[2,3],pk:[2,3],rg:[2,2],am:[2,3],w:['ar','mp5','mini14','aks74u','spas','smg','sks'],mg:5,md:{bandage:2,ifak:2}}},
  a:{f:{h:[3,3],ar:[3,3],pk:[3,3],rg:[3,4],am:[4,5],w:['scarh','hk416','rpk74','vector','aa12','lmg','m60','p90','honey'],sd:['deagle','anaconda','g18'],mg:6,md:{bandage:2,ifak:2}},
     s:{h:[4,5],ar:[4,5],pk:[3,4],rg:[3,4],am:[3,4],w:['ar','m14','mp5','spas','sks','asval','kar98','mp7'],mg:4,md:{bandage:3,grizzly:2,surg:1,pain:2}},
     b:{h:[3,4],ar:[3,4],pk:[3,4],rg:[3,3],am:[4,4],w:['hk416','m14','famas','vector','scarh','ar','mp7','saiga'],mg:5,md:{bandage:2,grizzly:2,pain:1}}},
  e:{f:{h:[4,5],ar:[4,5],pk:[4,5],rg:[5,5],am:[5,6],w:['hk416a','xm7','mg3','mk48','minigun','m110','awm','axmc','usas','negev'],sd:['revolver','deagle'],mg:6,md:{grizzly:2,adren:2}},
     s:{h:[6,6],ar:[6,6],pk:[4,5],rg:[4,5],am:[5,5],w:['hk416','hk416a','scarh','asval','vss','xm7','m110','sr25'],mg:5,md:{grizzly:3,surg:3,blood:3}},
     b:{h:[5,5],ar:[5,5],pk:[5,5],rg:[4,5],am:[5,5],w:['xm7','hk416a','m110','sr25','mg3','vss','lmgap','scarh','hk416'],mg:5,md:{grizzly:2,surg:1,adren:1}}}
};
var ISS_MAIL_MAX=999,issAsk='';

function issTk(){
  var t=SAVE.tk;
  if(!t||typeof t!=='object')t=SAVE.tk={n:{b:1},m:{},t:{}};
  if(!t.n)t.n={};if(!t.m)t.m={};if(!t.t)t.t={};
  return t;
}
/* 티켓 지급: 한도까지는 보유, 넘치면 우편함. 우편함으로 간 수를 돌려준다 */
function issAdd(k,n){
  if(!ISS_T[k]||!(n>=1))return 0;
  var t=issTk(),have=t.n[k]|0,put=Math.max(0,Math.min(Math.floor(n),ISS_T[k].max-have)),over=Math.floor(n)-put;
  t.n[k]=have+put;if(over)t.m[k]=Math.min(ISS_MAIL_MAX,(t.m[k]|0)+over);
  return over;
}
/* 자동 보급. 바뀐 게 있으면 true */
function issTick(){
  if(!ISS_T||window.__noPersist)return false;
  var t=issTk(),now=Date.now(),ch=false,mailed=0;
  Object.keys(ISS_T).forEach(function(k){
    var per=ISS_T[k].hr*36e5,last=+t.t[k];
    if(!per)return;
    if(!(last>0)||last>now){t.t[k]=now;ch=true;return}
    var c=Math.floor((now-last)/per);if(c<1)return;
    mailed+=issAdd(k,c);t.t[k]=last+c*per;ch=true;
  });
  if(ch)persist();
  if(mailed)hubMsg('보유 한도를 넘은 제식 티켓 '+mailed+'장이 우편함에 도착했습니다','#e8a33a');
  return ch;
}
/* 티켓 우편함 → 보유 (한도까지만) */
function issClaim(k){
  var t=issTk(),T=ISS_T[k];if(!T)return 0;
  var q=Math.max(0,Math.min(t.m[k]|0,T.max-(t.n[k]|0)));
  if(!q){hubMsg((t.m[k]|0)?T.name+' 티켓이 이미 가득 찼습니다 ('+T.max+'장)':'받을 티켓이 없습니다','#e8a33a');return 0}
  t.m[k]-=q;t.n[k]=(t.n[k]|0)+q;persist();hubMsg(T.name+' 티켓 '+q+'장을 받았습니다','#79b665');return q;
}
/* ---- 세트 뽑기 ---- */
function issAmmoN(wid,mags){
  var d=WEAP[wid],c=CAL[d.cal];
  var lo=(c.sh||/^g12/.test(d.cal))?24:c.hv?20:40,hi=d.mag>=75?d.mag*2:(c.sh||/^g12/.test(d.cal))?48:240;
  return Math.round(clamp(d.mag*mags,lo,Math.max(lo,hi)));
}
function issRoll1(k,s){
  var p=ISS_P[k][s],g=function(r){return ri(r[0],r[1])};
  var o={tier:k,style:s,helmet:g(p.h),armor:g(p.ar),pack:g(p.pk),rig:g(p.rg),cls:g(p.am),w:[pick(p.w),null],sec:null,ammo:{},med:{}};
  if(p.sd)o.sec=pick(p.sd);
  [o.w[0],o.sec].forEach(function(id){if(!id)return;var cal=WEAP[id].cal,n=id===o.sec?Math.min(issAmmoN(id,3),90):issAmmoN(id,p.mg);o.ammo[cal]=(o.ammo[cal]||0)+n});
  Object.keys(p.md).forEach(function(m){o.med[m]=p.md[m]});
  o.w=o.w[0];o.val=issValue(o);return o;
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
function issDraw(k,s){
  var T=ISS_T[k],t=issTk();if(!T||!ISS_S[s])return;
  if(SAVE.issue){hubMsg('이미 준비된 제식 세트가 있습니다. 먼저 출격하거나 폐기하세요','#e0533f');return}
  if(!((t.n[k]|0)>0)){hubMsg(T.name+' 티켓이 없습니다','#e0533f');return}
  var o=issRoll(k,s);if(!o){hubMsg('세트를 뽑지 못했습니다. 티켓은 그대로입니다','#e0533f');return}
  t.n[k]--;SAVE.issue=o;issAsk='';persist();
  hubMsg(T.name+' · '+ISS_S[s]+' 세트를 뽑았습니다 (₩'+fmt(o.val)+') · 다음 출격에 사용합니다',T.col);
}
function issDrop(){
  if(!SAVE.issue)return;
  if(issAsk!=='drop'){issAsk='drop';return}
  issAsk='';SAVE.issue=null;persist();hubMsg('제식 세트를 폐기했습니다. 평소 장비로 출격합니다','#e8a33a');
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
function issSetHtml(o){
  var parts=['헬멧 '+ROMAN[o.helmet],'방탄복 '+ROMAN[o.armor],'배낭 '+ROMAN[o.pack],'리그 '+ROMAN[o.rig]];
  var guns=WEAP[o.w].name+(o.sec?' + '+WEAP[o.sec].name:'');
  var ammo=Object.keys(o.ammo).map(function(c){return CAL[c].name+' '+ROMAN[o.cls]+'급 '+o.ammo[c]+'발'}).join(' · ');
  var med=Object.keys(o.med).map(function(m){return MEDS[m].name+' ×'+o.med[m]}).join(' · ');
  return '<small>'+parts.join(' · ')+'</small><small>'+guns+'</small><small>'+ammo+' (장전분 별도)</small><small>'+med+'</small>';
}
function issPaneHtml(){
  if(!ISS_T)return '';
  var t=issTk(),o=SAVE.issue,h='',sum=0;
  if(o&&ISS_T[o.tier]){
    h+='<div class="sr slot eq" style="--rc:'+ISS_T[o.tier].col+'"><span class="t">제식</span><span class="n">'+ISS_T[o.tier].name+' · '+ISS_S[o.style]+' · ₩'+fmt(o.val)+issSetHtml(o)+'</span><span class="btns"><button type="button" class="btn sm" data-act="issDrop">'+(issAsk==='drop'?'정말 폐기? (티켓 환불 없음)':'폐기')+'</button></span></div>'+
      '<div class="hint" style="color:#e8a33a">다음 출격은 이 세트만 들고 갑니다. 아래에서 고른 장비·소모품은 보관함에 남습니다. 탈출해 가져오면 내 것이 되고, 죽으면 사라집니다.</div>';
  }
  Object.keys(ISS_T).forEach(function(k){
    var T=ISS_T[k],n=t.n[k]|0,mail=t.m[k]|0;sum+=n;
    var b=Object.keys(ISS_S).map(function(s){return '<button type="button" class="btn sm" data-act="issDraw" data-k="'+k+'" data-v="'+s+'"'+(!n||o?' disabled':'')+'>'+ISS_S[s]+'</button>'}).join('');
    if(mail)b+='<button type="button" class="btn sm primary" data-act="issMail" data-k="'+k+'"'+(n>=T.max?' disabled':'')+'>우편 '+mail+'장 받기</button>';
    h+='<div class="sr slot" style="--rc:'+T.col+'"><span class="t">티켓</span><span class="n">'+T.name+' '+n+' / '+T.max+'장<small>한도 ₩'+fmt(T.cap)+' · '+(T.hr?T.hr+'시간마다 1장 · 다음 보급 '+issLeft(k):'관리자 지급 전용')+'</small></span><span class="btns">'+b+'</span></div>';
  });
  return foldBox('issue','제식 세트',o?'장착 대기 중':sum?'티켓 '+sum+'장':'',true,'#4fd1c5','<div class="rows" style="margin-bottom:8px">'+h+'</div>');
}
/* 계정 우편함 화면에 티켓 우편을 같이 보여 준다 */
window.XZT={
  mail:function(){var t=issTk();return Object.keys(ISS_T).filter(function(k){return (t.m[k]|0)>0}).map(function(k){return {k:k,text:ISS_T[k].name+' 티켓 '+t.m[k]+'장'}})},
  claim:function(k){var q=issClaim(k);try{renderHub()}catch(e){}return q?ISS_T[k].name+' 티켓 '+q+'장을 받았습니다':ISS_T[k].name+' 티켓이 가득 차 받을 수 없습니다'}
};
setInterval(function(){if(typeof state!=='undefined'&&state==='menu'&&issTick())try{renderHub()}catch(e){}},30000);
issTick();try{renderHub()}catch(e){}
