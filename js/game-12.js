'use strict';
/* v385 불타는 정유소: 배관 화염 분사(주기) · 기름 웅덩이(총·폭발로 점화) · 중앙 통제실 금고(차단 밸브로 분사 정지) */
var JET_P=9,JET_WARN=1.5,JET_BURST=2.5,JET_R=90,JET_DMG=6,OIL_T=15,OIL_SPREAD=.8,FV_HOLD=4,FV_OFF=40,FV_CD=100;
/* v396 압력 저장탱크: 총·폭발·불길에 달궈지면 TANK_FUSE 초 뒤 폭발하며 불붙은 기름을 쏟는다 */
var TANK_HP=160,TANK_FUSE=4,TANK_R=230,TANK_DMG=220,TANK_SELF=55,TANK_HEAT=8,OIL_SMOKE_R=1.1;
/* 건물·엄폐물보다 먼저: 중앙 통제실과 굴뚝 */
function buildRefPre(t){
  var bw=520,bh=400;
  makeBuilding(Math.round(W/2-bw/2),Math.round(H/2-bh/2),bw,bh,t);
  var b=blds[blds.length-1];b.ref=true;b.col='#3d2c24';
  R.ref={bld:b,jets:[],oils:[],tanks:[],valve:null,offT:0,t:0};
  var n=0,tr=0;
  while(n<10&&tr++<600){
    var s={x:ri(300,W-380),y:ri(300,H-380),w:80,h:80,kind:'stack'};
    if(nearReserved(s,40)||blds.some(function(q){return rectsOverlap(s,q,130)})||solids.some(function(q){return rectsOverlap(s,q,90)}))continue;
    solids.push(s);n++;
  }
}
function buildRef(){
  var F=R.ref,b=F.bld,i,tr;
  function addJet(x,y){
    if(x<120||y<120||x>W-120||y>H-120)return false;
    if(nearReserved({x:x-JET_R,y:y-JET_R,w:JET_R*2,h:JET_R*2},20))return false;
    if(F.jets.some(function(j){return dist(j.x,j.y,x,y)<260}))return false;
    F.jets.push({x:x,y:y,r:JET_R,ph:rnd(0,JET_P),st:0,tk:0});return true;
  }
  /* 통제실 문마다 하나씩 + 다른 건물 출입구 앞 + 빈 길목 */
  b.doors.forEach(function(d){F.jets.push({x:d.ox,y:d.oy,r:JET_R+10,ph:rnd(0,JET_P),st:0,tk:0})});
  var doors=[];blds.forEach(function(q){if(q!==b)q.doors.forEach(function(d){doors.push(d)})});
  doors=doors.xzShuf();
  for(i=0;i<doors.length&&F.jets.length<20;i++)addJet(doors[i].ox,doors[i].oy);
  for(tr=0;tr<1500&&F.jets.length<32;tr++){var x=rnd(200,W-200),y=rnd(200,H-200);if(pointFree(x,y,30))addJet(x,y)}
  for(tr=0;tr<1500&&F.oils.length<22;tr++){
    var ox=rnd(180,W-180),oy=rnd(180,H-180),r=Math.round(rnd(55,85));
    if(nearReserved({x:ox-r,y:oy-r,w:r*2,h:r*2},30)||!pointFree(ox,oy,24))continue;
    if(F.oils.some(function(q){return dist(q.x,q.y,ox,oy)<q.r+r-20}))continue;
    F.oils.push({x:ox,y:oy,r:r,burn:0,done:false,fuse:0,tk:0});
  }
  /* v387: 주요 길목 기름 — 통제실 진입로 → 건물 사이 통로 → 건물 문 앞 (무작위 22개와 별도로 최대 18개) */
  var base=F.oils.length;
  function addOil(x,y,r){
    if(F.oils.length>=base+18||x<180||y<180||x>W-180||y>H-180)return false;
    if(nearReserved({x:x-r,y:y-r,w:r*2,h:r*2},30)||!pointFree(x,y,24))return false;
    if(F.oils.some(function(q){return dist(q.x,q.y,x,y)<q.r+r+20}))return false;
    F.oils.push({x:x,y:y,r:r,burn:0,done:false,fuse:0,tk:0});return true;
  }
  /* 문 바깥쪽으로 90 떨어진 지점 */
  function atDoor(d){var dx=d.ox-d.cx,dy=d.oy-d.cy,l=Math.hypot(dx,dy)||1;addOil(Math.round(d.ox+dx/l*90),Math.round(d.oy+dy/l*90),ri(60,72))}
  b.doors.forEach(atDoor);
  var gaps=[];
  blds.forEach(function(p1){blds.forEach(function(p2){
    var gx=p2.x-(p1.x+p1.w),lo=Math.max(p1.y,p2.y),hi=Math.min(p1.y+p1.h,p2.y+p2.h);
    if(gx>=100&&gx<=300&&hi-lo>=80)gaps.push({x:Math.round(p1.x+p1.w+gx/2),y:Math.round((lo+hi)/2)});
    var gy=p2.y-(p1.y+p1.h),l2=Math.max(p1.x,p2.x),h2=Math.min(p1.x+p1.w,p2.x+p2.w);
    if(gy>=100&&gy<=300&&h2-l2>=80)gaps.push({x:Math.round((l2+h2)/2),y:Math.round(p1.y+p1.h+gy/2)});
  })});
  gaps.xzShuf().slice(0,10).forEach(function(g){addOil(g.x,g.y,ri(55,70))});
  doors.xzShuf().forEach(atDoor);
  /* v396 압력 저장탱크 8개 (멀티 확장 맵은 넓이만큼) */
  var tn=Math.round(8*(R.map.mk||1));
  for(tr=0;tr<2500&&F.tanks.length<tn;tr++){
    var tx=Math.round(rnd(220,W-220)),ty=Math.round(rnd(220,H-220)),rc={x:tx-34,y:ty-34,w:68,h:68,kind:'tank'};
    if(nearReserved(rc,90)||!pointFree(tx,ty,64))continue;
    if(blds.some(function(q){return rectsOverlap(rc,q,40)||q.doors.some(function(d){return dist(d.ox,d.oy,tx,ty)<150})}))continue;
    if(conts.some(function(c){return dist(c.x,c.y,tx,ty)<80})||F.jets.some(function(j){return dist(j.x,j.y,tx,ty)<j.r+50}))continue;
    if(F.tanks.some(function(q){return dist(q.x,q.y,tx,ty)<(tr<1800?550:320)}))continue;
    rc.ti=F.tanks.length;solids.push(rc);
    F.tanks.push({x:tx,y:ty,rect:rc,hp:TANK_HP,fuse:0,hitT:0,tk:0,nt:0,dead:false});
  }
  /* 통제실: 금고 1개(고급 드랍) + 보관함 2개(일반 2등급), 촉매 카트리지는 25% */
  var n=0;
  for(tr=0;tr<300&&n<3;tr++){
    var cx=rnd(b.x+b.t+40,b.x+b.w-b.t-40),cy=rnd(b.y+b.t+40,b.y+b.h-b.t-40);
    if(!pointFree(cx,cy,22)||conts.some(function(c){return dist(c.x,c.y,cx,cy)<56})||b.doors.some(function(d){return dist(d.cx,d.cy,cx,cy)<90}))continue;
    rollVault=!n;addContainer(cx,cy,n?2:3);rollVault=false;
    var c=conts[conts.length-1];c.name=n?'통제실 보관함':'통제실 금고';
    if(!n&&Math.random()<.25)c.items.push({k:'val',name:'정유소 촉매 백금 카트리지',r:6,v:Math.round(VAL_PRICE[6]*rnd(.9,1.15)),n:1});
    n++;
  }
  /* 차단 밸브: 통제실에서 떨어진 곳 */
  for(tr=0;tr<1500&&!F.valve;tr++){
    var vx=rnd(250,W-250),vy=rnd(250,H-250),d=dist(vx,vy,W/2,H/2);
    if(d<700||d>1200||!pointFree(vx,vy,34)||F.jets.some(function(j){return dist(j.x,j.y,vx,vy)<j.r+60}))continue;
    F.valve={gen:true,fv:true,name:'연료 차단 밸브',x:vx,y:vy,w:30,h:30,items:[],tier:0,on:false,cdT:0};conts.push(F.valve);
  }
}
function inJet(x,y,m){return !!(R.ref&&R.ref.jets.some(function(j){return dist(j.x,j.y,x,y)<j.r+m}))}
/* 0=잠잠 · 1=예고 · 2=분사 */
function jetState(j){
  if(R.ref.offT>0)return 0;
  var p=(R.clock+j.ph)%JET_P,s=JET_P-JET_BURST;
  return p>=s?2:p>=s-JET_WARN?1:0;
}
function useFireValve(c,remote){
  if(c.on)return;
  if(!remote)mpEv({k:'fv'});
  var F=R.ref;c.on=true;c.cdT=FV_CD;F.offT=FV_OFF;
  alertScavs(c.x,c.y,1400);sfxTick(300,.3,.1,'sawtooth');
  toast('연료 차단! '+FV_OFF+'초간 화염 분사가 멈춥니다 · 밸브 소리에 스캐브가 몰려옵니다','#ffb347');
}
function igniteOil(o,remote){
  if(o.done||o.burn>0)return;
  if(!remote)mpEv({k:'oil',i:R.ref.oils.indexOf(o)});
  o.burn=OIL_T;o.fuse=0;
  /* v396: 불타는 기름은 검은 연기를 뿜어 시야를 가린다 (연막과 같은 규칙) */
  thrZ.push({kind:'smoke',id:'tSmoke',oil:true,x:o.x,y:o.y,r:o.r*OIL_SMOKE_R,t:0,dur:OIL_T+3,tick:0,col:THR.tSmoke.col,ph:rnd(0,6)});
  if(dist(o.x,o.y,P.x,P.y)<900)sfxShot(900,.6,.09);
}
/* 총알 경로가 기름을 스치면 점화 */
function refBullet(sx,sy,ux,uy,len){
  var L=R.ref.oils;for(var i=0;i<L.length;i++){var o=L[i];if(o.done||o.burn>0)continue;
    if(rayCircle(sx,sy,ux,uy,o.x,o.y,o.r*.8,len)<len||dist(sx,sy,o.x,o.y)<o.r*.8)igniteOil(o)}
}
function armTank(i,fuse,remote){
  var t=R.ref&&R.ref.tanks[i];if(!t||t.dead||t.fuse>0)return;
  t.fuse=fuse||TANK_FUSE;t.nt=0;
  if(!remote){mpEv({k:'ptk',i:i});if(dist(t.x,t.y,P.x,P.y)<700)toast('압력 탱크가 달아올랐습니다 · 곧 폭발합니다!','#ff7a2a')}
}
function tankHit(rc,b){
  var t=R.ref&&R.ref.tanks[rc.ti];if(!t||t.dead||t.fuse>0)return;
  t.hitT=.15;t.hp-=b.dmg;if(t.hp<=0)armTank(rc.ti);
}
function tankBlast(x,y,r){
  var L=R.ref.tanks;for(var i=0;i<L.length;i++){var t=L[i];if(!t.dead&&!(t.fuse>0)&&dist(x,y,t.x,t.y)<r+34)armTank(i,1)}
}
function popTank(i){
  var F=R.ref,t=F.tanks[i],k,x=t.x,y=t.y;if(t.dead)return;
  t.dead=true;t.fuse=0;solids=solids.filter(function(q){return q!==t.rect});wallDirty=true;
  blasts.push({x:x,y:y,t:0,r:TANK_R});spark(x,y,'#ffb347',30);spark(x,y,'#6b6258',14);
  sfxTick(55,.7,.28,'square');sfxTick(200,.25,.14,'sawtooth');
  var dp=dist(x,y,P.x,P.y);shake=Math.min(16,shake+clamp(15-dp/50,2,13));
  for(k=0;k<scavs.length;k++){var s=scavs[k];if(s.dead||s.res||(R.mpAll&&window.MPG&&MPG.zFollow(s)))continue;
    var ds=dist(x,y,s.x,s.y);if(ds>=TANK_R+s.r||(ds>50&&!los(x,y,s.x,s.y)))continue;
    var sd=Math.round(TANK_DMG*(1-clamp(ds/TANK_R,0,1)*.6));
    s.hp-=sd;s.hpShow=2.5;addFloater(s.x,s.y-18,'폭발 -'+sd,'#ffb347');
    if(s.hp<=0)killScav(s,'env')}
  barrBlast(x,y,TANK_R,TANK_DMG);
  for(k=0;k<R.mines.length;k++){var m=R.mines[k];if(!m.dead&&!(m.fuse>=0)&&dist(m.x,m.y,x,y)<TANK_R*.7)m.fuse=.2+Math.random()*.2}
  alertScavs(x,y,1600);
  /* 불붙은 기름 세 갈래 (자리는 탱크마다 고정 → 멀티에서도 같다) */
  for(k=0;k<3;k++){var a=i*1.3+k*TAU/3,ox=x+Math.cos(a)*120,oy=y+Math.sin(a)*120;
    if(!pointFree(ox,oy,20)||!los(x,y,ox,oy))continue;
    var o={x:ox,y:oy,r:58,burn:0,done:false,fuse:0,tk:0};F.oils.push(o);igniteOil(o,true)}
  if(dp<TANK_R&&(dp<50||los(x,y,P.x,P.y))&&state==='raid'&&!R.spec&&!P.downed){
    var pd=Math.round(TANK_SELF*(1-clamp(dp/TANK_R,0,1)*.6));
    toast('압력 탱크 폭발에 휘말렸습니다','#e0533f');burnMe(pd);
  }
}
function burnMe(dmg){
  if(!(P.burn>0))toast('화상! 화상 연고나 치료 아이템으로 끄세요','#e8a33a');
  P.burn=3.5;P.burnSrc='fire';if(!(P.burnT>0))P.burnT=0;
  if(dmg>0){P.hp-=dmg;P.hurt=Math.max(P.hurt,.4);addFloater(P.x,P.y-20,'화염 -'+dmg,'#ff8a3a');if(P.hp<=0){P.hp=0;endRaid('fire')}}
}
/* v399: 스캐브는 순찰 중에만 불을 피한다 (수색·전투 때는 그대로 지나감). 위험 = 예고·분사 중인 배관 + 타고 있는 기름 */
function fireZones(x,y,m){
  var F=R.ref,out=[],i;
  for(i=0;i<F.jets.length;i++){var j=F.jets[i];if(dist(x,y,j.x,j.y)<j.r+m&&jetState(j)>0)out.push(j)}
  for(i=0;i<F.oils.length;i++){var o=F.oils[i];if(o.burn>0&&dist(x,y,o.x,o.y)<o.r+m)out.push(o)}
  return out;
}
/* 이동 방향 보정: 다음 걸음이 불 속이면 가장 덜 꺾이는 옆길로. 길이 없으면 null(제자리 대기) */
function fireAvoid(s,ang,step){
  var near=fireZones(s.x,s.y,step+60);if(!near.length)return ang;
  function bad(a){var x=s.x+Math.cos(a)*(step+14),y=s.y+Math.sin(a)*(step+14);
    return near.some(function(z){var d=dist(x,y,z.x,z.y);return d<z.r+18&&d<dist(s.x,s.y,z.x,z.y)})}
  if(!bad(ang))return ang;
  var side=s.fireSide||(s.fireSide=Math.random()<.5?1:-1),k,t;
  for(k=1;k<=5;k++)for(t=0;t<2;t++){var a=ang+side*(t?-1:1)*k*.4;if(!bad(a)){s.fireSide=t?-side:side;return a}}
  return null;
}
/* 순찰 중에 위험 범위 안이면 바깥으로 빠져나온다 */
function fireFlee(dt){
  for(var i=0;i<scavs.length;i++){var s=scavs[i];
    if(s.state!=='patrol'||s.dead||s.cage||s.dummy||s.noAI||s.stunT>0||(R.mpAll&&window.MPG&&MPG.zFollow(s)))continue;
    var L=fireZones(s.x,s.y,14);if(!L.length)continue;
    var vx=0,vy=0;L.forEach(function(z){var d=dist(s.x,s.y,z.x,z.y)||1,w=z.r+14-d;vx+=(s.x-z.x)/d*w;vy+=(s.y-z.y)/d*w});
    var base=Math.hypot(vx,vy)>1?Math.atan2(vy,vx):s.ang,sp=220*dt*(s.frostT>0?.3:1);
    /* 벽에 막히면 옆 방향을 차례로 시도 */
    for(var k=0;k<7;k++){var a=base+(k%2?1:-1)*Math.ceil(k/2)*.8,px=s.x,py=s.y;moveEnt(s,Math.cos(a)*sp,Math.sin(a)*sp);if(dist(px,py,s.x,s.y)>sp*.5)break}
    s.path=null;
  }
}
function burnScavs(x,y,r){
  for(var i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead||(R.mpAll&&window.MPG&&MPG.zFollow(s))||dist(s.x,s.y,x,y)>=r)continue;
    if(!(s.burn>0)){addFloater(s.x,s.y-34,'화상','#ff8a3a');s.burnT=0}s.burn=BURN_T}
}
function updRef(dt){
  var F=R.ref,i,k,alive=state==='raid'&&!R.spec&&!P.downed;
  fireFlee(dt);
  if(F.offT>0){F.offT-=dt;if(F.offT<=0){F.offT=0;toast('화염 분사가 다시 시작됩니다','#e8a33a')}}
  var v=F.valve;if(v&&v.on){v.cdT-=dt;if(v.cdT<=0){v.on=false;v.cdT=0}}
  for(i=0;i<F.jets.length;i++){var j=F.jets[i],st=jetState(j),d=dist(j.x,j.y,P.x,P.y);
    if(st===1&&j.st===0&&d<500)sfxTick(1500,.25,.04,'sawtooth');
    if(st===2&&j.st!==2){j.tk=0;if(d<700)sfxShot(700,.9,.09*clamp(1-d/700,0,1))}
    j.st=st;if(st!==2)continue;
    j.tk-=dt;if(j.tk>0)continue;j.tk=.5;
    burnScavs(j.x,j.y,j.r);
    if(alive&&dist(j.x,j.y,P.x,P.y)<j.r){burnMe(JET_DMG);if(state!=='raid')return;alive=!P.downed}
  }
  for(i=0;i<F.tanks.length;i++){var t=F.tanks[i];if(t.dead)continue;
    if(t.hitT>0)t.hitT-=dt;
    if(t.fuse>0){t.fuse-=dt;t.nt-=dt;
      if(t.nt<=0){t.nt=Math.max(.15,t.fuse*.16);if(dist(t.x,t.y,P.x,P.y)<800)sfxTick(900,.07,.08,'square')}
      if(t.fuse<=0){popTank(i);if(state!=='raid')return;alive=alive&&!P.downed}
      continue}
    t.tk-=dt;if(t.tk>0)continue;t.tk=.5;
    if(F.oils.some(function(q){return q.burn>0&&dist(q.x,q.y,t.x,t.y)<q.r+40})){t.hp-=TANK_HEAT;t.hitT=.15;if(t.hp<=0)armTank(i)}
  }
  for(i=0;i<F.oils.length;i++){var o=F.oils[i];if(o.done)continue;
    if(o.burn<=0){
      if(o.fuse>0){o.fuse-=dt;if(o.fuse<=0)igniteOil(o,true)}
      else for(k=0;k<blasts.length;k++){var b=blasts[k];if(b.t<.2&&dist(b.x,b.y,o.x,o.y)<(b.r||60)+o.r){igniteOil(o);break}}
      continue;
    }
    o.burn-=dt;if(o.burn<=0){o.burn=0;o.done=true;continue}
    /* 맞닿은 웅덩이로 번짐 */
    if(o.burn<OIL_T-OIL_SPREAD)for(k=0;k<F.oils.length;k++){var q=F.oils[k];if(!q.done&&q.burn<=0&&!(q.fuse>0)&&dist(q.x,q.y,o.x,o.y)<q.r+o.r+14)q.fuse=.05}
    o.tk-=dt;if(o.tk>0)continue;o.tk=.5;
    burnScavs(o.x,o.y,o.r);
    if(alive&&dist(o.x,o.y,P.x,P.y)<o.r){burnMe(4);if(state!=='raid')return;alive=!P.downed}
  }
}
function drawRef(now,vx,vy,vw,vh){
  var F=R.ref,i,k;
  function seen(x,y,r){return x+r>vx&&x-r<vx+vw&&y+r>vy&&y-r<vy+vh}
  ctx.save();
  for(i=0;i<F.oils.length;i++){var o=F.oils[i];if(!seen(o.x,o.y,o.r+20))continue;
    ctx.fillStyle=o.done?'rgba(30,22,18,.55)':'rgba(12,10,14,.75)';ctx.beginPath();ctx.ellipse(o.x,o.y,o.r,o.r*.86,0,0,TAU);ctx.fill();
    if(o.done)continue;
    if(o.burn<=0){ctx.strokeStyle='rgba(150,120,200,.45)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(o.x,o.y,o.r*.6,o.r*.45,.5,0,4);ctx.stroke();continue}
    for(k=0;k<14;k++){var a=k*2.4+i,rr=o.r*.8*((k*.37)%1),f=.5+.5*Math.sin(now*9+k*1.7);
      ctx.fillStyle=k%3?'rgba(255,122,42,'+(.45+.35*f)+')':'rgba(255,208,80,'+(.5+.3*f)+')';ctx.beginPath();ctx.arc(o.x+Math.cos(a)*rr,o.y+Math.sin(a)*rr-f*5,8+f*8,0,TAU);ctx.fill()}
  }
  for(i=0;i<F.jets.length;i++){var j=F.jets[i];if(!seen(j.x,j.y,j.r+20))continue;var st=jetState(j);
    ctx.fillStyle='#4a4440';ctx.beginPath();ctx.arc(j.x,j.y,11,0,TAU);ctx.fill();
    ctx.strokeStyle=F.offT>0?'#52707a':'#a8603a';ctx.lineWidth=3;ctx.stroke();
    ctx.setLineDash([6,8]);ctx.strokeStyle='rgba(255,120,50,.3)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(j.x,j.y,j.r,0,TAU);ctx.stroke();ctx.setLineDash([]);
    if(st===1){var bl=.5+.5*Math.sin(now*18);ctx.strokeStyle='rgba(255,176,60,'+(.35+.6*bl)+')';ctx.lineWidth=4;ctx.beginPath();ctx.arc(j.x,j.y,j.r,0,TAU);ctx.stroke()}
    else if(st===2){for(k=0;k<16;k++){var a2=k*.8+now*3,q=((now*2.2+k*.13)%1);ctx.fillStyle='rgba(255,'+Math.round(200-150*q)+',40,'+(.85*(1-q))+')';ctx.beginPath();ctx.arc(j.x+Math.cos(a2)*j.r*q,j.y+Math.sin(a2)*j.r*q,7+14*q,0,TAU);ctx.fill()}}
  }
  ctx.restore();
}
function drawTank(r,now){
  var t=R.ref&&R.ref.tanks[r.ti],cx=r.x+r.w/2,cy=r.y+r.h/2,rr=r.w/2;if(!t)return;
  ctx.fillStyle='#8d6a52';ctx.beginPath();ctx.arc(cx,cy,rr,0,TAU);ctx.fill();
  ctx.strokeStyle='#2a1a12';ctx.lineWidth=4;ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,rr-9,0,TAU);ctx.stroke();
  ctx.fillStyle='#e8c23a';ctx.font='900 20px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('!',cx,cy+7);
  if(t.fuse>0){ctx.globalAlpha=.35+.4*Math.abs(Math.sin(now*(14-t.fuse*2)));ctx.fillStyle='#ff4a2a';ctx.beginPath();ctx.arc(cx,cy,rr,0,TAU);ctx.fill();ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(255,80,40,.75)';ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.arc(cx,cy,TANK_R,0,TAU);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#fff';ctx.font='900 15px "Noto Sans KR",sans-serif';ctx.fillText(Math.ceil(t.fuse)+'',cx,cy-rr-8)}
  else{if(t.hitT>0){ctx.globalAlpha=.5;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx,cy,rr,0,TAU);ctx.fill();ctx.globalAlpha=1}
    if(t.hp<TANK_HP){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(cx-26,cy-rr-10,52,6);ctx.fillStyle='#ff9a3c';ctx.fillRect(cx-25,cy-rr-9,50*Math.max(0,t.hp)/TANK_HP,4)}}
}
function drawFireValve(c,now){
  var col=c.on?'#6d7a7e':'#ffb347';
  ctx.fillStyle='#3a2a22';ctx.fillRect(c.x-15,c.y-15,30,30);
  ctx.strokeStyle=col;ctx.lineWidth=3;ctx.strokeRect(c.x-15,c.y-15,30,30);
  ctx.beginPath();ctx.arc(c.x,c.y,9,0,TAU);ctx.moveTo(c.x-9,c.y);ctx.lineTo(c.x+9,c.y);ctx.moveTo(c.x,c.y-9);ctx.lineTo(c.x,c.y+9);ctx.stroke();
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=col;
  ctx.fillText(c.name+(R.ref.offT>0?' · 차단 '+Math.ceil(R.ref.offT)+'초':c.on?' · 재사용 '+Math.ceil(c.cdT)+'초':''),c.x,c.y-22);
}
function fvPrompt(c){return R.ref.offT>0?'화염 차단 중 · '+Math.ceil(R.ref.offT)+'초':c.on?'밸브 재사용 대기 · '+Math.ceil(c.cdT)+'초':'E '+FV_HOLD+'초 유지 · 화염 분사 '+FV_OFF+'초 차단'}
