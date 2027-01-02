'use strict';
/* ===== v486 수몰 도시: 옥상 파밍 · 헤엄 · 모터보트(시동/표류) · 침수와 수리 =====
   물은 solids 가 아니다. 옥상(R.flood.roofs)과 널빤지 다리(R.flood.br) 위가 아니면 물.
   몰고 있는 보트는 운전자 기기에서만, 세워 둔 보트는 각 기기가 계산하고 'bt' 이벤트로 맞춘다 */
var BT_R=28,BT_V=430,BT_BACK=150,BT_HOLD=.6,BT_FIXD=75,BT_BAIL=30,BT_LEAK=.012,BT_LEAKMAX=12,BT_SPLASH=.03,BT_DRAG=55,BT_CUR=24,
    FL_EDGE=170,FL_LINE=24,BT_EAR=800,BT_IDLE=320,SWIM_SPD=68,SWIM_SNEAK=42,
    SWIM_SPREAD_MUL=1.6,SWIM_SPREAD_ADD=.05,SWIM_REC=1.8,SWIM_SCAV=.65;
function flIn(r,x,y,m){return x>=r.x+m&&x<=r.x+r.w-m&&y>=r.y+m&&y<=r.y+r.h-m}
function flOnRoof(x,y,m){
  var F=R&&R.flood;if(!F)return true;m=m||0;var i;
  for(i=0;i<F.roofs.length;i++)if(flIn(F.roofs[i],x,y,m))return true;
  if(!m)for(i=0;i<F.br.length;i++)if(flIn(F.br[i],x,y,0))return true;
  return false;
}
/* ---- 맵 생성 ---- */
function buildFlood(){
  var F=R.flood={roofs:[],br:[],boats:[],poles:[],drive:null,arm:false,sendT:0,noiseT:0,cur:rnd(0,TAU),deco:[],fix:null,swimMsg:false},i,j;
  /* v500: 맵 둘레는 항상 보트가 다닐 수 있는 물 — 시작·탈출 지점과 옥상을 안쪽으로 */
  spawns.concat(extracts).forEach(function(p){p.x=clamp(p.x,FL_EDGE+170,W-FL_EDGE-170);p.y=clamp(p.y,FL_EDGE+130,H-FL_EDGE-130)});
  function roof(x,y,w,h,kind){
    var r={x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h),kind:kind||'',c:F.roofs.length,col:pick(['#6b6660','#5f6468','#74605a','#66685a','#5c5f6b'])};
    F.roofs.push(r);return r;
  }
  /* 스폰·탈출 지점은 선착장 옥상 */
  spawns.concat(extracts).forEach(function(p){
    var w=340,h=260,x=clamp(p.x-w/2,FL_EDGE,W-FL_EDGE-w),y=clamp(p.y-h/2,FL_EDGE,H-FL_EDGE-h);
    if(!F.roofs.some(function(r){return flIn(r,p.x,p.y,60)}))roof(x,y,w,h,'dock');
  });
  var mall=roof(W/2-380,H/2-260,760,520,'mall');
  var cols=Math.max(3,Math.round(W/720)),rows=Math.max(3,Math.round(H/640)),cw=W/cols,ch=H/rows;
  for(j=0;j<rows;j++)for(i=0;i<cols;i++){
    var w=Math.min(rnd(270,440),cw-200),h=Math.min(rnd(220,360),ch-200),o={x:i*cw+rnd(100,Math.max(100,cw-w-100)),y:j*ch+rnd(100,Math.max(100,ch-h-100)),w:w,h:h};
    o.x=clamp(o.x,FL_EDGE,W-FL_EDGE-o.w);o.y=clamp(o.y,FL_EDGE,H-FL_EDGE-o.h);
    if(F.roofs.some(function(r){return rectsOverlap(o,r,170)}))continue;
    roof(o.x,o.y,o.w,o.h);
  }
  /* 널빤지 다리: 걸어서 건널 수 있지만 보트의 뱃길은 막는다 */
  var cand=[],L=F.roofs;
  for(i=0;i<L.length;i++)for(j=0;j<L.length;j++){
    var a=L[i],b=L[j],gx=b.x-(a.x+a.w),gy=b.y-(a.y+a.h),lo,hi;
    if(gx>0&&gx<430){lo=Math.max(a.y,b.y)+20;hi=Math.min(a.y+a.h,b.y+b.h)-20;
      if(hi-lo>=56)cand.push({a:a,b:b,x:a.x+a.w-8,y:Math.round(rnd(lo,hi-56)),w:gx+16,h:56})}
    if(gy>0&&gy<430){lo=Math.max(a.x,b.x)+20;hi=Math.min(a.x+a.w,b.x+b.w)-20;
      if(hi-lo>=56)cand.push({a:a,b:b,x:Math.round(rnd(lo,hi-56)),y:a.y+a.h-8,w:56,h:gy+16})}
  }
  var want=Math.round(L.length*.28);
  cand.xzShuf().forEach(function(q){
    if(F.br.length>=want||q.a.c===q.b.c)return;
    if(L.some(function(r){return r!==q.a&&r!==q.b&&rectsOverlap(q,r,20)})||F.br.some(function(r){return rectsOverlap(q,r,60)}))return;
    F.br.push({x:q.x,y:q.y,w:Math.round(q.w),h:q.h});
    var from=q.b.c,to=q.a.c;L.forEach(function(r){if(r.c===from)r.c=to});
  });
  function keep(x,y,d){return spawns.concat(extracts).some(function(p){return dist(p.x,p.y,x,y)<d})}
  /* 옥상 엄폐물과 상자 */
  L.forEach(function(r){
    var n=r.kind==='mall'?9:r.kind==='dock'?1:ri(1,3),t=0,k=0,x,y;
    while(k<n&&t++<80){
      var kd=Math.random()<.6?'crate':'barrier',w=kd==='crate'?ri(36,56):Math.random()<.5?ri(90,120):26,h=kd==='crate'?w:w>40?26:ri(90,120);
      var o={x:Math.round(rnd(r.x+50,r.x+r.w-50-w)),y:Math.round(rnd(r.y+50,r.y+r.h-50-h)),w:w,h:h,kind:kd};
      if(o.x<r.x+40||o.y<r.y+40||keep(o.x+w/2,o.y+h/2,130)||solids.some(function(s){return rectsOverlap(o,s,44)})||F.br.some(function(s){return rectsOverlap(o,s,50)}))continue;
      solids.push(o);k++;
    }
    var m=r.kind==='mall'?9:r.kind==='dock'?(Math.random()<.5?1:0):ri(1,3);t=0;k=0;
    while(k<m&&t++<80){
      x=rnd(r.x+34,r.x+r.w-34);y=rnd(r.y+34,r.y+r.h-34);
      if(keep(x,y,110)||!pointFree(x,y,22)||conts.some(function(c){return dist(c.x,c.y,x,y)<70}))continue;
      addContainer(x,y,r.kind==='mall'&&k<4?3:wpick(R.mode.bld));k++;
    }
    reserved.push({x:r.x+r.w/2,y:r.y+r.h/2,r:Math.max(r.w,r.h)/2});
  });
  /* 물 아래 잠긴 것들 (그림만) */
  for(i=0;i<Math.round(W*H/90000);i++)F.deco.push({x:rnd(0,W),y:rnd(0,H),w:rnd(50,190),h:rnd(34,120),k:Math.random()<.35?1:0});
  /* 보트: 시작 지점마다 한 대, 그 밖에 몇 대 */
  function boatAt(r){
    var sides=[[r.x+r.w/2,r.y-38,0],[r.x+r.w/2,r.y+r.h+38,0],[r.x-38,r.y+r.h/2,Math.PI/2],[r.x+r.w+38,r.y+r.h/2,Math.PI/2]].xzShuf();
    for(var s=0;s<4;s++){var p=sides[s];
      if(p[0]<70||p[1]<70||p[0]>W-70||p[1]>H-70||flOnRoof(p[0],p[1])||F.br.some(function(q){return flIn({x:q.x-50,y:q.y-50,w:q.w+100,h:q.h+100},p[0],p[1],0)})||F.boats.some(function(b){return dist(b.x,b.y,p[0],p[1])<200}))continue;
      var t={i:F.boats.length,x:Math.round(p[0]),y:Math.round(p[1]),a:p[2],v:0,water:0,leak:0,eng:true,dead:false,rem:0,flash:0,crashT:-9,sendT:0,use:null};
      t.use={gen:true,bt:t.i,name:'보트',x:t.x,y:t.y,w:24,h:24,items:[],tier:0};
      F.boats.push(t);conts.push(t.use);return true}
    return false;
  }
  spawns.forEach(function(s){var r=F.roofs.filter(function(q){return flIn(q,s.x,s.y,20)})[0];if(r)boatAt(r)});
  var more=F.boats.length+Math.round(5*(R.map.mk||1)),tr=0;
  while(F.boats.length<more&&tr++<200)boatAt(pick(F.roofs));
  buildPoles();
}
/* ---- v498 감전: 물 위의 배전함을 맞히면 주변 물이 감전된다. 감전만으로 스캐브는 죽지 않는다 ---- */
var EZ_LEN=700,EZ_GAP=430,EZ_HIT=16,EZ_WARN=.8,EZ_LIVE=6,EZ_CD=45,EZ_DPS=15,EZ_STUN=4,EZ_ZAP=3,EZ_SLOW=.6;
/* v499: 옥상 두 채 사이의 좁은 물길(길목)에 배전함을 놓고, 물길을 따라 긴 띠 모양으로 감전 */
function buildPoles(){
  var F=R.flood,n=Math.round(6*(R.map.mk||1)),L=F.roofs,c=[],i,j;
  for(i=0;i<L.length;i++)for(j=0;j<L.length;j++){
    var a=L[i],b=L[j],gx=b.x-(a.x+a.w),gy=b.y-(a.y+a.h),lo,hi;
    if(gx>90&&gx<EZ_GAP){lo=Math.max(a.y,b.y);hi=Math.min(a.y+a.h,b.y+b.h);
      if(hi-lo>=80)c.push({x:a.x+a.w+gx/2,y:(lo+hi)/2,hw:gx/2,hh:EZ_LEN/2,gap:gx})}
    if(gy>90&&gy<EZ_GAP){lo=Math.max(a.x,b.x);hi=Math.min(a.x+a.w,b.x+b.w);
      if(hi-lo>=80)c.push({x:(lo+hi)/2,y:a.y+a.h+gy/2,hw:EZ_LEN/2,hh:gy/2,gap:gy})}
  }
  c.xzShuf();c.sort(function(p,q){return (p.gap>300)-(q.gap>300)}); /* 좁은 길목 먼저 */
  function ok(p,sep){
    return !flOnRoof(p.x,p.y)&&!F.br.some(function(q){return flIn({x:q.x-30,y:q.y-30,w:q.w+60,h:q.h+60},p.x,p.y,0)})
      &&!spawns.concat(extracts).some(function(q){return dist(q.x,q.y,p.x,p.y)<550})
      &&!F.poles.some(function(q){return dist(q.x,q.y,p.x,p.y)<sep})&&!F.boats.some(function(q){return ezIn(p,q.x,q.y,40)});
  }
  [650,450].forEach(function(sep){
    for(var k=0;k<c.length&&F.poles.length<n;k++){var p=c[k];if(ok(p,sep))F.poles.push({x:Math.round(p.x),y:Math.round(p.y),hw:Math.round(p.hw),hh:Math.round(p.hh),t0:-1e9,n:0})}
  });
}
function ezIn(z,x,y,m){return Math.abs(x-z.x)<z.hw+m&&Math.abs(y-z.y)<z.hh+m}
/* 구역을 가장 빨리 벗어나는 방향: 물길을 따라 중심에서 멀어지는 쪽 */
function ezAway(z,x,y){return z.hh>z.hw?(y>z.y?Math.PI/2:-Math.PI/2):(x>z.x?0:Math.PI)}
/* 0 대기 · 1 예고 · 2 감전 중 · 3 충전 중 */
function ezPhase(z){var t=R.clock-z.t0;return t<EZ_WARN?1:t<EZ_WARN+EZ_LIVE?2:t<EZ_WARN+EZ_LIVE+EZ_CD?3:0}
function ezFire(i,remote){
  var z=R&&R.flood&&R.flood.poles[i];if(!z||ezPhase(z))return;
  z.t0=R.clock;z.n++;spark(z.x,z.y,'#ffe95a',16);
  if(dist(z.x,z.y,P.x,P.y)<900)sfxTick(900,.25,.14,'square');
  if(!remote)mpEv({k:'ez',i:i});
}
function ezRay(sx,sy,ux,uy,max){
  var L=R.flood.poles,best=-1,bt=max,i;
  for(i=0;i<L.length;i++){var t=rayCircle(sx,sy,ux,uy,L[i].x,L[i].y,EZ_HIT,bt);if(t<bt){bt=t;best=i}}
  return best<0?null:{i:best,t:bt};
}
function ezBlast(x,y,r){var L=R.flood.poles,i;for(i=0;i<L.length;i++)if(dist(x,y,L[i].x,L[i].y)<r+EZ_HIT)ezFire(i)}
/* 예고 중이거나 감전 중인 구역 */
function ezNear(x,y,m){
  var L=R.flood.poles,i;
  for(i=0;i<L.length;i++){var p=ezPhase(L[i]);if((p===1||p===2)&&ezIn(L[i],x,y,m))return L[i]}
  return null;
}
function updPoles(dt){
  var F=R.flood,L=F.poles,i,j;
  if(P.ezT>0)P.ezT-=dt;
  for(i=0;i<F.boats.length;i++)if(F.boats[i].zap>0)F.boats[i].zap-=dt;
  for(i=0;i<L.length;i++){var z=L[i];if(ezPhase(z)!==2)continue;
    if(ezIn(z,P.x,P.y,400)){z.snd=(z.snd||0)-dt;if(z.snd<=0){z.snd=.35;sfxTick(1200+rnd(-300,300),.06,.07,'square')}}
    var t=btBoat();
    if(t&&ezIn(z,t.x,t.y,BT_R)&&t.ezHit!==i+':'+z.n){t.ezHit=i+':'+z.n;t.zap=EZ_ZAP;t.eng=false;shake=8;btSend(t);toast('감전! 시동이 꺼졌습니다 · '+EZ_ZAP+'초 동안 다시 못 겁니다','#ffe95a')}
    if(!R.spec&&flSwimming()&&ezIn(z,P.x,P.y,0)&&!(P.downed&&R.mpAll)){
      P.ezT=.3;P.hp-=EZ_DPS*dt;P.hurt=Math.max(P.hurt,.5);
      F.ezTxt=(F.ezTxt||0)-dt;if(F.ezTxt<=0){F.ezTxt=.5;P.hitT=.5;shake=Math.max(shake,4);addFloater(P.x,P.y-20,'감전','#ffe95a')}
      if(P.hp<=0){P.hp=0;endRaid('dead');return}
    }
    for(j=0;j<scavs.length;j++){var s=scavs[j];
      if(s.dead||(R.mpAll&&window.MPG&&MPG.zFollow(s)))continue;
      var boat=s.boat!=null,wet=flWet(s);if(!(boat||wet)||!ezIn(z,s.x,s.y,boat?BT_R:0))continue;
      if(s.ezHit!==i+':'+z.n){s.ezHit=i+':'+z.n;s.stunT=Math.max(s.stunT||0,EZ_STUN);s.tq=false;s.aimT=0;spark(s.x,s.y,'#ffe95a',8)}
      if(wet){s.hp=Math.max(Math.min(s.hp,1),s.hp-EZ_DPS*dt);s.hpShow=2}
    }
  }
}
function drawZones(now){
  var L=R.flood.poles,i,k;
  for(i=0;i<L.length;i++){var z=L[i],p=ezPhase(z);if(p!==1&&p!==2)continue;
    var x0=z.x-z.hw,y0=z.y-z.hh,w=z.hw*2,h=z.hh*2;
    ctx.save();
    if(p===1){ctx.strokeStyle=(now*10|0)%2?'rgba(255,233,90,.9)':'rgba(255,233,90,.3)';ctx.lineWidth=3;ctx.setLineDash([12,10]);ctx.strokeRect(x0,y0,w,h)}
    else{ctx.fillStyle='rgba(255,233,90,'+(.14+.05*Math.sin(now*30))+')';ctx.fillRect(x0,y0,w,h);
      ctx.strokeStyle='rgba(255,233,90,.8)';ctx.lineWidth=2;ctx.strokeRect(x0,y0,w,h);ctx.strokeStyle='rgba(225,250,255,.85)';ctx.beginPath();
      var v=h>w,len=v?h:w,wid=v?w:h;
      for(k=0;k<4;k++){var u=0,c=(k+.5)/4*wid;ctx.moveTo(v?x0+c:x0,v?y0:y0+c);
        while(u<len){u=Math.min(len,u+34);var o=c+rnd(-22,22);ctx.lineTo(v?x0+o:x0+u,v?y0+u:y0+o)}}
      ctx.stroke()}
    ctx.restore();
  }
}
function drawPoles(now,vx,vy,vw,vh){
  var L=R.flood.poles,i;
  for(i=0;i<L.length;i++){var z=L[i];if(z.x<vx-30||z.x>vx+vw+30||z.y<vy-30||z.y>vy+vh+30)continue;
    var p=ezPhase(z);
    ctx.save();ctx.translate(z.x,z.y);
    ctx.fillStyle='#4a3a2a';ctx.beginPath();ctx.arc(0,0,9,0,TAU);ctx.fill();
    ctx.fillStyle=p===3?'#555a5e':'#c9b23a';ctx.fillRect(-13,-8,26,16);ctx.strokeStyle='#1c1c1c';ctx.lineWidth=2;ctx.strokeRect(-13,-8,26,16);
    ctx.fillStyle='#1c1c1c';ctx.beginPath();ctx.moveTo(2,-6);ctx.lineTo(-5,1);ctx.lineTo(0,1);ctx.lineTo(-2,6);ctx.lineTo(5,-1);ctx.lineTo(0,-1);ctx.fill();
    ctx.restore();
  }
}
/* ---- 스캐브: 옥상에서만 산다 ---- */
function flClu(x,y){var L=R.flood.roofs,i,b=null,bd=1e9;
  for(i=0;i<L.length;i++){var r=L[i],d=dist(x,y,clamp(x,r.x,r.x+r.w),clamp(y,r.y,r.y+r.h));if(d<bd){bd=d;b=r}}
  return b?b.c:0;
}
function flWaypoint(s){
  var c=flClu(s.x,s.y),L=R.flood.roofs.filter(function(r){return r.c===c}),i;
  if(Math.random()<.25){var near=R.flood.roofs.filter(function(r){return r.c!==c&&dist(s.x,s.y,r.x+r.w/2,r.y+r.h/2)<700});if(near.length)L=near}
  s.target=null;
  for(i=0;i<30;i++){var r=pick(L),x=rnd(r.x+30,r.x+r.w-30),y=rnd(r.y+30,r.y+r.h-30);
    if(pointFree(x,y,16)&&dist(x,y,s.x,s.y)>80){s.target={x:x,y:y};break}}
  if(!s.target)s.target={x:s.x,y:s.y};
  s.wpT=0;s.state='patrol';s.waiting=0;
}
/* v496: 스캐브도 헤엄친다. 느려지고 탄이 더 퍼진다 */
function flWet(s){return !!(R&&R.flood&&s.boat==null&&!flOnRoof(s.x,s.y))}
function flScavStep(s,dt){
  var x=s.x,y=s.y,wet=flWet(s);
  updScav(s,dt);
  if(wet&&!s.dead){s.x=x+(s.x-x)*SWIM_SCAV;s.y=y+(s.y-y)*SWIM_SCAV;s.spd*=SWIM_SCAV}
  if(!s.dead&&s.state==='patrol'&&!(s.stunT>0)&&flWet(s)){var z=ezNear(s.x,s.y,14);
    if(z){
      if(ezIn(z,x,y,14)){var a=ezAway(z,x,y);s.x=x+Math.cos(a)*70*SWIM_SCAV*dt;s.y=y+Math.sin(a)*70*SWIM_SCAV*dt;s.path=null}
      else{s.x=x;s.y=y;s.spd=0}}}
}
function flDrawScavSwim(s,now){
  if(!flWet(s))return;
  ctx.save();
  ctx.fillStyle='rgba(30,100,135,.5)';ctx.beginPath();ctx.arc(s.x,s.y,19,0,TAU);ctx.fill();
  var u=(now*(s.spd>1?1.8:.7))%1;ctx.strokeStyle='rgba(210,240,255,.6)';ctx.lineWidth=2;ctx.globalAlpha=1-u;
  ctx.beginPath();ctx.arc(s.x,s.y,17+u*14,0,TAU);ctx.stroke();
  ctx.restore();
}
/* ---- v488 보트 타는 스캐브: 위치의 기준은 스캐브(멀티 동기화 그대로), 배는 따라 그린다 ---- */
var BT_SCAVS=3,BT_SCAV_V=220,BT_SCAV_CRUISE=140;
function flWaterFree(x,y){
  var all=R.flood.roofs.concat(R.flood.br),m=BT_R+30,i;
  if(x<80||y<80||x>W-80||y>H-80)return false;
  for(i=0;i<all.length;i++)if(flIn({x:all[i].x-m,y:all[i].y-m,w:all[i].w+m*2,h:all[i].h+m*2},x,y,0))return false;
  return true;
}
function flWaterPoint(x,y,rad){
  for(var i=0;i<60;i++){var px=x==null?rnd(100,W-100):x+rnd(-rad,rad),py=y==null?rnd(100,H-100):y+rnd(-rad,rad);if(flWaterFree(px,py))return {x:px,y:py}}
  return null;
}
function spawnBoatScavs(m){
  var F=R.flood,n=Math.round(BT_SCAVS*(R.map.mk||1)),k=0,tr=0;
  while(k<n&&tr++<300){
    var p=flWaterPoint();
    if(!p||(R.mpAll?spawns:[spawns[R.spIdx]]).some(function(q){return dist(q.x,q.y,p.x,p.y)<1300})||F.boats.some(function(b){return dist(b.x,b.y,p.x,p.y)<400}))continue;
    var s=spawnScav(p.x,p.y,wpick(m.tm[1]));
    var t={i:F.boats.length,x:p.x,y:p.y,a:rnd(0,TAU),v:0,water:0,leak:0,eng:true,dead:false,rem:0,flash:0,crashT:-9,sendT:0,use:null,rider:s,hp:s.hp};
    t.use={gen:true,bt:t.i,name:'보트',x:p.x,y:p.y,w:24,h:24,items:[],tier:0};
    s.boat=t.i;s.ba=t.a;F.boats.push(t);scavs.push(s);k++;
  }
}
/* updScav 는 보고 쏘는 판단만 쓰고, 이동은 물 위에서 따로 한다 */
function flScavBoat(s,dt){
  var x=s.x,y=s.y;
  updScav(s,dt);
  s.x=x;s.y=y;
  var t=R.flood.boats[s.boat];
  if(s.dead||!t||t.dead||s.stunT>0){s.spd=0;return}
  var v=BT_SCAV_CRUISE,goal=null,ang;
  if(s.state==='combat'&&s.lastKnown){
    var g=s.lastKnown,d=dist(x,y,g.x,g.y),to=Math.atan2(g.y-y,g.x-x);
    v=BT_SCAV_V;ang=d>340?to:d<220?to+Math.PI:to+Math.PI/2*s.strafe;
  }else{
    if(s.state==='search'&&s.target)goal=s.target;
    else{if(!s.bwp||dist(x,y,s.bwp.x,s.bwp.y)<80)s.bwp=flWaterPoint(x,y,800);goal=s.bwp}
    var ez=s.state==='patrol'&&ezNear(x,y,90);
    if(ez){ang=ezAway(ez,x,y);s.bwp=null}
    else{if(!goal||dist(x,y,goal.x,goal.y)<70){s.spd=0;return}
    ang=Math.atan2(goal.y-y,goal.x-x);}
  }
  if(s.bdetT>0){s.bdetT-=dt;ang=s.bdet}
  v*=1-.45*t.water/100;
  s.ba=angToward(s.ba,ang,dt*2.6);
  var e={x:x+Math.cos(s.ba)*v*dt,y:y+Math.sin(s.ba)*v*dt};btPush(e);
  var moved=dist(x,y,e.x,e.y);
  if(moved<v*dt*.5){s.bstuck=(s.bstuck||0)+dt;if(s.bstuck>.3){s.bstuck=0;s.bdet=s.ba+(Math.random()<.5?1:-1)*rnd(1.3,2.4);s.bdetT=rnd(.6,1.2);s.bwp=null;s.strafe=-s.strafe}}else s.bstuck=0;
  s.x=e.x;s.y=e.y;s.spd=moved/dt;
  if(s.state!=='combat')s.ang=s.ba; /* 순찰·수색 중에는 뱃머리 쪽을 본다 */
  s.bsnd=(s.bsnd||0)-dt;if(s.bsnd<=0){s.bsnd=.8;var far=dist(x,y,P.x,P.y);if(far<900)sfxTick(62,.3,.07*(1-far/900),'sawtooth')}
}
/* 모든 기기에서: 배를 스캐브에 맞추고, 맞으면 새고, 죽으면 빈 배가 된다 */
function flRiders(dt){
  var F=R.flood,i;
  for(i=0;i<F.boats.length;i++){var t=F.boats[i],s=t.rider;if(!s)continue;
    if(t.dead){t.rider=null;if(!s.dead){s.boat=null;s.path=null;spark(s.x,s.y,'#cfeeff',14)}continue}
    if(dist(t.x,t.y,s.x,s.y)>2)t.a=Math.atan2(s.y-t.y,s.x-t.x);
    t.x=s.x;t.y=s.y;
    if(s.hp<t.hp)btDamage(t,t.hp-s.hp);
    t.hp=s.hp;
    if(s.dead){t.rider=null;t.eng=false;
      /* 시체는 배 옆에 띄워 배 타기와 겹치지 않게 */
      for(var k=conts.length-1;k>=0;k--){var c=conts[k];if(c.corpse&&dist(c.x,c.y,s.x,s.y)<4){c.x+=-Math.sin(t.a)*(BT_R+22);c.y+=Math.cos(t.a)*(BT_R+22);break}}
      btPark(t)}
  }
}
/* ---- 상태 ---- */
function btDriving(){return !!(R&&R.flood&&R.flood.drive!=null)}
function btBoat(){return btDriving()?R.flood.boats[R.flood.drive]:null}
function btPowered(){var t=btBoat();return !!(t&&t.eng)}
function flSwimming(){return !!(R&&R.flood&&P&&!btDriving()&&!flOnRoof(P.x,P.y))}
/* v496: 헤엄 중에도 총은 쏜다(퍼짐·반동 증가). 칼·투척은 계속 불가 */
function flBusy(){return flSwimming()}
var BT_SPREAD_MUL=1.8,BT_SPREAD_ADD=.06;
function btSpread(sp){return btPowered()?sp*BT_SPREAD_MUL+BT_SPREAD_ADD:flSwimming()?sp*SWIM_SPREAD_MUL+SWIM_SPREAD_ADD:sp}
function flRec(){return flSwimming()?SWIM_REC:1}
function flSpeed(speed){
  P.swim=flSwimming();
  if(!P.swim)return speed;
  if(!R.flood.swimMsg){R.flood.swimMsg=true;toast('헤엄치는 중 · 총은 쏠 수 있지만 퍼짐·반동이 커집니다 · 칼·투척은 못 씁니다','#4fc3d9')}
  P.sprint=false;throwCharging=false;
  return (P.downed?Math.min(speed,SWIM_SNEAK):P.sneak?SWIM_SNEAK:SWIM_SPD)*(P.ezT>0?EZ_SLOW:1);
}
function flNoise(moving){
  var t=btBoat();
  if(t)return (t.eng?(Math.abs(t.v)>30?480:240):25)*R.bz;
  return (moving?(P.sneak?50:110):30)*R.bz;
}
/* ---- 보트 ---- */
function btSend(t,extra){
  if(!mpOn())return;
  var o={k:'bt',i:t.i,x:Math.round(t.x),y:Math.round(t.y),a:Math.round(t.a*100)/100,w:Math.round(t.water),l:Math.round(t.leak*100)/100,e:t.eng?1:0,on:R.flood.drive===t.i?1:0,d:t.dead?1:0};
  if(extra)for(var k in extra)o[k]=extra[k];
  mpEv(o);
}
function btRecv(o){
  var t=R.flood&&R.flood.boats[o.i|0];if(!t||t.dead||R.flood.drive===t.i||!isFinite(+o.x)||!isFinite(+o.y))return;
  t.x=+o.x;t.y=+o.y;t.a=+o.a||0;t.eng=!!o.e;
  if(o.f){t.water=clamp(+o.w||0,0,100);t.leak=clamp(+o.l||0,0,BT_LEAKMAX)}
  else{t.water=Math.max(t.water,+o.w||0);t.leak=Math.max(t.leak,+o.l||0)}
  if(o.d){btSink(t,true);return}
  if(o.on){t.rem=2;conts=conts.filter(function(c){return c!==t.use})}else{t.rem=0;btPark(t)}
}
function btPark(t){t.use.x=t.x;t.use.y=t.y;if(!t.dead&&conts.indexOf(t.use)<0)conts.push(t.use)}
function btBoard(c){
  var F=R.flood,t=F.boats[c.bt];if(!t||t.dead||t.rem>0||F.drive!=null||P.downed)return;
  conts=conts.filter(function(q){return q!==t.use});if(R.near===t.use)R.near=null;
  F.drive=t.i;F.arm=false;t.eng=!(t.zap>0);t.v=0;P.x=t.x;P.y=t.y;P.swim=false;P.rel=null;P.heal=null;mouse.down=false;mouse.r=false;throwCharging=false;
  toast('보트 탑승 · WASD 운전 · C 시동 끄기/켜기 · E 내리기 · 시동 중에도 쏠 수 있지만 많이 퍼집니다 · 끄면 조용하고 정확합니다','#4fc3d9');sfxTick(95,.5,.2,'sawtooth');
  btSend(t);
}
function btToggle(){
  var t=btBoat();if(!t)return;
  if(!t.eng&&t.zap>0){toast('감전으로 시동이 걸리지 않습니다 · '+Math.ceil(t.zap)+'초','#ffe95a');return}
  t.eng=!t.eng;mouse.r=false;throwCharging=false;
  toast(t.eng?'시동 켬 · 사격 시 탄이 많이 퍼집니다':'시동 끔 · 조용히 표류 · 정확한 사격 (몸이 드러납니다)',t.eng?'#e8a33a':'#79b665');sfxTick(t.eng?110:60,.3,.16,'sawtooth');
  btSend(t);
}
function btExit(force){
  var F=R.flood,t=btBoat();if(!t||(!force&&!F.arm))return;
  F.drive=null;t.v=0;t.eng=false;btPark(t);
  /* 가까운 옥상·다리가 있으면 그 위로, 없으면 보트 옆 물속으로 */
  var best=null,bd=BT_R+70,all=F.roofs.concat(F.br),i;
  for(i=0;i<all.length;i++){var r=all[i],m=Math.min(P.r+2,r.w/2,r.h/2),x=clamp(t.x,r.x+m,r.x+r.w-m),y=clamp(t.y,r.y+m,r.y+r.h-m),d=dist(t.x,t.y,x,y);
    if(d<bd&&pointFree(x,y,P.r-2)){bd=d;best={x:x,y:y}}}
  if(best){P.x=best.x;P.y=best.y}else{var sx=-Math.sin(t.a)*(BT_R+P.r+6),sy=Math.cos(t.a)*(BT_R+P.r+6);P.x=t.x+sx;P.y=t.y+sy}
  resolveEnt(P);P.spd=0;btSend(t);
}
/* 보트는 옥상·다리에 부딪힌다 */
function btPush(t){
  var all=R.flood.roofs.concat(R.flood.br),i,hit=false;
  for(i=0;i<all.length;i++){var r=all[i];
    if(t.x+BT_R<r.x||t.x-BT_R>r.x+r.w||t.y+BT_R<r.y||t.y-BT_R>r.y+r.h)continue;
    var cx=clamp(t.x,r.x,r.x+r.w),cy=clamp(t.y,r.y,r.y+r.h),dx=t.x-cx,dy=t.y-cy,d2=dx*dx+dy*dy;
    if(d2>=BT_R*BT_R)continue;hit=true;
    if(d2>.0001){var d=Math.sqrt(d2),p=(BT_R-d)/d;t.x+=dx*p;t.y+=dy*p}
    else{var l=t.x-r.x,rr=r.x+r.w-t.x,u=t.y-r.y,b=r.y+r.h-t.y,m=Math.min(l,rr,u,b);
      if(m===l)t.x=r.x-BT_R;else if(m===rr)t.x=r.x+r.w+BT_R;else if(m===u)t.y=r.y-BT_R;else t.y=r.y+r.h+BT_R}
  }
  var m=BT_R+FL_LINE;t.x=clamp(t.x,m,W-m);t.y=clamp(t.y,m,H-m); /* v500: 경계선에 닿아도 충돌 피해는 없다 */
  return hit;
}
/* 이동 루프에서 부른다. 시동 ON: 조종, OFF: 관성 + 물살 */
function btDrive(mx,my,dt){
  var F=R.flood,t=btBoat(),want=0;
  if(t.eng){
    var sink=1-.45*t.water/100;
    if(mx||my){
      var d=Math.atan2(my,mx),df=angDiff(d,t.a);
      if(df>2.5&&t.v<40)want=-BT_BACK;
      else{t.a=angToward(t.a,d,dt*(2.2+1.2*clamp(Math.abs(t.v)/BT_V,0,1)));want=(df>1.9?70:BT_V)*sink}
    }
    t.v+=clamp(want-t.v,-(want<0?300:200)*dt,300*dt);
  }else t.v=Math.sign(t.v)*Math.max(0,Math.abs(t.v)-BT_DRAG*dt);
  var px=t.x,py=t.y,cur=t.eng?0:BT_CUR;
  t.x+=(Math.cos(t.a)*t.v+Math.cos(F.cur)*cur)*dt;t.y+=(Math.sin(t.a)*t.v+Math.sin(F.cur)*cur)*dt;
  if(btPush(t)&&dist(px,py,t.x,t.y)<Math.abs(t.v)*dt*.4){
    if(Math.abs(t.v)>300&&R.clock-t.crashT>.6){t.crashT=R.clock;shake=8;sfxTick(75,.3,.2,'square');btDamage(t,100)}
    t.v*=.5;
  }
  P.x=t.x;P.y=t.y;P.spd=t.eng?Math.abs(t.v):0;
  F.noiseT-=dt;
  if(t.eng&&F.noiseT<=0){F.noiseT=.8;var moving=Math.abs(t.v)>30;sfxTick(70+Math.abs(t.v)*.15,.3,moving?.08:.03,'sawtooth');alertScavs(t.x,t.y,moving?BT_EAR:BT_IDLE)}
  F.sendT-=dt;if(F.sendT<=0){F.sendT=.15;btSend(t)}
}
/* 총알·충돌·폭발: 구멍이 생겨 물이 샌다 */
function btDamage(t,dmg){
  if(!t||t.dead||!(dmg>0))return;
  if(R.flood.drive===t.i&&admOn('god'))return;
  var was=t.leak;t.leak=Math.min(BT_LEAKMAX,t.leak+dmg*BT_LEAK);t.water=Math.min(100,t.water+dmg*BT_SPLASH);t.flash=.15;
  addFloater(t.x,t.y-34,'누수','#6fd0ff');
  if(!(was>0)&&R.flood.drive===t.i)toast('보트에 구멍이 났습니다 · 옥상에 대고 내려서 K 로 수리하세요','#e8a33a');
}
function btBlast(x,y,r,dmg){
  var L=R.flood.boats,i;
  for(i=0;i<L.length;i++){var t=L[i];if(t.dead||t.rem>0||R.flood.drive===t.i)continue;var d=dist(x,y,t.x,t.y);
    if(d<r+BT_R){btDamage(t,(dmg||60)*(1-clamp((d-BT_R)/r,0,1)*.6)*2)}}
}
function btSink(t,remote){
  if(t.dead)return;
  var F=R.flood,mine=F.drive===t.i;
  t.dead=true;t.water=100;t.rem=0;
  if(mine){F.drive=null;P.spd=0;toast('보트가 가라앉았습니다 · 헤엄쳐서 옥상으로 올라가세요','#e0533f')}
  conts=conts.filter(function(c){return c!==t.use});if(R.near===t.use)R.near=null;
  spark(t.x,t.y,'#cfeeff',22);sfxTick(60,.7,.2,'sine');
  if(!remote)btSend(t,{d:1,f:1});
}
/* 옥상(또는 다리) 위에서 보트 곁에 서서 K 를 누르면 물을 퍼내고 구멍을 막는다 */
function btFixable(){
  if(!R||!R.flood||btDriving()||P.downed||R.spec||flSwimming())return null;
  var L=R.flood.boats,best=null,bd=BT_FIXD,i;
  for(i=0;i<L.length;i++){var t=L[i];if(t.dead||t.rider||t.rem>0||!(t.water>0||t.leak>0))continue;var d=dist(P.x,P.y,t.x,t.y)-BT_R;if(d<bd){bd=d;best=t}}
  return best;
}
function btRepair(dt){
  var F=R.flood,t=keys.KeyK?btFixable():null;
  if(F.fix&&F.fix!==t){if(!F.fix.dead)btSend(F.fix,{f:1});F.fix=null}
  if(!t)return;
  F.fix=t;t.leak=0;t.water=Math.max(0,t.water-BT_BAIL*dt);
  F.fixT=(F.fixT||0)-dt;
  if(F.fixT<=0){F.fixT=.5;sfxTick(700,.05,.07,'square');spark(t.x+rnd(-24,24),t.y+rnd(-12,12),'#cfeeff',5);btSend(t,{f:1})}
  if(t.water<=0){toast('보트 수리 완료','#9ad77a');btSend(t,{f:1});F.fix=null}
}
function updFlood(dt){
  var F=R.flood,i;
  if(!keys.KeyE)F.arm=true;
  flRiders(dt);
  btRepair(dt);
  updPoles(dt);
  if(F.drive!=null&&(P.downed||R.spec))btExit(true);
  for(i=0;i<F.boats.length;i++){var t=F.boats[i];if(t.dead)continue;
    if(t.flash>0)t.flash-=dt;
    if(t.rem>0){t.rem-=dt;if(t.rem<=0){t.rem=0;btPark(t)}continue}
    if(t.leak>0){var was=t.water;t.water=Math.min(100,t.water+t.leak*dt);
      if(F.drive===t.i&&was<70&&t.water>=70)toast('보트가 곧 가라앉습니다!','#e0533f');
      if(t.water>=100){btSink(t,false);continue}}
    if(F.drive===t.i)continue;
    /* 타는 지점: 선체에서 나와 가장 가까운 쪽 */
    var d=dist(P.x,P.y,t.x,t.y);
    if(d>1&&d<130){var k=Math.min(BT_R,d)/d;t.use.x=t.x+(P.x-t.x)*k;t.use.y=t.y+(P.y-t.y)*k}
    else{t.use.x=t.x;t.use.y=t.y}
  }
}
/* ---- 그리기 ---- */
/* v500: 맵 경계 — 빨강·흰색 부표 줄과 바깥 어둠 */
function drawFloodEdge(now,vx,vy,vw,vh){
  var t=FL_LINE,s=46,x,y,k;
  ctx.fillStyle='#05080a';
  if(vx<0)ctx.fillRect(vx,vy,-vx,vh);if(vy<0)ctx.fillRect(vx,vy,vw,-vy);
  if(vx+vw>W)ctx.fillRect(W,vy,vx+vw-W,vh);if(vy+vh>H)ctx.fillRect(vx,H,vw,vy+vh-H);
  ctx.fillStyle='rgba(224,83,63,.28)';
  ctx.fillRect(0,0,W,t);ctx.fillRect(0,H-t,W,t);ctx.fillRect(0,t,t,H-t*2);ctx.fillRect(W-t,t,t,H-t*2);
  ctx.strokeStyle='#ff5a45';ctx.lineWidth=4;ctx.strokeRect(t,t,W-t*2,H-t*2);
  function buoy(bx,by,i){if(bx<vx-20||bx>vx+vw+20||by<vy-20||by>vy+vh+20)return;
    var r=10+Math.sin(now*2+i)*1.2;ctx.fillStyle=i%2?'#f4f1e6':'#e0533f';ctx.beginPath();ctx.arc(bx,by,r,0,TAU);ctx.fill();ctx.strokeStyle='#22140f';ctx.lineWidth=2;ctx.stroke()}
  for(x=t,k=0;x<=W-t;x+=s,k++){buoy(x,t,k);buoy(x,H-t,k)}
  for(y=t+s,k=1;y<H-t;y+=s,k++){buoy(t,y,k);buoy(W-t,y,k)}
  var b=btBoat(),near=b&&Math.min(b.x,b.y,W-b.x,H-b.y)<170;
  if(near){ctx.font='900 14px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#ff8a75';ctx.fillText('⚠ 맵 경계',b.x,b.y-54)}
}
function flDrawBoat(t,now){
  var mine=R.flood.drive===t.i,moving=(mine||t.rem>0||(t.rider&&t.rider.spd>20))&&t.eng;
  ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.a);
  if(moving){ctx.strokeStyle='rgba(220,245,255,.45)';ctx.lineWidth=3;ctx.beginPath();
    for(var i=1;i<4;i++){var u=(now*3+i/3)%1;ctx.moveTo(-34-u*60,-10-u*22);ctx.lineTo(-44-u*66,-14-u*28);ctx.moveTo(-34-u*60,10+u*22);ctx.lineTo(-44-u*66,14+u*28)}ctx.stroke()}
  ctx.fillStyle=t.flash>0?'#fff':t.rider?'#a8453a':'#d8d2c2';ctx.beginPath();ctx.moveTo(44,0);ctx.quadraticCurveTo(22,-24,-6,-23);ctx.lineTo(-36,-20);ctx.lineTo(-36,20);ctx.lineTo(-6,23);ctx.quadraticCurveTo(22,24,44,0);ctx.fill();
  ctx.fillStyle='#8a5a3a';ctx.beginPath();ctx.moveTo(32,0);ctx.quadraticCurveTo(16,-16,-4,-16);ctx.lineTo(-30,-14);ctx.lineTo(-30,14);ctx.lineTo(-4,16);ctx.quadraticCurveTo(16,16,32,0);ctx.fill();
  if(t.water>0){ctx.fillStyle='rgba(60,160,210,'+(.25+.55*t.water/100)+')';ctx.fillRect(-28,-12,44,24)}
  ctx.fillStyle='#2a2c2e';ctx.fillRect(-48,-9,13,18);
  ctx.restore();
  if(mine||t.water>0){var k=t.water/100;ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(t.x-32,t.y+34,64,7);
    ctx.fillStyle=k<.4?'#6fd0ff':k<.7?'#e8a33a':'#e0533f';ctx.fillRect(t.x-31,t.y+35,62*k,5)}
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';
  if(mine){ctx.fillStyle=t.eng?'#ffd27a':'#b9e0a6';ctx.fillText((t.eng?'시동 ON':'표류 중')+(t.water>0?' · 침수 '+Math.round(t.water)+'%':''),t.x,t.y-38)}
  else if(btFixable()===t){ctx.fillStyle='#ffe9a0';ctx.fillText((TI.on?'🔧':'K')+' 누르고 있으면 수리 · 침수 '+Math.round(t.water)+'%',t.x,t.y+56)}
}
function drawFloodGround(now,vx,vy,vw,vh){
  var F=R.flood,i,r,x,y;
  function vis(o,m){return o.x<vx+vw+m&&o.x+o.w>vx-m&&o.y<vy+vh+m&&o.y+o.h>vy-m}
  ctx.save();
  ctx.fillStyle='#14384a';ctx.fillRect(vx,vy,vw,vh);
  for(i=0;i<F.deco.length;i++){var d=F.deco[i];if(!vis(d,0))continue;
    ctx.fillStyle=d.k?'rgba(10,24,30,.5)':'rgba(120,140,130,.13)';ctx.fillRect(d.x,d.y,d.w,d.h);
    if(!d.k){ctx.strokeStyle='rgba(160,190,185,.14)';ctx.lineWidth=2;ctx.strokeRect(d.x+6,d.y+6,d.w-12,d.h-12)}}
  ctx.strokeStyle='rgba(150,210,235,.2)';ctx.lineWidth=2;ctx.beginPath();
  for(y=Math.floor(vy/80)*80;y<vy+vh+80;y+=80)for(x=Math.floor(vx/120)*120;x<vx+vw+120;x+=120){
    var ox=x+((y/80|0)%3)*38+Math.sin(now*.9+y*.03)*12,oy=y+Math.sin(now*1.4+x*.02)*5;ctx.moveTo(ox,oy);ctx.quadraticCurveTo(ox+20,oy-6,ox+40,oy)}
  ctx.stroke();
  drawFloodEdge(now,vx,vy,vw,vh);
  drawZones(now);
  for(i=0;i<F.br.length;i++){r=F.br[i];if(!vis(r,10))continue;
    ctx.fillStyle='#7a5c3a';ctx.fillRect(r.x,r.y,r.w,r.h);ctx.strokeStyle='#453220';ctx.lineWidth=2;ctx.beginPath();
    if(r.w>r.h)for(x=r.x+18;x<r.x+r.w;x+=18){ctx.moveTo(x,r.y);ctx.lineTo(x,r.y+r.h)}else for(y=r.y+18;y<r.y+r.h;y+=18){ctx.moveTo(r.x,y);ctx.lineTo(r.x+r.w,y)}
    ctx.stroke()}
  for(i=0;i<F.roofs.length;i++){r=F.roofs[i];if(!vis(r,30))continue;
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(r.x+10,r.y+12,r.w,r.h);
    ctx.fillStyle=r.kind==='dock'?'#6e5a40':r.kind==='mall'?'#8a7a66':r.col;ctx.fillRect(r.x,r.y,r.w,r.h);
    ctx.strokeStyle='rgba(230,230,220,.35)';ctx.lineWidth=8;ctx.strokeRect(r.x+4,r.y+4,r.w-8,r.h-8);
    ctx.strokeStyle='rgba(0,0,0,.4)';ctx.lineWidth=2;ctx.strokeRect(r.x+9,r.y+9,r.w-18,r.h-18);
    if(r.kind==='mall'){ctx.fillStyle='rgba(255,255,255,.18)';ctx.font='900 40px "Big Shoulders Display","Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('백화점 옥상',r.x+r.w/2,r.y+r.h/2+14)}}
  drawPoles(now,vx,vy,vw,vh);
  for(i=0;i<F.boats.length;i++){var t=F.boats[i];if(t.dead||t.x<vx-90||t.x>vx+vw+90||t.y<vy-90||t.y>vy+vh+90)continue;
    if((t.rem>0||t.rider)&&!canSee(t.x,t.y))continue;
    flDrawBoat(t,now)}
  ctx.restore();
}
/* 헤엄치는 내 몸: 물에 반쯤 잠긴 모습 */
function drawFloodSwim(now){
  if(R.spec||!flSwimming())return;
  ctx.save();
  ctx.fillStyle='rgba(30,100,135,.55)';ctx.beginPath();ctx.arc(P.x,P.y,P.r+3,0,TAU);ctx.fill();
  ctx.fillStyle='#d8b894';ctx.beginPath();ctx.arc(P.x,P.y,7,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(210,240,255,.6)';ctx.lineWidth=2;var u=(now*(P.spd>1?1.8:.7))%1;
  ctx.beginPath();ctx.arc(P.x,P.y,P.r+2+u*14,0,TAU);ctx.globalAlpha=1-u;ctx.stroke();
  ctx.restore();
}
function flMiniStatic(c,k){
  var F=R.flood;c.fillStyle='#163a4c';c.fillRect(0,0,mmc.width,mmc.height);
  c.fillStyle='#8a6a42';F.br.forEach(function(r){c.fillRect(r.x*k,r.y*k,Math.max(1.5,r.w*k),Math.max(1.5,r.h*k))});
  F.roofs.forEach(function(r){c.fillStyle=r.kind==='mall'?'#a8946e':'#6a6c66';c.fillRect(r.x*k,r.y*k,r.w*k,r.h*k)});
  c.strokeStyle='#ff5a45';c.lineWidth=2;c.strokeRect(1,1,W*k-2,H*k-2);
}
function flMini(k){
  R.flood.poles.forEach(function(z){var p=ezPhase(z);mctx.fillStyle=p===3?'#777':'#ffe95a';mctx.fillRect(z.x*k-2,z.y*k-2,4,4);
    if((p===1||p===2)&&(performance.now()/200|0)%2){mctx.strokeStyle='#ffe95a';mctx.lineWidth=1.5;mctx.strokeRect((z.x-z.hw)*k,(z.y-z.hh)*k,z.hw*2*k,z.hh*2*k)}});
  R.flood.boats.forEach(function(t){if(t.dead||t.rider)return;mctx.fillStyle='#7af0ff';mctx.fillRect(t.x*k-3,t.y*k-2,6,4)});
}
