'use strict';
/* v400 폭풍 화물선: 배가 주기적으로 기울어 모두 미끄러짐 · 풀린 컨테이너가 굴러다님 · 선장실 금고 */
var TILT_P=28,TILT_WARN=3,TILT_DUR=5,TILT_SPD=95,CARGO_SPD=260,CARGO_DMG=30,CARGO_SCAV=60,SEA_W=90;
function buildShipPre(t){
  [[0,0,W,SEA_W],[0,H-SEA_W,W,SEA_W],[0,SEA_W,SEA_W,H-SEA_W*2],[W-SEA_W,SEA_W,SEA_W,H-SEA_W*2]].forEach(function(c){
    solids.push({x:c[0],y:c[1],w:c[2],h:c[3],kind:'water'})});
  var bw=480,bh=360;
  makeBuilding(Math.round(W/2-bw/2),Math.round(H/2-bh/2),bw,bh,t);
  var b=blds[blds.length-1];b.col='#4a3a2a';
  R.ship={bld:b,boxes:[],on:false,warn:false,dir:1,flip:ri(0,1),n:0};
}
function buildShip(){
  var S=R.ship,b=S.bld,tr,n=0;
  /* 선장실: 금고 1개(고급 드랍) + 보관함 2개 */
  for(tr=0;tr<300&&n<3;tr++){
    var cx=rnd(b.x+b.t+40,b.x+b.w-b.t-40),cy=rnd(b.y+b.t+40,b.y+b.h-b.t-40);
    if(!pointFree(cx,cy,22)||conts.some(function(c){return dist(c.x,c.y,cx,cy)<56})||b.doors.some(function(d){return dist(d.cx,d.cy,cx,cy)<90}))continue;
    rollVault=!n;addContainer(cx,cy,n?2:3);rollVault=false;
    conts[conts.length-1].name=n?'선장실 보관함':'선장실 금고';n++;
  }
  /* 고정이 풀린 컨테이너 */
  var want=Math.round(14*(R.map.mk||1));
  for(tr=0;tr<3000&&S.boxes.length<want;tr++){
    var vert=Math.random()<.35,w=vert?64:120,h=vert?120:64;
    var rc={x:ri(SEA_W+80,W-SEA_W-80-w),y:ri(SEA_W+80,H-SEA_W-80-h),w:w,h:h,kind:'cargo',col:pick(['#8a4a32','#35606e','#6b6a34','#7a5a2c'])};
    if(nearReserved(rc,60))continue;
    if(solids.some(function(s){return rectsOverlap(rc,s,44)})||conts.some(function(c){return rectsOverlap(rc,{x:c.x-20,y:c.y-20,w:40,h:40},20)}))continue;
    if(blds.some(function(q){return rectsOverlap(rc,q,60)}))continue;
    solids.push(rc);S.boxes.push({r:rc,v:0,hit:[]});
  }
}
/* 0=평온 · 1=예고 · 2=기울어짐. 방향은 번갈아 (멀티에서도 시계만 같으면 같다) */
function tiltInfo(){
  var p=R.clock%TILT_P,i=Math.floor(R.clock/TILT_P),s=TILT_P-TILT_DUR;
  return {st:p>=s?2:p>=s-TILT_WARN?1:0,dir:(i+R.ship.flip)%2?1:-1,left:p>=s?TILT_P-p:s-p};
}
function crushBy(bx,e){
  var r=bx.r,dx=e.x-clamp(e.x,r.x,r.x+r.w),dy=e.y-clamp(e.y,r.y,r.y+r.h);
  if(dx*dx+dy*dy>=e.r*e.r)return false;
  /* 상자 옆으로 튕겨 나감 (벽에 끼지 않게) */
  var left=r.x-e.r-2,right=r.x+r.w+e.r+2,a=e.x<r.x+r.w/2?left:right,c=a===left?right:left;
  e.x=pointFree(a,e.y,e.r-2)?a:pointFree(c,e.y,e.r-2)?c:a;resolveEnt(e);return true;
}
function updShip(dt){
  var S=R.ship,T=tiltInfo(),i,k,alive=state==='raid'&&!R.spec&&!P.downed;
  if(T.st===1&&!S.warn){S.warn=true;sfxTick(120,.5,.14,'sawtooth');toast('배가 곧 '+(T.dir>0?'아래':'위')+'로 기울어집니다 · 컨테이너를 피하세요','#e8a33a')}
  if(T.st===2&&!S.on){S.on=true;S.warn=false;S.dir=T.dir;S.n++;sfxTick(60,.9,.2,'square');for(i=0;i<S.boxes.length;i++){S.boxes[i].v=60;S.boxes[i].hit=[]}}
  if(T.st!==2){if(S.on){S.on=false;wallDirty=true}return}
  shake=Math.max(shake,2.5);
  /* 사람은 미끄러진다 · 살금걸음(C)으로 몸을 낮추면 덜 밀림 */
  if(alive)moveEnt(P,0,S.dir*TILT_SPD*(sneakOn?.3:1)*dt);
  var mine=function(s){return !(s.dead||s.cage||s.dummy||(R.mpAll&&window.MPG&&MPG.zFollow(s)))};
  for(k=0;k<scavs.length;k++)if(mine(scavs[k]))moveEnt(scavs[k],0,S.dir*TILT_SPD*.8*dt);
  for(i=0;i<S.boxes.length;i++){var bx=S.boxes[i],r=bx.r,oy=r.y;
    var v=Math.min(CARGO_SPD,bx.v+320*dt);r.y+=S.dir*v*dt;
    var stop=nearReserved(r,0)||solids.some(function(q){return q!==r&&rectsOverlap(r,q,0)});
    if(stop){r.y=oy;bx.v=0;continue}
    bx.v=v;
    if(v<90)continue;
    if(alive&&bx.hit.indexOf(P)<0&&crushBy(bx,P)){bx.hit.push(P);P.hp-=CARGO_DMG;P.hurt=.7;shake=12;addFloater(P.x,P.y-20,'충돌 -'+CARGO_DMG,'#ff8a3a');sfxTick(80,.3,.2,'square');
      if(P.hp<=0){P.hp=0;endRaid('cargo');return}}
    for(k=0;k<scavs.length;k++){var s=scavs[k];if(!mine(s)||bx.hit.indexOf(s)>=0||!crushBy(bx,s))continue;
      bx.hit.push(s);s.hp-=CARGO_SCAV;s.hpShow=2.5;addFloater(s.x,s.y-18,'충돌 -'+CARGO_SCAV,'#ffb347');s.path=null;if(s.hp<=0)killScav(s,'env')}
  }
}
function drawCargo(r,now){
  ctx.fillStyle=r.col;ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=3;ctx.strokeRect(r.x+1.5,r.y+1.5,r.w-3,r.h-3);
  ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=2;ctx.beginPath();
  if(r.w>r.h)for(var x=r.x+14;x<r.x+r.w-6;x+=14){ctx.moveTo(x,r.y+6);ctx.lineTo(x,r.y+r.h-6)}
  else for(var y=r.y+14;y<r.y+r.h-6;y+=14){ctx.moveTo(r.x+6,y);ctx.lineTo(r.x+r.w-6,y)}
  ctx.stroke();
  var T=tiltInfo();
  if(T.st){ /* 예고: 미끄러질 방향 화살표 */
    var cx=r.x+r.w/2,cy=r.y+r.h/2,d=T.dir;ctx.globalAlpha=T.st===2?.9:.4+.5*Math.abs(Math.sin(now*8));
    ctx.fillStyle='#ffd050';ctx.beginPath();ctx.moveTo(cx,cy+18*d);ctx.lineTo(cx-14,cy-6*d);ctx.lineTo(cx+14,cy-6*d);ctx.closePath();ctx.fill();ctx.globalAlpha=1}
}
function drawShip(now,vx,vy,vw,vh){
  var T=tiltInfo();if(!T.st)return;
  ctx.save();
  if(T.st===2){ /* 갑판을 쓸고 가는 빗물 */
    ctx.strokeStyle='rgba(170,210,235,.28)';ctx.lineWidth=2;ctx.beginPath();
    for(var i=0;i<60;i++){var x=vx+(i*197.3)%vw,y=vy+(((i*91.7+T.dir*now*520)%vh)+vh)%vh;ctx.moveTo(x,y);ctx.lineTo(x+4,y+T.dir*38)}
    ctx.stroke()}
  ctx.font='900 15px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffd050';
  ctx.fillText((T.dir>0?'▼ ':'▲ ')+(T.st===2?'기울어짐':'곧 기울어짐')+' '+Math.ceil(T.left)+'초',P.x,P.y-42);
  ctx.restore();
}
