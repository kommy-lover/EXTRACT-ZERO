'use strict';
/* v430 달리는 화물열차: 왼쪽이 꼬리, 오른쪽이 기관차. 위쪽 띠 = 지붕, 아래쪽 띠 = 객차 안 (사다리로 오간다)
   지붕은 빠르지만 터널에서 엎드려야(C) 하고, 연결고리를 끊으면 뒤 칸이 떨어져 나간다. 탈출은 역 정차 중에만 */
var TR_CL=520,TR_CH=360,TR_GAP=100,TR_T=16,TR_DOOR=120,TR_ROOF=240,TR_PLAT=200;
var TR_ST_P=180,TR_ST_DUR=40,TR_ST_WARN=15;                        /* 역: 3분마다 40초 정차 */
var TR_TUN_FIRST=60,TR_TUN_P=45,TR_TUN_WARN=4,TR_TUN_LEN=2600,TR_TUN_SPD=1500,TR_TUN_DMG=60;
var TR_CPL_HOLD=3,TR_LAD_T=.6,TR_ROOF_SPD=1.45;
var TR_PUR_AT=110,TR_PUR_EVERY=100,TR_PUR_N={n:3,c:4,t:5},TR_PUR_WAVES=12;

function setupTrain(){
  var n=Math.max(8,Math.floor((W-600+TR_GAP)/(TR_CL+TR_GAP))),x0=Math.round((W-(n*TR_CL+(n-1)*TR_GAP))/2),i;
  var ry=Math.round(H*.19),iy=Math.round(H*.69),cars=[];
  for(i=0;i<n;i++)cars.push({i:i,x:x0+i*(TR_CL+TR_GAP),type:''});
  var types=['freight','coach','cont'];
  cars.forEach(function(c,k){c.type=k===0?'tail':k===n-1?'engine':types[(k-1)%3]});
  cars[Math.round(n*.5)].type='guard';cars[n-3].type='guard';
  R.train={n:n,cars:cars,x0:x0,x1:x0+n*TR_CL+(n-1)*TR_GAP,ry:ry,iy:iy,mid:Math.round((ry+iy)/2),
    cut:0,cutT:-99,cutFrom:0,scroll:0,lad:0,tunHit:-1,tunWarn:-1,stWarn:-1,stOn:-1,next:TR_PUR_AT,wave:0,pn:0,pt:0};
  spawns=[[0,-100],[0,100],[1,-100],[1,100]].map(function(s){return {x:cars[s[0]].x+90,y:iy+s[1]}});
  R.spIdx=ri(0,3);
  extracts=trExits();
  extracts.forEach(function(e){reserved.push({x:e.x,y:e.y,r:100})});
}
function trExits(){
  var T=R.train;
  return [Math.round(T.n*.35),Math.round(T.n*.65),T.n-1].map(function(k,i){
    return {x:T.cars[k].x+(k===T.n-1?170:TR_CL/2),y:T.iy+80,r:70,id:'ABC'[i],stn:true}});
}
/* 멀티: 출발은 꼬리 쪽 칸들, 탈출은 모두 같은 역 지점 */
function trAssign(cfg){
  var n=Math.max(1,cfg.n|0),me=clamp(cfg.idx|0,0,n-1),T=R.train,teams=[],keys=[],ps=[],k;
  for(k=0;k<n;k++){teams[k]=cfg.teams&&cfg.teams[k]!=null?cfg.teams[k]:(cfg.co?1:k+1);if(keys.indexOf(teams[k])<0)keys.push(teams[k])}
  var seen={};
  for(k=0;k<n;k++){var g=keys.indexOf(teams[k]),m=seen[g]=(seen[g]||0)+1,car=T.cars[(g>>1)%3];
    ps[k]={x:car.x+80+(m-1)*46,y:T.iy+(g%2?100:-100)}}
  R.mpAll={spawns:ps,ex:trExits(),n:n,idx:me,teams:teams,co:teams.filter(function(t){return t===teams[me]}).length>1};
  spawns=ps;R.spIdx=me;extracts=trExits();
}
function trRoof(y){return !!(R&&R.train)&&y<R.train.mid}
function trSame(a,b){return !(R&&R.train)||(a<R.train.mid)===(b<R.train.mid)}
function buildTrainPre(t){
  var T=R.train,iy=T.iy,ry=T.ry,hh=TR_CH/2,i;
  function sea(x,y,w,h){if(w>0&&h>0)solids.push({x:x,y:y,w:w,h:h,kind:'sea',riv:true})}
  var rTop=ry-TR_ROOF/2,rBot=ry+TR_ROOF/2,iTop=iy-hh,iBot=iy+hh;
  sea(0,0,W,rTop);sea(0,rTop,T.x0,TR_ROOF);sea(T.x1,rTop,W-T.x1,TR_ROOF);
  sea(0,rBot,W,iTop-rBot);sea(0,iBot,W,H-iBot);sea(0,iTop,T.x0,TR_CH);sea(T.x1,iTop,W-T.x1,TR_CH);
  function wall(x,y,w,h){solids.push({x:x,y:y,w:w,h:h,keep:true})}
  T.cars.forEach(function(c){
    var x=c.x,dh=(TR_CH-TR_DOOR)/2,nameOf={tail:'꼬리칸',freight:'화물칸',coach:'객차',cont:'컨테이너칸',guard:'무장 호송칸',engine:'기관차'};
    floors.push({x:x,y:iTop,w:TR_CL,h:TR_CH,col:c.type==='guard'?'#4a3a34':c.type==='coach'?'#4a4238':c.type==='engine'?'#3a4248':'#43392c'});
    floors.push({x:x+4,y:rTop,w:TR_CL-8,h:TR_ROOF,col:c.type==='guard'?'#6a3c34':c.type==='engine'?'#3c4c58':'#555a5e'});
    wall(x,iTop,TR_CL,TR_T);wall(x,iBot-TR_T,TR_CL,TR_T);
    if(c.i===0)wall(x,iTop+TR_T,TR_T,TR_CH-TR_T*2);else{wall(x,iTop+TR_T,TR_T,dh-TR_T);wall(x,iy+TR_DOOR/2,TR_T,dh-TR_T)}
    if(c.i===T.n-1)wall(x+TR_CL-TR_T,iTop+TR_T,TR_T,TR_CH-TR_T*2);else{wall(x+TR_CL-TR_T,iTop+TR_T,TR_T,dh-TR_T);wall(x+TR_CL-TR_T,iy+TR_DOOR/2,TR_T,dh-TR_T)}
    if(c.i<T.n-1){var gx=x+TR_CL,ph=(TR_CH-TR_PLAT)/2;sea(gx,iTop,TR_GAP,ph);sea(gx,iBot-ph,TR_GAP,ph)}
    R.comps=R.comps||[];R.comps.push({x:x+TR_CL/2,y:iTop+TR_T+52,n:(c.i+1)+'호 '+nameOf[c.type]});
    /* 지붕 위 환기구·짐: 시야와 총알을 막는다 */
    for(i=0;i<2;i++)if(c.type!=='tail')solids.push({x:Math.round(x+110+i*230+rnd(-40,40)),y:Math.round(ry+rnd(-90,40)),w:ri(46,80),h:ri(36,50),kind:'crate'});
    /* 객차 안 엄폐물: 가운데 문 사이 통로는 비운다 */
    var x1=x+70,span=TR_CL-140;
    function cover(px,py,w,h,kind){var rc={x:Math.round(px),y:Math.round(py),w:w,h:h,kind:kind};if(!nearReserved(rc,20))solids.push(rc)}
    if(c.type==='coach')for(i=0;i<4;i++){cover(x1+i*(span/4)+20,iTop+TR_T+74,34,44,'barrier');cover(x1+i*(span/4)+20,iBot-TR_T-118,34,44,'barrier')}
    else if(c.type==='cont'){var side=Math.random()<.5;cover(x+80,side?iTop+TR_T:iy+50,160,108,'cargo');cover(x+340,side?iy+50:iTop+TR_T,110,108,'cargo')}
    else if(c.type==='freight')for(i=0;i<6;i++){var s=ri(38,60);cover(x1+(i%3)*(span/3)+ri(10,70),(i<3?iTop+70:iy+55)+ri(-10,30),s,s,'crate')}
    else if(c.type==='guard'){cover(x+120,iTop+90,28,90,'barrier');cover(x+370,iy+40,28,90,'barrier');cover(x+230,iTop+70,70,34,'crate')}
    else if(c.type==='engine'){cover(x+230,iTop+70,150,70,'crate');cover(x+90,iy+60,80,70,'crate')}
  });
  solids.forEach(function(s){if(s.kind==='cargo')s.col=pick(['#9a4a32','#2f6a80','#6b7a34','#8a6a2a'])});
}
function buildTrain(){
  var T=R.train,iy=T.iy,hh=TR_CH/2;
  etrBuild();
  T.cars.forEach(function(c){
    var f=c.i/(T.n-1),n=c.type==='guard'?3:c.type==='engine'?3:c.type==='coach'?3:2,k,tr;
    for(k=0;k<n;k++)for(tr=0;tr<60;tr++){
      var x=rnd(c.x+50,c.x+TR_CL-50),y=(k%2?iy+rnd(70,hh-50):iy-rnd(70,hh-50));
      if(!pointFree(x,y,20)||conts.some(function(q){return dist(q.x,q.y,x,y)<60}))continue;
      var tier=c.type==='engine'||c.type==='guard'?(k?2:3):f>.6?wpick([[1,30],[2,50],[3,20]]):f>.3?wpick([[1,55],[2,40],[3,5]]):wpick([[1,80],[2,20]]);
      rollVault=!k&&(c.type==='engine'||(c.type==='guard'&&c.i===T.n-3));
      addContainer(x,y,tier);
      if(rollVault)conts[conts.length-1].name=c.type==='engine'?'기관차 금고':'호송 금고';
      rollVault=false;break;
    }
    /* 순찰 지점 */
    for(k=0,tr=0;k<4&&tr<80;tr++){var wx=rnd(c.x+40,c.x+TR_CL-40),wy=iy+rnd(-hh+40,hh-40);if(pointFree(wx,wy,22)){wps.push({x:wx,y:wy});k++}}
    /* 연결고리 레버: 연결 발판의 앞쪽(기관차 쪽) */
    if(c.i<T.n-1){var gx=c.x+TR_CL;
      conts.push({gen:true,cpl:true,name:(c.i+1)+'–'+(c.i+2)+'호 연결고리',x:gx+74,y:iy+72,w:24,h:24,cutX:gx+TR_GAP/2,items:[],tier:0,on:false})}
  });
}
/* 출격 때 스캐브 배치: 뒤 칸은 약하고 앞 칸일수록 강하다 */
function spawnTrainCast(m){
  var T=R.train,N=Math.round((m.id==='n'?26:m.id==='c'?30:34)*(R.map.mk||1)),i,tr,k=0;
  function put(x,y,tier){var s=spawnScav(x,y,tier);scavs.push(s);return s}
  function at(c,tier){for(var q=0;q<80;q++){var x=rnd(c.x+50,c.x+TR_CL-50),y=T.iy+rnd(-TR_CH/2+40,TR_CH/2-40);if(pointFree(x,y,18))return put(x,y,tier)}return null}
  for(i=0;i<N;i++){var c=T.cars[2+(i%(T.n-2))],f=c.i/(T.n-1);at(c,wpick(f>.75?m.tm[0]:f>.4?m.tm[1]:m.tm[2]))}
  T.cars.forEach(function(c){if(c.type!=='guard')return;for(var q=0;q<2;q++)at(c,m.id==='n'?4:5)});
  var cap=at(T.cars[T.n-1],m.id==='n'?4:5);
  if(cap){cap.captain=true;cap.hp=cap.maxhp=Math.round(cap.maxhp*1.6);cap.helmet=mkGear('helmet',Math.min(6,cap.tier));cap.armor=mkGear('armor',Math.min(6,cap.tier))}
  /* 지붕 감시병 */
  for(tr=0;tr<200&&k<Math.round(6*(R.map.mk||1));tr++){var rx=rnd(T.cars[3].x,T.x1-60),ry=T.ry+rnd(-90,90);if(pointFree(rx,ry,18)){put(rx,ry,wpick(m.tm[1]));k++}}
}
function mkBandit(){
  var tr=R.mode.id==='n'?[2,3]:R.mode.id==='c'?[3,4]:[4,5],s=spawnScav(W/2,H/2,ri(tr[0],tr[1]));
  s.chase=true;s.bandit=true;s.vis+=60;return s;
}
function trPurPer(){return TR_PUR_N[R.mode.id]||3}

/* ===== 시계로만 정해지는 상태 (멀티에서도 같다) ===== */
function trStation(){
  var c=R.clock,on=c>=TR_ST_P&&c%TR_ST_P<TR_ST_DUR,left=on?TR_ST_DUR-c%TR_ST_P:TR_ST_P-c%TR_ST_P;
  return {on:on,i:Math.floor(c/TR_ST_P),left:left};
}
function trTunnel(){
  var c=R.clock-TR_TUN_FIRST;if(c<0)return {st:0};
  if(etrNow().st)return {st:0}; /* 적 열차가 붙어 있는 동안은 터널 없음 */
  var i=Math.floor(c/TR_TUN_P),t=c-i*TR_TUN_P,s=TR_TUN_FIRST+i*TR_TUN_P,m=Math.floor((s+14)/TR_ST_P);
  if(m>=1&&s<m*TR_ST_P+TR_ST_DUR+5)return {st:0}; /* 역 정차와 겹치는 터널은 없다 */
  if(t<TR_TUN_WARN)return {st:1,i:i,left:TR_TUN_WARN-t};
  var front=W-(t-TR_TUN_WARN)*TR_TUN_SPD;
  if(front+TR_TUN_LEN<0)return {st:0};
  return {st:2,i:i,front:front};
}
function trCovered(T0,x){return T0.st===2&&x>T0.front&&x<T0.front+TR_TUN_LEN}

function updTrain(dt){
  var T=R.train,S=trStation(),U=trTunnel(),i,alive=state==='raid'&&!R.spec&&!P.downed,roof=trRoof(P.y);
  /* 열차 속도: 역에서는 서서히 선다 */
  var v=900;if(S.on)v*=clamp(1-Math.min(TR_ST_DUR-S.left,S.left)/3,0,1);else if(S.left<3)v=900;
  T.spd=v;T.scroll+=v*dt;
  /* 역 안내 */
  if(!S.on&&S.left<=TR_ST_WARN&&T.stWarn!==S.i){T.stWarn=S.i;sfxTick(520,.5,.12,'triangle');toast('곧 역에 정차합니다 · '+Math.ceil(S.left)+'초 뒤부터 '+TR_ST_DUR+'초간 탈출 가능','#5fd0a8')}
  if(S.on&&T.stOn!==S.i){T.stOn=S.i;sfxTick(330,.9,.16,'sawtooth');toast('역 정차! 객차 안의 탈출 지점이 '+TR_ST_DUR+'초간 열립니다','#79b665')}
  /* 터널 */
  if(U.st===1&&T.tunWarn!==U.i){T.tunWarn=U.i;sfxTick(440,.6,.16,'square');toast(roof?'터널 접근! C 로 엎드리세요':'터널 접근','#e8a33a')}
  if(trCovered(U,P.x)){
    VIS_R=Math.min(VIS_R,250);
    if(alive&&roof&&!sneakOn&&T.tunHit!==U.i){T.tunHit=U.i;P.hp-=TR_TUN_DMG;P.hurt=.8;shake=14;sfxTick(70,.4,.25,'square');addFloater(P.x,P.y-20,'터널 충돌 -'+TR_TUN_DMG,'#ff6a3a');
      if(P.hp<=0){P.hp=0;endRaid('tunnel');return}}
  }
  if(U.st===2)for(i=0;i<scavs.length;i++){var s=scavs[i];
    /* 지붕에서 싸우느라 서 있던 스캐브만 터널에 부딪힌다 (순찰·수색 중에는 알아서 숙인다) */
    if(s.dead||!trRoof(s.y)||s.state!=='combat'||s.tunI===U.i||!trCovered(U,s.x)||(R.mpAll&&window.MPG&&MPG.zFollow(s)))continue;
    s.tunI=U.i;s.hp-=150;s.hpShow=2;addFloater(s.x,s.y-18,'터널 -150','#ffb347');if(s.hp<=0)killScav(s,'env')}
  /* 추격대: 남은 열차의 맨 뒤 칸에 올라타 쫓아온다 */
  if(R.clock>=T.next&&T.wave<TR_PUR_WAVES){T.wave++;T.next+=TR_PUR_EVERY;sfxTick(160,.7,.16,'sawtooth');toast('추격대가 뒤 칸에 올라탔습니다 · 연결고리를 끊으면 떼어낼 수 있습니다','#ff6a3a')}
  if(evAuth()){
    if(R.mpAll){var res=R.pool.filter(function(q){return q.pool==='bnd'&&q.res}).length;T.pn=TR_PUR_WAVES*trPurPer()-res}
    T.pt-=dt;if(T.pn<T.wave*trPurPer()&&T.pt<=0){T.pt=.5;trBoard()}
  }
  T.seek=(T.seek||0)-dt;
  if(T.seek<=0){T.seek=3;
    for(i=0;i<scavs.length;i++){var b=scavs[i];if(!b.chase||b.dead||b.state==='combat'||(R.mpAll&&window.MPG&&MPG.zFollow(b))||!alive||trRoof(b.y)!==roof)continue;
      b.state='search';b.target={x:P.x,y:P.y};b.searchT=0;b.alertT=0}}
  etrUpd(dt);if(state!=='raid'&&!R.spec)return;
  /* 사다리 */
  if(!alive)return;
  var lad=trLadderAt(P.x,P.y);
  if(!lad){P.hatLock=false;T.lad=0;return}
  if(P.hatLock){T.lad=0;return}
  T.lad+=dt;if(T.lad<TR_LAD_T)return;
  T.lad=0;closeLoot();$('inv').hidden=true;
  P.y=roof?T.iy-64:T.ry;P.x=lad.x;P.hatLock=true;cam.x=P.x;cam.y=P.y;
  toast(roof?'객차 안으로 내려왔습니다':'지붕 위로 올라왔습니다 · 빠르지만 터널이 오면 C 로 엎드리세요','#5fd0a8');
  sfxTick(520,.1,.07,'triangle');
}
function trLadders(y){
  var T=R.train,out=[],i;
  for(i=0;i<T.n-1;i++){var x=T.cars[i].x+TR_CL+TR_GAP/2;if(x<=T.cut)continue;out.push({x:x,y:y!=null?y:0})}
  return out;
}
function trLadderAt(x,y){
  var T=R.train,roof=trRoof(y),L=trLadders(roof?T.ry:T.iy-64),i;
  for(i=0;i<L.length;i++)if(dist(x,y,L[i].x,L[i].y)<34)return L[i];
  return null;
}
function trBoard(){
  var T=R.train,c=null,i,tr,s,x,y;
  for(i=0;i<T.n;i++)if(T.cars[i].x>T.cut){c=T.cars[i];break}
  if(!c)return;
  for(tr=0;tr<60;tr++){x=c.x+rnd(36,150);y=T.iy+rnd(-TR_CH/2+40,TR_CH/2-40);if(pointFree(x,y,16)&&dist(x,y,P.x,P.y)>320)break}
  if(tr>=60){T.pt=8;return}
  if(R.mpAll){s=reinforce('bnd',x,y);if(!s){T.pn=TR_PUR_WAVES*trPurPer();return}}
  else{s=mkBandit();s.x=x;s.y=y}
  T.pn++;s.state='search';s.target={x:x+260,y:T.iy};s.searchT=0;s.alertT=0;s.ang=0;
  scavs.push(s);sendDeploy([s]);spark(x,y,'#cfe3ff',10);
}
/* ===== 연결고리 분리 ===== */
function useCoupler(c,remote){
  var T=R.train;if(c.on)return;
  if(!remote&&P.x<c.cutX){toast('앞쪽(기관차 쪽)에서 당겨야 합니다 · 뒤에서 끊으면 같이 떨어집니다','#e0533f');return}
  c.on=true;
  if(!remote)mpEv({k:'cpl',x:Math.round(c.cutX)});
  trCut(c.cutX);
}
function trCut(cx){
  var T=R.train,i,n=0;if(cx<=T.cut)return;
  T.cutFrom=T.cut;T.cut=cx;T.cutT=R.clock;
  solids.push({x:0,y:0,w:cx-4,h:H,kind:'sea',riv:true,keep:true});wallDirty=true;
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead||s.x>=cx)continue;s.dead=true;n++}
  conts=conts.filter(function(q){return q.x>=cx});
  extracts=extracts.filter(function(e){return e.x>=cx});
  wps=wps.filter(function(w){return w.x>=cx});
  prints=prints.filter(function(p){return p.x>=cx});
  if(state==='raid'&&!R.spec&&P.x<cx+P.r){P.x=cx+40;P.y=trRoof(P.y)?T.ry:T.iy;cam.x=P.x;cam.y=P.y;toast('분리되는 칸에서 간신히 뛰어넘었습니다','#e8a33a')}
  T.next=Math.max(T.next,R.clock+120); /* 한동안은 추격대가 못 온다 */
  R.near=null;sfxTick(90,.8,.25,'square');sfxTick(900,.2,.1,'sawtooth');shake=Math.min(12,shake+8);
  toast('연결고리 분리! 뒤 칸'+(n?'의 적 '+n+'명':'')+'이 떨어져 나갑니다 (남은 상자도 함께)','#4fd1c5');
}
function drawCoupler(c,now){
  ctx.fillStyle='#22262a';ctx.fillRect(c.x-12,c.y-12,24,24);
  ctx.strokeStyle='#e8a33a';ctx.lineWidth=2;ctx.strokeRect(c.x-12,c.y-12,24,24);
  ctx.strokeStyle=c.on?'#79b665':'#e0533f';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(c.x,c.y+4);ctx.lineTo(c.x+(c.on?10:-10),c.y-12);ctx.stroke();
}
function cplPrompt(c){return c.name+' 분리 · E '+TR_CPL_HOLD+'초 유지 (뒤 칸의 적과 상자가 모두 떨어져 나감)'}

/* ===== 그리기 ===== */
function trScenery(vx,vy,vw,vh){
  var T=R.train,x,y,off=T.scroll||0;
  ctx.fillStyle='#3a342a';ctx.fillRect(vx-80,vy-80,vw+160,vh+160);
  ctx.fillStyle='rgba(120,105,80,.35)';
  for(y=Math.floor((vy-80)/110)*110;y<vy+vh+110;y+=110)for(x=Math.floor((vx+off)/170)*170-off-170;x<vx+vw+170;x+=170){
    var k=Math.abs(Math.sin((Math.round((x+off)/170)*12.9898+y*.078)));ctx.fillRect(x+k*90,y+k*70,6+k*26,3+k*5)}
  /* 열차 밑 침목과 레일 */
  [T.ry,T.iy].forEach(function(cy,j){
    var half=(j?TR_CH:TR_ROOF)/2+26;
    ctx.fillStyle='#2a2119';for(x=Math.floor((vx+off)/64)*64-off-64;x<vx+vw+64;x+=64)ctx.fillRect(x,cy-half,22,half*2);
    ctx.fillStyle='#8a8f94';ctx.fillRect(vx-80,cy-half+8,vw+160,7);ctx.fillRect(vx-80,cy+half-15,vw+160,7)});
}
function drawTrainGround(now,vx,vy,vw,vh){
  var T=R.train,S=trStation(),x,i;
  ctx.save();trScenery(vx,vy,vw,vh);
  if(S.on||S.left<3){ /* 역 플랫폼 */
    var py=T.iy+TR_CH/2+34;ctx.fillStyle='#8d8a80';ctx.fillRect(T.cut,py,W-T.cut,120);ctx.fillStyle='#e8c23a';ctx.fillRect(T.cut,py,W-T.cut,8);
    ctx.fillStyle='#22262a';for(x=200;x<W;x+=420){if(x<T.cut)continue;ctx.fillRect(x,py+40,14,14)}
    ctx.fillStyle='#2b2f33';ctx.font='900 30px "Noto Sans KR",sans-serif';ctx.textAlign='center';for(x=900;x<W;x+=1600)if(x>T.cut)ctx.fillText('역 승강장',x,py+90)}
  /* 연결부 */
  for(i=0;i<T.n-1;i++){var gx=T.cars[i].x+TR_CL;if(gx+TR_GAP/2<=T.cut)continue;
    ctx.fillStyle='#4a4f52';ctx.fillRect(gx,T.iy-TR_PLAT/2,TR_GAP,TR_PLAT);
    ctx.strokeStyle='#2a2e31';ctx.lineWidth=3;ctx.beginPath();for(x=gx+14;x<gx+TR_GAP;x+=18){ctx.moveTo(x,T.iy-TR_PLAT/2);ctx.lineTo(x,T.iy+TR_PLAT/2)}ctx.stroke();
    ctx.fillStyle='#23282c';ctx.fillRect(gx-6,T.iy+84,TR_GAP+12,14);
    ctx.fillStyle='rgba(20,18,14,.85)';ctx.fillRect(gx-4,T.ry-TR_ROOF/2,TR_GAP+8,TR_ROOF);
    ctx.fillStyle='#5a5f62';ctx.fillRect(gx-4,T.ry-22,TR_GAP+8,44)}
  etrDrawGround();
  ctx.restore();
}
/* 사람 위에 그리는 것: 사다리, 떨어져 나가는 칸, 터널 */
function drawTrain(now,vx,vy,vw,vh){
  var T=R.train,U=trTunnel(),roof=trRoof(R.spec?cam.y:P.y),i;
  ctx.save();
  trLadders(roof?T.ry:T.iy-64).forEach(function(l){ctx.strokeStyle='#d8c060';ctx.lineWidth=4;ctx.beginPath();
    ctx.moveTo(l.x-14,l.y-24);ctx.lineTo(l.x-14,l.y+24);ctx.moveTo(l.x+14,l.y-24);ctx.lineTo(l.x+14,l.y+24);
    for(var j=-18;j<=18;j+=9){ctx.moveTo(l.x-14,l.y+j);ctx.lineTo(l.x+14,l.y+j)}ctx.stroke()});
  etrDraw();
  var ct=R.clock-T.cutT;
  if(ct>=0&&ct<5){var d=60*ct*ct,y=roof?T.ry-TR_ROOF/2:T.iy-TR_CH/2,hh=roof?TR_ROOF:TR_CH;
    ctx.globalAlpha=clamp(1-ct/5,0,1);
    T.cars.forEach(function(c){if(c.x<T.cutFrom||c.x>=T.cut)return;ctx.fillStyle='#43392c';ctx.fillRect(c.x-d,y,TR_CL,hh);ctx.strokeStyle='#10130f';ctx.lineWidth=14;ctx.strokeRect(c.x-d,y,TR_CL,hh)});
    ctx.globalAlpha=1}
  if(U.st===2&&roof){var a=Math.max(U.front,vx-80),b=Math.min(U.front+TR_TUN_LEN,vx+vw+80);
    if(b>a){ctx.fillStyle='rgba(8,7,6,.6)';ctx.fillRect(a,T.ry-TR_ROOF/2-90,b-a,TR_ROOF+180);
      ctx.fillStyle='#57504a';ctx.fillRect(a,T.ry-TR_ROOF/2-120,b-a,30);ctx.fillRect(a,T.ry+TR_ROOF/2+90,b-a,30)}
    if(U.front>vx-80&&U.front<vx+vw+80){ctx.fillStyle='#6a625a';ctx.fillRect(U.front-18,T.ry-TR_ROOF/2-120,36,TR_ROOF+240)}}
  ctx.restore();
}
/* 다른 층은 가리고, 안내 글자를 올린다 */
function drawTrainMask(now,vx,vy,vw,vh){
  var T=R.train,roof=trRoof(R.spec?cam.y:P.y);
  ctx.save();ctx.beginPath();
  if(roof)ctx.rect(vx-80,T.mid,vw+160,H+600);else ctx.rect(vx-80,-600,vw+160,T.mid+600);
  ctx.clip();trScenery(vx,vy,vw,vh);
  ctx.fillStyle='rgba(8,8,6,.55)';ctx.fillRect(vx-80,vy-80,vw+160,vh+160);ctx.restore();
}
function drawTrainText(){
  var T=R.train,U=trTunnel(),roof=trRoof(P.y);
  ctx.save();etrText();ctx.textAlign='center';ctx.font='900 13px "Noto Sans KR",sans-serif';
  if(!R.spec){
    var lad=null;trLadders(roof?T.ry:T.iy-64).forEach(function(l){if(dist(l.x,l.y,P.x,P.y)<150&&(!lad||dist(l.x,l.y,P.x,P.y)<dist(lad.x,lad.y,P.x,P.y)))lad=l});
    if(lad){ctx.fillStyle='#ffe08a';ctx.fillText(roof?'사다리 · 위에 서면 내려감':'사다리 · 위에 서면 지붕으로',lad.x,lad.y-32)}
    if(T.lad>0){ctx.strokeStyle='#5fd0a8';ctx.lineWidth=5;ctx.beginPath();ctx.arc(P.x,P.y,26,-Math.PI/2,-Math.PI/2+TAU*T.lad/TR_LAD_T);ctx.stroke()}
    if(roof&&(U.st===1||U.st===2&&U.front>P.x-TR_TUN_LEN)){ctx.font='900 17px "Noto Sans KR",sans-serif';ctx.fillStyle=sneakOn?'#5fd0a8':'#ff5a3a';
      ctx.fillText((U.st===1?'터널 '+Math.ceil(U.left)+'초':'터널')+' · '+(sneakOn?'엎드림':'C 로 엎드리기!'),P.x,P.y-48)}
  }
  ctx.restore();
}
function trHud(){
  var S=trStation(),T=R.train;
  return ' · ['+(S.on?'역 정차 '+Math.ceil(S.left)+'초':'다음 역 '+Math.ceil(S.left)+'초')+'] · ['+(trRoof(P.y)?'지붕':'객차')+']'+etrHud();
}
