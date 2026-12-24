'use strict';
/* v400 폭풍 화물선: 배가 주기적으로 기울어 모두 미끄러짐 · 풀린 컨테이너가 굴러다님 · 선장실 금고 */
var TILT_P=28,TILT_WARN=3,TILT_DUR=5,TILT_SPD=95,CARGO_SPD=260,CARGO_DMG=30,CARGO_SCAV=60,SEA_W=90;
/* v401: 배 모양 선체. 왼쪽이 선미, 오른쪽이 뱃머리. 자리는 기본 크기(4400×2000) 기준이고 멀티 확장 맵에서는 비율로 늘어난다 */
/* v407: 맵 오른쪽 끝 바다 속에 지하 화물칸을 따로 두어서, 배는 맵 폭의 6000/7600 만 쓴다 */
function shipX(v){return v*W*(6000/7600)/4400}
function hullHalf(x){
  var a=shipX(100),s=shipX(500),b=shipX(3100),tip=shipX(4300),m=H/2-140;
  if(x<a||x>tip)return 0;
  if(x<s)return m*(.78+.22*Math.sqrt((x-a)/(s-a)));
  if(x>b)return m*(1-Math.pow((x-b)/(tip-b),1.8));
  return m;
}
/* 시작·탈출 지점은 갑판 위에만 */
function setupShip(){
  var cy=H/2,ky=H/2000;
  spawns=[[360,-480],[360,480],[3600,-450],[3600,450]].map(function(c){return {x:shipX(c[0]),y:cy+c[1]*ky}});
  R.spIdx=ri(0,3);var sp=spawns[R.spIdx];
  reserved.push({x:shipX(2200),y:cy,r:120}); /* 화물칸 해치 */
  var cand=[[230,0],[3960,0],[1995,-750],[1995,750]].map(function(c){return [shipX(c[0]),cy+c[1]*ky]});
  cand.sort(function(p,q){return dist(q[0],q[1],sp.x,sp.y)-dist(p[0],p[1],sp.x,sp.y)});
  extracts=cand.slice(0,3).map(function(c,i){return {x:c[0],y:c[1],r:80,id:'ABC'[i]}});
}
function buildShipPre(t){
  var cy=H/2,ky=H/2000,x,i;
  function sea(x0,y0,w,h){if(w>0&&h>0)solids.push({x:x0,y:y0,w:w,h:h,kind:'sea',riv:true})}
  for(x=0;x<W;x+=40){var h=Math.min(hullHalf(x),hullHalf(x+20),hullHalf(x+40)),w=Math.min(40,W-x);
    if(h<40){sea(x,0,w,H);continue}
    sea(x,0,w,cy-h);sea(x,cy+h,w,H-cy-h)}
  function house(bx,by,bw,bh,col){makeBuilding(Math.round(bx),Math.round(by),bw,bh,t);var b=blds[blds.length-1];b.col=col;return b}
  var bridge=house(shipX(640),cy-170,460,340,'#5a4a36');
  house(shipX(640),cy-570*ky,320,220,'#465058');
  house(shipX(640),cy+350*ky,320,220,'#465058');
  house(shipX(3350),cy-130,280,260,'#465058');
  /* v404: 배를 키우면서 갑판실 4채 추가 (선미 쪽 창고 · 선수 쪽 창고) */
  [-1,1].forEach(function(sd){
    house(shipX(1080),cy+sd*540*ky-110,260,220,'#4a4640');
    house(shipX(3200),cy+sd*430*ky-120,300,240,'#4a4640')});
  R.ship={bld:bridge,boxes:[],bays:[],on:false,warn:false,dir:1,flip:ri(0,1),n:0,
    pw:0,wave:-1,pt:0,pn:0,boarded:false,ropes:[],wvWarn:-1,wvHit:-1,wet:[],dry:[]};
  /* 굴뚝 */
  solids.push({x:Math.round(shipX(470)),y:Math.round(cy-65),w:130,h:130,kind:'stack'});
  /* 컨테이너 적재칸: 세로 줄 · 가운데는 통로 · 군데군데 비어 있음 */
  var cols=['#9a4a32','#2f6a80','#6b7a34','#8a6a2a','#6a3a5a','#3a5a4a'],top=Math.round(640*ky);
  for(x=Math.round(shipX(1400));x+180<=shipX(2960);x+=330){
    R.ship.bays.push(x);
    var n=Math.floor((top-110)/130);
    for(var side=-1;side<=1;side+=2)for(i=0;i<n;i++){
      if(Math.random()<.18)continue;
      var y0=side<0?cy-110-(i+1)*130:cy+110+i*130;
      solids.push({x:x,y:Math.round(y0),w:180,h:126,kind:'cargo',col:pick(cols)});
    }
  }
  /* 갑판 위 화물·계류 장치 */
  [[1180,-420,64,64,'crate'],[1190,380,64,64,'crate'],[3140,-380,120,28,'barrier'],[3140,350,120,28,'barrier'],[3780,-190,56,56,'crate'],[3780,140,56,56,'crate'],[4060,-28,48,56,'crate'],[1180,-40,28,110,'barrier']].forEach(function(c){
    solids.push({x:Math.round(shipX(c[0])),y:Math.round(cy+c[1]*ky),w:c[2],h:c[3],kind:c[4]})});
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
  buildHold();
  /* 고정이 풀린 컨테이너: 적재칸 사이 통로를 위아래로 쓸고 다닌다 */
  var want=Math.round(22*(R.map.mk||1)),lanes=S.bays.map(function(x){return x+255});
  lanes.unshift(S.bays[0]-75);
  for(tr=0;tr<3000&&S.boxes.length<want;tr++){
    var lx=lanes[tr%lanes.length]-33;
    var rc={x:Math.round(lx),y:ri(200,H-320),w:66,h:120,kind:'cargo',loose:true,col:'#c98a2a'};
    if(nearReserved(rc,40))continue;
    if(solids.some(function(s){return rectsOverlap(rc,s,6)})||S.boxes.some(function(q){return rectsOverlap(rc,q.r,90)})||conts.some(function(c){return rectsOverlap(rc,{x:c.x-20,y:c.y-20,w:40,h:40},10)}))continue;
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
  updPirates(dt);updHold(dt);if(state!=='raid'&&!R.spec)return;
  updWave(dt);
  if(T.st===1&&!S.warn){S.warn=true;sfxTick(120,.5,.14,'sawtooth');toast('배가 곧 '+(T.dir>0?'아래':'위')+'로 기울어집니다 · 컨테이너를 피하세요','#e8a33a')}
  if(T.st===2&&!S.on){S.on=true;S.warn=false;S.dir=T.dir;S.n++;sfxTick(60,.9,.2,'square');for(i=0;i<S.boxes.length;i++){S.boxes[i].v=60;S.boxes[i].hit=[]}}
  if(T.st!==2){if(S.on){S.on=false;wallDirty=true}return}
  shake=Math.max(shake,2.5);
  /* 사람은 미끄러진다 · 살금걸음(C)으로 몸을 낮추면 덜 밀림 */
  if(alive&&!inHold(P.x,P.y))moveEnt(P,0,S.dir*TILT_SPD*(sneakOn?.3:1)*dt);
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
      bx.hit.push(s);if(s.state==='patrol'){s.path=null;continue} /* 순찰 중에는 밀려나기만 한다 */
      s.hp-=CARGO_SCAV;s.hpShow=2.5;addFloater(s.x,s.y-18,'충돌 -'+CARGO_SCAV,'#ffb347');s.path=null;if(s.hp<=0)killScav(s,'env')}
  }
}
/* ===== v408 갑판을 덮치는 파도: 예고 뒤 한쪽 난간에서 큰 파도가 넘어와 반대편까지 쓸고 간다.
   파도가 오는 쪽에 컨테이너·벽이 바짝 있거나 갑판실 안이면 안 휩쓸린다. 시각은 R.clock 으로만 정해져 멀티에서도 같다 ===== */
/* 기울기 두 번에 한 번, 평온한 구간에만 온다 (첫 파도 36초 예고) */
var WAVE_P=TILT_P*2,WAVE_AT=TILT_P+8,WAVE_WARN=3.5,WAVE_DUR=2.2,WAVE_COVER=80,WAVE_BAND=80;
/* st: 0=평온 · 1=예고 · 2=덮치는 중. sd: 파도가 넘어오는 쪽 (-1 위 난간, 1 아래 난간) */
function waveInfo(){
  var i=Math.floor(R.clock/WAVE_P),p=R.clock%WAVE_P,hit=WAVE_AT+WAVE_WARN,sd=(i+R.ship.flip)%2?1:-1;
  var st=p>=hit&&p<hit+WAVE_DUR?2:p>=WAVE_AT&&p<hit?1:0,m=H/2-140,v=m*2/WAVE_DUR;
  return {i:i,st:st,sd:sd,left:hit-p,v:v,front:H/2+sd*(m-v*(p-hit))};
}
/* 파도가 sd 쪽에서 올 때 e 가 가려져 있는가 */
function waveCover(e,sd){
  var i,b,s;
  for(i=0;i<blds.length;i++){b=blds[i];if(e.x>b.x&&e.x<b.x+b.w&&e.y>b.y&&e.y<b.y+b.h)return true}
  for(i=0;i<solids.length;i++){s=solids[i];
    if(s.kind==='sea'||s.kind==='barrier')continue; /* 낮은 방벽은 파도가 넘는다 */
    if(s.x>e.x+e.r*.6||s.x+s.w<e.x-e.r*.6)continue;
    var gap=sd<0?e.y-(s.y+s.h):s.y-e.y;
    if(gap>=-2&&gap<=e.r+WAVE_COVER)return true}
  return false;
}
function updWave(dt){
  var S=R.ship,W0=waveInfo();
  if(W0.st===1&&S.wvWarn!==W0.i){S.wvWarn=W0.i;sfxTick(90,.8,.18,'sawtooth');toast((W0.sd<0?'위':'아래')+'쪽 난간에 큰 파도 · 컨테이너 뒤에 숨으세요','#6fc3ff')}
  if(W0.st!==2){if(S.wet.length||S.dry.length){S.wet=[];S.dry=[]}return}
  if(S.wvHit!==W0.i){S.wvHit=W0.i;S.wet=[];S.dry=[];sfxTick(50,1.2,.22,'sawtooth')}
  if(!inHold(P.x,P.y))shake=Math.max(shake,3);
  var list=[],k;
  if(state==='raid'&&!R.spec&&!P.downed&&!inHold(P.x,P.y))list.push(P);
  for(k=0;k<scavs.length;k++){var s=scavs[k];if(!(s.dead||s.cage||s.dummy||inHold(s.x,s.y)||(R.mpAll&&window.MPG&&MPG.zFollow(s))))list.push(s)}
  for(k=0;k<list.length;k++){var e=list[k];
    if(S.dry.indexOf(e)>=0)continue;
    if(S.wet.indexOf(e)<0){
      var d=W0.sd*(e.y-W0.front);if(d<0||d>WAVE_BAND)continue; /* 아직 안 닿았거나 이미 지나감 */
      if(waveCover(e,W0.sd)){S.dry.push(e);if(e===P)addFloater(P.x,P.y-20,'버텼다','#5fd0a8');continue}
      S.wet.push(e);if(e===P){P.hurt=Math.max(P.hurt,.3);toast('파도에 휩쓸렸습니다','#6fc3ff')}else e.path=null;
    }
    /* 떠밀림: 벽을 뚫지 않게 잘게 나눠 옮기고, 무언가에 걸리면 거기서 멈춘다 */
    var rest=W0.v*dt;
    while(rest>0){var step=Math.min(8,rest),oy=e.y;rest-=step;moveEnt(e,0,-W0.sd*step);
      if((oy-e.y)*W0.sd<step*.3){S.wet.splice(S.wet.indexOf(e),1);S.dry.push(e);break}}
  }
}
function drawWave(now){
  var w=waveInfo();if(!w.st)return;
  var cy=H/2,x0=shipX(100),x1=shipX(4300),i,x,N=60;
  ctx.save();
  if(w.st===1){ /* 예고: 파도가 올 난간 밖으로 물이 솟는다 */
    var grow=1-w.left/WAVE_WARN;
    ctx.strokeStyle='rgba(200,232,255,'+(.35+.45*Math.abs(Math.sin(now*7)))+')';ctx.lineWidth=18+50*grow;ctx.lineCap='round';ctx.beginPath();
    for(i=0;i<=N;i++){x=x0+(x1-x0)*i/N;var y=cy+w.sd*(hullHalf(Math.min(x,x1))+60-30*grow)+Math.sin(now*6+i)*8;ctx[i?'lineTo':'moveTo'](x,y)}
    ctx.stroke();
  }else{ /* 갑판을 가로지르는 물벽 */
    hullPath(ctx,1,0);ctx.clip();
    var f=w.front,tail=f+w.sd*240,gr=ctx.createLinearGradient(0,f,0,tail);
    gr.addColorStop(0,'rgba(235,248,255,.85)');gr.addColorStop(.25,'rgba(90,170,225,.6)');gr.addColorStop(1,'rgba(40,110,170,0)');
    ctx.fillStyle=gr;ctx.fillRect(x0,Math.min(f,tail),x1-x0,240);
    ctx.fillStyle='rgba(255,255,255,.75)';
    for(x=x0;x<x1;x+=46){ctx.beginPath();ctx.arc(x,f+Math.sin(now*9+x*.07)*10,14+6*Math.sin(x*.13),0,TAU);ctx.fill()}
  }
  ctx.restore();
  if(inHold(P.x,P.y)||R.spec)return;
  ctx.save();ctx.font='900 15px "Noto Sans KR",sans-serif';ctx.textAlign='center';
  var safe=waveCover(P,w.sd);
  ctx.fillStyle=safe?'#5fd0a8':'#ff6a3a';
  ctx.fillText((w.sd<0?'▼ ':'▲ ')+(w.st===2?'파도':'파도 '+Math.ceil(w.left)+'초')+' · '+(safe?'엄폐됨':'노출'),P.x,P.y-60);
  ctx.restore();
}
function drawCargo(r,now){
  ctx.fillStyle=r.col;ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=3;ctx.strokeRect(r.x+1.5,r.y+1.5,r.w-3,r.h-3);
  ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=2;ctx.beginPath();
  if(r.w>r.h)for(var x=r.x+14;x<r.x+r.w-6;x+=14){ctx.moveTo(x,r.y+6);ctx.lineTo(x,r.y+r.h-6)}
  else for(var y=r.y+14;y<r.y+r.h-6;y+=14){ctx.moveTo(r.x+6,y);ctx.lineTo(r.x+r.w-6,y)}
  ctx.stroke();
  if(!r.loose){ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(r.x,r.y+r.h/2);ctx.lineTo(r.x+r.w,r.y+r.h/2);ctx.stroke();return}
  /* 풀린 컨테이너는 노란 경고 띠 */
  ctx.fillStyle='#1c1a14';ctx.fillRect(r.x+4,r.y+4,r.w-8,10);ctx.fillStyle='#ffd050';for(var q=r.x+6;q<r.x+r.w-10;q+=18)ctx.fillRect(q,r.y+4,9,10);
  var T=tiltInfo();
  if(T.st){ /* 예고: 미끄러질 방향 화살표 */
    var cx=r.x+r.w/2,cy=r.y+r.h/2,d=T.dir;ctx.globalAlpha=T.st===2?.9:.4+.5*Math.abs(Math.sin(now*8));
    ctx.fillStyle='#ffd050';ctx.beginPath();ctx.moveTo(cx,cy+18*d);ctx.lineTo(cx-14,cy-6*d);ctx.lineTo(cx+14,cy-6*d);ctx.closePath();ctx.fill();ctx.globalAlpha=1}
}
function hullPath(c,k,grow){
  var x0=shipX(100),x1=shipX(4300),cy=H/2,i,N=80;
  c.beginPath();
  for(i=0;i<=N;i++){var x=x0+(x1-x0)*i/N,h=hullHalf(Math.min(x,x1));c[i?'lineTo':'moveTo'](x*k,(cy-h-grow*(h>1?1:0))*k)}
  for(i=N;i>=0;i--){var x2=x0+(x1-x0)*i/N,h2=hullHalf(Math.min(x2,x1));c.lineTo(x2*k,(cy+h2+grow*(h2>1?1:0))*k)}
  c.closePath();
}
/* 바닥: 바다 → 선체 → 갑판 */
function drawShipGround(now,vx,vy,vw,vh){
  var i,x,y,cy=H/2;
  ctx.save();
  ctx.fillStyle='#0f3a58';ctx.fillRect(vx-20,vy-20,vw+40,vh+40);
  ctx.strokeStyle='rgba(150,210,240,.35)';ctx.lineWidth=3;ctx.beginPath();
  for(y=Math.floor(vy/70)*70;y<vy+vh+70;y+=70)for(x=Math.floor(vx/130)*130-130;x<vx+vw+130;x+=130){
    var ox=x+((y/70|0)%2)*65+Math.sin(now*1.4+y*.03)*18,oy=y+Math.sin(now*2+x*.02)*6;ctx.moveTo(ox,oy);ctx.quadraticCurveTo(ox+22,oy-11,ox+44,oy)}
  ctx.stroke();
  /* 선체 외판과 흰 물거품 */
  hullPath(ctx,1,44);ctx.strokeStyle='rgba(220,240,255,.55)';ctx.lineWidth=12+Math.sin(now*3)*4;ctx.stroke();ctx.fillStyle='#7a2e24';ctx.fill();
  hullPath(ctx,1,22);ctx.fillStyle='#2b2f33';ctx.fill();
  hullPath(ctx,1,0);ctx.fillStyle='#6a5a46';ctx.fill();
  ctx.save();ctx.clip();
  ctx.strokeStyle='rgba(30,22,14,.4)';ctx.lineWidth=2;ctx.beginPath();
  for(y=Math.floor(vy/34)*34;y<vy+vh+34;y+=34){ctx.moveTo(vx,y);ctx.lineTo(vx+vw,y);
    for(x=Math.floor(vx/180)*180+((y/34|0)%3)*60;x<vx+vw;x+=180){ctx.moveTo(x,y);ctx.lineTo(x,y+34)}}
  ctx.stroke();ctx.restore();
  /* 난간: 노란 선 + 기둥 */
  hullPath(ctx,1,-18);ctx.strokeStyle='#d8b030';ctx.lineWidth=4;ctx.stroke();
  hullPath(ctx,1,8);ctx.strokeStyle='#c9ced3';ctx.lineWidth=5;ctx.setLineDash([10,26]);ctx.stroke();ctx.setLineDash([]);
  /* 적재칸 바닥 표시 */
  ctx.strokeStyle='rgba(216,176,48,.5)';ctx.lineWidth=3;
  R.ship.bays.forEach(function(bx){ctx.strokeRect(bx-8,cy-640*H/2000-8,196,640*H/2000-94);ctx.strokeRect(bx-8,cy+102,196,640*H/2000-94)});
  /* 뱃머리 닻줄 */
  ctx.strokeStyle='#23282c';ctx.lineWidth=9;ctx.setLineDash([14,6]);ctx.beginPath();ctx.moveTo(shipX(3900),cy-60);ctx.lineTo(shipX(4220),cy-12);ctx.moveTo(shipX(3900),cy+60);ctx.lineTo(shipX(4220),cy+12);ctx.stroke();ctx.setLineDash([]);
  drawPirBoats(now);drawHoldGround();
  /* 탈출 지점의 구명정 */
  extracts.forEach(function(e){
    ctx.fillStyle='#e8731f';ctx.beginPath();ctx.ellipse(e.x,e.y,72,32,0,0,TAU);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();
    ctx.fillStyle='#8a3f10';ctx.beginPath();ctx.ellipse(e.x,e.y,50,17,0,0,TAU);ctx.fill()});
  ctx.restore();
}
/* 머리 위: 마스트·크레인 팔, 빗물, 기울기 표시 */
function drawShip(now,vx,vy,vw,vh){
  var T=tiltInfo(),cy=H/2,sw=T.st===2?T.dir*40:Math.sin(now*.8)*10;
  drawHoldTop(now);
  if(inHold(P.x,P.y))return;
  ctx.save();
  [1290,3080].forEach(function(mx){var x=shipX(mx);
    ctx.strokeStyle='rgba(224,170,40,.55)';ctx.lineWidth=16;ctx.beginPath();ctx.moveTo(x,cy);ctx.lineTo(x+260,cy-300+sw);ctx.stroke();
    ctx.fillStyle='#b88a20';ctx.beginPath();ctx.arc(x,cy,22,0,TAU);ctx.fill();
    ctx.strokeStyle='rgba(20,20,20,.6)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+260,cy-300+sw);ctx.lineTo(x+260,cy-190+sw*2);ctx.stroke()});
  if(T.st===2){ /* 갑판을 쓸고 가는 빗물 */
    ctx.strokeStyle='rgba(170,210,235,.28)';ctx.lineWidth=2;ctx.beginPath();
    for(var i=0;i<60;i++){var rx=vx+(i*197.3)%vw,y=vy+(((i*91.7+T.dir*now*520)%vh)+vh)%vh;ctx.moveTo(rx,y);ctx.lineTo(rx+4,y+T.dir*38)}
    ctx.stroke()}
  if(T.st){ctx.font='900 15px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffd050';
    ctx.fillText((T.dir>0?'▼ ':'▲ ')+(T.st===2?'기울어짐':'곧 기울어짐')+' '+Math.ceil(T.left)+'초',P.x,P.y-42)}
  ctx.restore();
  drawWave(now);
}
/* ===== v403 해적 승선: 중반에 고속정이 붙고 해적이 난간을 넘어온다. 선원 스캐브(g)와 해적(r)은 서로 싸운다 ===== */
var PIR_AT=240,PIR_LEAD=20,PIR_GAP=.35,PIR_EVERY=180,PIR_N={n:24,c:28,t:32},PIR_N2={n:10,c:12,t:14},PIR_TIER={n:[2,3],c:[3,4],t:[4,5]};
function pirCount(){return PIR_N[R.mode.id]||24} /* 1차 인원 (대장 제외) */
/* v406: 4분에 1차, 그 뒤 3분마다. 2차부터는 적은 인원. 대장은 1차에만 */
function pirWaves(){return Math.floor((R.map.time-PIR_AT-1)/PIR_EVERY)+1}
function pirCum(w){return pirCount()+1+w*(PIR_N2[R.mode.id]||10)} /* w번째(0부터) 차수까지 올라왔어야 하는 누적 인원 */
function pirTotal(){return pirCum(pirWaves()-1)}
/* i번째 해적. 1차의 마지막(i===pirCount())이 대장 */
function mkPirate(i){
  var id=R.mode.id,tr=PIR_TIER[id]||[2,3],cap=i===pirCount(),tier=cap?Math.min(5,tr[1]+1):ri(tr[0],tr[1]),s=spawnScav(W/2,H/2,tier);
  s.faction='r';s.pirate=true;s.vis+=40;
  s.hp=s.maxhp=Math.round(s.maxhp*1.4);
  if(cap){
    s.pcap=true;s.hp=s.maxhp=Math.round(s.maxhp*2.2);
    s.armor=mkGear('armor',Math.min(6,tier+1));s.helmet=mkGear('helmet',Math.min(6,tier));
  }else if(i%3===2){ /* 셋 중 하나는 칼잡이 */
    s.melee=true;s.noGun=true;s.ammo=0;s.w.mag.n=0;s.mdmg=18+tier*5;s.msp=235;
  }
  return s;
}
/* 해적·선원이 서로를 노리는 상태인가 (교도소의 진영 적대와 같은 방식) */
function feud(){return !!(R.prison||(R.ship&&R.ship.boarded))}
/* v405: 고속정 6척 = 위 3척 + 아래 3척. 해적은 위·아래를 번갈아 올라온다 */
var PIR_BOATS=[[1100,-1],[1100,1],[2150,-1],[2150,1],[3100,-1],[3100,1]];
/* n번째 해적이 올라오는 난간 자리 (배 안쪽) */
function pirSpot(n){
  var bt=PIR_BOATS[n%PIR_BOATS.length],sd=bt[1],base=shipX(bt[0]),i,x,y;
  for(i=0;i<60;i++){x=base+rnd(-170,170);y=H/2+sd*(hullHalf(x)-rnd(40,90));if(pointFree(x,y,16))return {x:x,y:y,sd:sd}}
  return {x:base,y:H/2+sd*(hullHalf(base)-50),sd:sd};
}
function pirBoard(){
  var S=R.ship,p=pirSpot(S.pn),total=pirTotal(),s;
  if(R.mpAll){s=reinforce('pir',p.x,p.y);if(!s){S.pn=total;return}}
  else{s=mkPirate(S.pn);s.x=p.x;s.y=p.y}
  S.pn++;
  s.state='search';s.target={x:p.x+rnd(-260,260),y:H/2+rnd(-90,90)};s.searchT=0;s.alertT=0;s.ang=-p.sd*Math.PI/2;
  scavs.push(s);sendDeploy([s]);
  spark(p.x,p.y,'#cfe3ff',10);sfxTick(300,.12,.08,'square');
  alertScavs(p.x,p.y,800); /* 선원 스캐브가 난입을 눈치채고 몰려온다 */
  if(s.pcap)toast('해적 대장이 승선했습니다 · 좋은 전리품을 지녔습니다','#ff6a3a');
}
function updPirates(dt){
  var S=R.ship,N=pirWaves();
  /* 다음 차수 접근 경고 */
  if(S.pw<N&&R.clock>=PIR_AT+S.pw*PIR_EVERY-PIR_LEAD){
    if(R.clock<PIR_AT+S.pw*PIR_EVERY){sfxTick(180,.8,.16,'sawtooth');toast('고속정 6척이 접근합니다 · '+(S.pw+1)+'차 해적','#ff6a3a')}
    S.pw++}
  if(R.clock<PIR_AT)return;
  var w=Math.min(N-1,Math.floor((R.clock-PIR_AT)/PIR_EVERY));
  if(S.wave!==w){S.wave=w;S.boarded=true;sfxTick(90,.9,.2,'square');toast('해적 '+(w+1)+'차 승선! 위·아래 난간을 넘어옵니다','#e0533f')}
  if(!evAuth())return;
  /* 방 대표가 도중에 바뀌어도 이미 올라온 수를 세어 이어서 올린다 */
  if(R.mpAll){var left=R.pool.filter(function(q){return q.pool==='pir'&&q.res}).length;S.pn=pirTotal()-left}
  if(S.pn>=pirCum(w))return;
  S.pt-=dt;if(S.pt<=0){S.pt=PIR_GAP;pirBoard()}
}
/* 고속정과 갈고리 밧줄 (바다 위, 선체 바로 옆) */
function drawPirBoats(now){
  var t=R.clock-(PIR_AT-PIR_LEAD);if(t<0||Math.floor(t/PIR_EVERY)>=pirWaves())return;
  t%=PIR_EVERY;if(t>PIR_LEAD+40)return;
  var k=clamp(t/PIR_LEAD,0,1),ease=1-(1-k)*(1-k),go=clamp((t-PIR_LEAD-30)/10,0,1);
  PIR_BOATS.forEach(function(bt,i){
    var v=bt[0],sd=bt[1],tx=shipX(v),x=tx-(1-ease)*1200+go*go*1400,y=H/2+sd*(hullHalf(tx)+74)+Math.sin(now*3+i*2)*3;
    ctx.strokeStyle='rgba(230,245,255,.6)';ctx.lineWidth=k<1?9:4;ctx.beginPath();ctx.moveTo(x-70,y);ctx.lineTo(x-(k<1?230:110),y-14);ctx.moveTo(x-70,y);ctx.lineTo(x-(k<1?230:110),y+14);ctx.stroke();
    ctx.fillStyle='#1f2226';ctx.beginPath();ctx.moveTo(x+85,y);ctx.lineTo(x+40,y-25);ctx.lineTo(x-70,y-22);ctx.lineTo(x-70,y+22);ctx.lineTo(x+40,y+25);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#c0392b';ctx.lineWidth=4;ctx.stroke();
    ctx.fillStyle='#4a5058';ctx.fillRect(x-42,y-12,52,24);ctx.fillStyle='#111';ctx.fillRect(x-84,y-8,16,16);
    if(k>=1&&!go){ctx.strokeStyle='#c9b27a';ctx.lineWidth=3;ctx.beginPath();
      [-45,30].forEach(function(o){var ry=H/2+sd*(hullHalf(tx+o)-24);ctx.moveTo(x+o,y);ctx.lineTo(tx+o,ry);ctx.moveTo(tx+o-9,ry);ctx.lineTo(tx+o+9,ry)});ctx.stroke()}
  });
}
/* ===== v407 지하 화물칸: 갑판 해치로 내려가 밀수품을 턴다. 처음 내려간 순간부터 물이 차고, 다 차면 해치가 잠긴다 ===== */
var HOLD_T=45,HOLD_DMG=15,HOLD_W=900,HOLD_H=1100,HATCH_T=.8,HOLD_VIS=330;
function holdRect(){return {x:W-HOLD_W-150,y:Math.round(H/2-HOLD_H/2),w:HOLD_W,h:HOLD_H}}
function inHold(x,y){if(!(R&&R.ship))return false;var h=holdRect();return x>h.x-30&&x<h.x+h.w+30&&y>h.y-30&&y<h.y+h.h+30}
function hatchPos(){return {x:shipX(2200),y:H/2}}
function ladderPos(){var h=holdRect();return {x:h.x+h.w/2,y:h.y+80}}
/* 0=마름 ~ 1=가득 참 */
function holdLevel(){var t=R.ship.holdT0;return t==null?0:clamp((R.clock-t)/HOLD_T,0,1)}
function holdSlow(){return inHold(P.x,P.y)?1-.5*clamp((holdLevel()-.2)/.8,0,1):1}
/* 바다를 파내고 화물칸(벽·화물 더미·밀수품 상자)을 만든다. 갑판 배치가 끝난 뒤라 갑판 쪽 물건은 여기 생기지 않는다 */
function buildHold(){
  var h=holdRect(),T=24,x0=h.x-T,x1=h.x+h.w+T,y0=h.y-T,y1=h.y+h.h+T,keep=[];
  solids.forEach(function(s){
    if(s.kind!=='sea'||s.x>=x1||s.x+s.w<=x0){keep.push(s);return}
    function sea(x,y,w,hh){if(w>0&&hh>0)keep.push({x:x,y:y,w:w,h:hh,kind:'sea',riv:true})}
    var a=Math.max(s.x,x0),b=Math.min(s.x+s.w,x1);
    sea(s.x,s.y,a-s.x,s.h);sea(b,s.y,s.x+s.w-b,s.h);
    sea(a,s.y,b-a,y0-s.y);sea(a,y1,b-a,s.y+s.h-y1)});
  solids=keep;
  function add(x,y,w,hh,col){solids.push({x:x,y:y,w:w,h:hh,kind:'cargo',col:col})}
  add(x0,y0,x1-x0,T,'#2a2f33');add(x0,h.y+h.h,x1-x0,T,'#2a2f33');add(x0,h.y,T,h.h,'#2a2f33');add(h.x+h.w,h.y,T,h.h,'#2a2f33');
  /* 좁은 통로: 화물 더미 4줄, 틈이 좌우로 엇갈린다 */
  [[220,[[0,330],[440,460]]],[440,[[0,130],[240,440],[790,110]]],[670,[[0,560],[670,230]]],[880,[[0,200],[310,590]]]].forEach(function(row){
    row[1].forEach(function(p){add(h.x+p[0],h.y+row[0],p[1],90,pick(['#5a3a2a','#2f4a58','#48522c','#5a4a24']))})});
  /* 밀수품: 깊이 들어갈수록 좋다. 맨 아래 금고 1개는 고급 드랍 */
  [[80,160,2],[820,160,2],[70,380,2],[560,375,2],[840,610,3],[330,610,2],[80,830,3],[800,830,3],[120,1040,3],[780,1040,3]].forEach(function(c){
    addContainer(h.x+c[0],h.y+c[1],c[2]);conts[conts.length-1].name='밀수품 상자'});
  rollVault=true;addContainer(h.x+h.w/2,h.y+1040,3);rollVault=false;conts[conts.length-1].name='밀수 금고';
  R.ship.holdT0=null;R.ship.hat=0;R.ship.warn2=0;
}
function updHold(dt){
  var S=R.ship,L=holdLevel();
  if(S.holdT0!=null){ /* 남은 시간 경고 */
    var left=HOLD_T*(1-L),mine=inHold(P.x,P.y),step=left<=0?3:left<=10?2:left<=20?1:0;
    if(step>S.warn2){S.warn2=step;
      if(step===3)toast(mine?'화물칸이 물에 잠겼습니다 · 숨이 막히기 전에 사다리로 올라가세요':'화물칸이 물에 잠겼습니다 · 다시 내려갈 수 없습니다','#6fc3ff');
      else if(mine){toast('화물칸 침수 · '+(step===2?10:20)+'초 안에 사다리로 올라가세요','#ff6a3a');sfxTick(step===2?700:400,.4,.14,'square')}}
  }
  if(state!=='raid'||R.spec)return;
  var under=inHold(P.x,P.y);
  if(under)VIS_R=Math.min(VIS_R,HOLD_VIS);
  if(under&&L>=1){ /* v422: 다 차면 숨을 못 쉬지만 사다리로는 올라갈 수 있다 */
    P.hp-=HOLD_DMG*dt;P.hurt=Math.max(P.hurt,.3);
    if(P.hp<=0){P.hp=0;endRaid('drown');return}}
  var from=under?ladderPos():hatchPos(),on=dist(P.x,P.y,from.x,from.y)<46;
  if(!on){P.hatLock=false;S.hat=0;return}
  if(P.downed||P.hatLock||(!under&&L>=1)){S.hat=0;return}
  S.hat+=dt;if(S.hat<HATCH_T)return;
  S.hat=0;closeLoot();$('inv').hidden=true;
  var to=under?hatchPos():ladderPos();P.x=to.x;P.y=to.y;P.hatLock=true;cam.x=P.x;cam.y=P.y;
  if(!under&&S.holdT0==null){S.holdT0=R.clock;mpEv({k:'hold'});toast('화물칸에 물이 새기 시작합니다 · '+HOLD_T+'초 뒤 완전히 잠깁니다','#ff6a3a')}
  else toast(under?'갑판으로 올라왔습니다':'화물칸으로 내려왔습니다','#5fd0a8');
  sfxTick(520,.1,.07,'triangle');sfxTick(300,.2,.07,'triangle');
}
function drawHoldGround(){
  var h=holdRect(),p=hatchPos(),l=ladderPos(),y,L=holdLevel();
  ctx.fillStyle='#2b2620';ctx.fillRect(h.x,h.y,h.w,h.h);
  ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=2;ctx.beginPath();for(y=h.y+40;y<h.y+h.h;y+=40){ctx.moveTo(h.x,y);ctx.lineTo(h.x+h.w,y)}ctx.stroke();
  /* 갑판 해치 · 화물칸 사다리 */
  ctx.fillStyle=L>=1?'#3a2a2a':'#15181a';ctx.fillRect(p.x-40,p.y-40,80,80);
  ctx.strokeStyle=L>=1?'#a04030':'#d8b030';ctx.lineWidth=6;ctx.strokeRect(p.x-40,p.y-40,80,80);
  [l,L>=1?null:p].forEach(function(q){if(!q)return;ctx.strokeStyle='#b9c0c6';ctx.lineWidth=4;ctx.beginPath();
    ctx.moveTo(q.x-16,q.y-30);ctx.lineTo(q.x-16,q.y+30);ctx.moveTo(q.x+16,q.y-30);ctx.lineTo(q.x+16,q.y+30);
    for(var i=-22;i<=22;i+=11){ctx.moveTo(q.x-16,q.y+i);ctx.lineTo(q.x+16,q.y+i)}ctx.stroke()});
}
/* v421: 갑판과 화물칸은 서로 안 보인다. 지금 있는 쪽이 아닌 곳을 덮어 가린다 */
function viewInHold(){return R.spec?cam.x>=holdRect().x-60:inHold(P.x,P.y)}
function drawZoneMask(now,vx,vy,vw,vh){
  var h=holdRect(),m=40,x0=h.x-m,y0=h.y-m,w=h.w+m*2,hh=h.h+m*2,x,y;
  ctx.save();ctx.beginPath();
  if(viewInHold()){ /* 화물칸: 벽 바깥은 전부 어둠 */
    ctx.rect(vx-80,vy-80,vw+160,vh+160);ctx.rect(h.x-24,h.y-24,h.w+48,h.h+48);
    ctx.fillStyle='#04070a';ctx.fill('evenodd');ctx.restore();return}
  /* 갑판: 화물칸 자리는 그냥 바다로 보인다 (drawShipGround 의 물결과 같은 식) */
  ctx.rect(x0,y0,w,hh);ctx.clip();ctx.fillStyle='#0f3a58';ctx.fillRect(x0,y0,w,hh);
  ctx.strokeStyle='rgba(150,210,240,.35)';ctx.lineWidth=3;ctx.beginPath();
  for(y=Math.floor(y0/70)*70-70;y<y0+hh+70;y+=70)for(x=Math.floor(x0/130)*130-130;x<x0+w+130;x+=130){
    var ox=x+((y/70|0)%2)*65+Math.sin(now*1.4+y*.03)*18,oy=y+Math.sin(now*2+x*.02)*6;ctx.moveTo(ox,oy);ctx.quadraticCurveTo(ox+22,oy-11,ox+44,oy)}
  ctx.stroke();ctx.restore();
}
/* 물·안내 글자는 상자와 사람 위에 그린다 */
function drawHoldTop(now){
  var h=holdRect(),L=holdLevel(),S=R.ship;
  ctx.save();ctx.textAlign='center';ctx.font='900 13px "Noto Sans KR",sans-serif';
  if(L>0){ctx.fillStyle='rgba(40,120,170,'+(.12+.4*L)+')';ctx.fillRect(h.x,h.y,h.w,h.h);
    ctx.strokeStyle='rgba(180,225,250,.3)';ctx.lineWidth=2;ctx.beginPath();
    for(var y=h.y+30;y<h.y+h.h;y+=70)for(var x=h.x+20;x<h.x+h.w-60;x+=120){var ox=x+Math.sin(now*2+y)*14;ctx.moveTo(ox,y);ctx.quadraticCurveTo(ox+18,y-8,ox+36,y)}ctx.stroke()}
  if(S.hat>0){ctx.strokeStyle='#5fd0a8';ctx.lineWidth=5;ctx.beginPath();ctx.arc(P.x,P.y,26,-Math.PI/2,-Math.PI/2+TAU*S.hat/HATCH_T);ctx.stroke()}
  ctx.restore();
}
/* 안내 글자는 어둠(시야) 위에 그려야 읽힌다 */
function drawHoldText(){
  var p=hatchPos(),l=ladderPos(),L=holdLevel();
  ctx.save();ctx.textAlign='center';ctx.font='900 13px "Noto Sans KR",sans-serif';
  ctx.fillStyle='#ffe08a';
  if(viewInHold())ctx.fillText('사다리 · 위에 서면 올라감',l.x,l.y-40);
  else ctx.fillText(L>=1?'해치 잠김 (침수)':'화물칸 해치 · 위에 서면 내려감',p.x,p.y-50);
  if(inHold(P.x,P.y)){ctx.fillStyle=L>.6?'#ff6a3a':'#9fd8ff';ctx.fillText(L>=1?'익사 위험 · 사다리로!':'침수 '+Math.round(L*100)+'% · '+Math.ceil(HOLD_T*(1-L))+'초',P.x,P.y-42)}
  ctx.restore();
}
