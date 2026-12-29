'use strict';
/* ===== v462 폐놀이공원: 귀신의 집(어둠) · 거울 미로(가짜 스캐브) · 전원(회전목마·범퍼카·관람차 보관함) =====
   놀이기구 위치는 전원을 켠 시각과 R.clock 으로만 정해져 멀티에서도 같다. 거울 속 가짜는 각자 화면에만 있다 */
var PK_ON=60,PK_CD=30,PK_HOLD=5,PK_FER_HOLD=6,PK_CALL=3,PK_CALL_T=15,PK_HW=26,PK_CELL=150,PK_MW=16,PK_FAKES=11,PK_BUMP=8;
function pkWall(x,y,w,h,kind){solids.push({x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h),kind:kind})}
function pkMover(kind,w,h,col){var r={x:0,y:0,w:w,h:h,kind:kind,mv:true,col:col};solids.push(r);return r}
function pkLoot(x,y,tier){if(pointFree(x,y,18)&&!conts.some(function(c){return dist(c.x,c.y,x,y)<40}))addContainer(x,y,tier)}
function buildPark(){
  var K=R.park={on:false,onAt:0,cd:0,base:0,callT:0,horses:[],cars:[],fakes:[],cells:[],hit:0},i,j;
  var rnk=function(){return R.mode.bld};
  /* 귀신의 집: 900×700, 방 3×2 + 지그재그 벽 */
  var hx=Math.round(W*.25-450),hy=Math.round(H*.24-350),hw=900,hh=700,t=PK_HW;
  K.house={x:hx,y:hy,w:hw,h:hh};
  floors.push({x:hx,y:hy,w:hw,h:hh,col:'#2a2230'});
  pkWall(hx,hy,hw/2-70,t,'hwall');pkWall(hx+hw/2+70,hy,hw/2-70,t,'hwall');
  pkWall(hx,hy+hh-t,hw/2-70,t,'hwall');pkWall(hx+hw/2+70,hy+hh-t,hw/2-70,t,'hwall');
  pkWall(hx,hy+t,t,hh/2-t-70,'hwall');pkWall(hx,hy+hh/2+70,t,hh/2-t-70,'hwall');
  pkWall(hx+hw-t,hy+t,t,hh/2-t-70,'hwall');pkWall(hx+hw-t,hy+hh/2+70,t,hh/2-t-70,'hwall');
  pkWall(hx+300,hy+t,t,230,'hwall');pkWall(hx+600,hy+170,t,330,'hwall');pkWall(hx+300,hy+440,t,hh-440-t,'hwall');
  pkWall(hx+t,hy+340,160,t,'hwall');pkWall(hx+326,hy+340,150,t,'hwall');pkWall(hx+626,hy+340,130,t,'hwall');
  [[110,110],[110,590],[790,110],[790,590]].forEach(function(o){pkLoot(hx+o[0],hy+o[1],3)});
  [[450,100],[450,600],[210,250],[730,450],[470,250]].forEach(function(o){pkLoot(hx+o[0],hy+o[1],wpick(rnk()))});
  /* 거울 미로: 9×7 칸, 깊이 우선으로 뚫고 몇 곳을 더 터서 샛길을 만든다 */
  var cols=9,rows=7,cs=PK_CELL,mx=Math.round(W*.75-cols*cs/2),my=Math.round(H*.27-rows*cs/2),open={},seen={0:1},st=[0];
  K.maze={x:mx,y:my,w:cols*cs,h:rows*cs};
  floors.push({x:mx,y:my,w:cols*cs,h:rows*cs,col:'#27333c'});
  while(st.length){var c=st[st.length-1],cx=c%cols,cy=(c/cols)|0,nb=[];
    if(cx>0&&!seen[c-1])nb.push(c-1);if(cx<cols-1&&!seen[c+1])nb.push(c+1);if(cy>0&&!seen[c-cols])nb.push(c-cols);if(cy<rows-1&&!seen[c+cols])nb.push(c+cols);
    if(!nb.length){st.pop();continue}
    var n=pick(nb);seen[n]=1;open[Math.min(c,n)+'_'+Math.max(c,n)]=1;st.push(n)}
  for(j=0;j<rows;j++)for(i=0;i<cols;i++){var a=j*cols+i;
    if(i<cols-1&&!open[a+'_'+(a+1)]&&Math.random()>.18)pkWall(mx+(i+1)*cs-PK_MW/2,my+j*cs,PK_MW,cs,'mirror');
    if(j<rows-1&&!open[a+'_'+(a+cols)]&&Math.random()>.18)pkWall(mx+i*cs,my+(j+1)*cs-PK_MW/2,cs,PK_MW,'mirror');
    K.cells.push({x:mx+i*cs+cs/2,y:my+j*cs+cs/2})}
  /* 바깥 테두리: 네 변에 입구 하나씩 */
  for(i=0;i<cols;i++){if(i!==1)pkWall(mx+i*cs,my-PK_MW/2,cs,PK_MW,'mirror');if(i!==4)pkWall(mx+i*cs,my+rows*cs-PK_MW/2,cs,PK_MW,'mirror')}
  for(j=0;j<rows;j++){if(j!==3)pkWall(mx-PK_MW/2,my+j*cs,PK_MW,cs,'mirror');if(j!==1)pkWall(mx+cols*cs-PK_MW/2,my+j*cs,PK_MW,cs,'mirror')}
  [30,31,32].forEach(function(k){pkLoot(K.cells[k].x,K.cells[k].y,3)});
  [0,8,54,62,11,16,38,42,49,4].forEach(function(k){pkLoot(K.cells[k].x,K.cells[k].y,wpick(rnk()))});
  for(i=0;i<PK_FAKES;i++)K.fakes.push(pkFake({}));
  /* 회전목마: 가운데 기둥 + 말 10마리 (두 겹) */
  K.car={x:Math.round(W/2),y:Math.round(H/2),r:250};
  floors.push({x:K.car.x-270,y:K.car.y-270,w:540,h:540,col:'#4a3440'});
  pkWall(K.car.x-45,K.car.y-45,90,90,'pkpole');
  for(i=0;i<10;i++){var hr=pkMover('horse',46,46,['#e8c14a','#e0707a','#6fc3ff','#9ad77a','#c9a6e8'][i%5]);hr.a=i/10*TAU;hr.rad=i%2?210:140;K.horses.push(hr)}
  /* 범퍼카장 */
  var bx=Math.round(W*.75-450),by=Math.round(H*.76-330),bw=900,bh=660;
  K.arena={x:bx,y:by,w:bw,h:bh};
  floors.push({x:bx,y:by,w:bw,h:bh,col:'#353b46'});
  [[0,0,330,24],[570,0,330,24],[0,636,330,24],[570,636,330,24],[0,24,24,220],[0,416,24,220],[876,24,24,220],[876,416,24,220]].forEach(function(q){pkWall(bx+q[0],by+q[1],q[2],q[3],'barrier')});
  for(i=0;i<5;i++){var bc=pkMover('bcar',62,62,['#e0533f','#4aa3e0','#e8a33a','#79b665','#c774e8'][i]);bc.i=i;K.cars.push(bc)}
  [[80,80],[820,80],[80,580],[820,580],[450,70]].forEach(function(o){pkLoot(bx+o[0],by+o[1],wpick(rnk()))});
  /* 관람차 + 보관함: 전원이 켜져 있을 때만 곤돌라가 내려온다 */
  var fx=Math.round(W*.25),fy=Math.round(H*.74);
  K.fer={x:fx,y:fy,r:230};
  [[-200,150],[170,150]].forEach(function(o){pkWall(fx+o[0],fy+o[1],30,90,'barrier')});
  var md=R.mode.id,rar=md==='n'?5:6,items=[];
  for(i=0;i<2;i++)items.push({k:'val',name:pick(VALS[rar]),r:rar,v:Math.round(VAL_PRICE[rar]*.55*rnd(.85,1.2)),n:1});
  K.box={x:fx,y:fy+190,w:32,h:22,tier:3,name:'관람차 보관함',items:items,opened:false,ph:0,buried:true};conts.push(K.box);
  K.gon={gen:true,pkf:true,name:'곤돌라',x:fx,y:fy+190,w:60,h:40,on:false,items:[],tier:0};conts.push(K.gon);
  /* 전원 스위치 */
  var sx=Math.round(W/2),sy=Math.round(H/2+560);
  K.sw={gen:true,pkp:true,name:'전원 배전반',x:sx,y:sy,w:34,h:30,on:false,items:[],tier:0};conts.push(K.sw);
  pkWall(sx-90,sy-60,180,20,'barrier');
  /* 무작위 엄폐물·상자·시작 지점이 구조물과 겹치지 않게 */
  [K.house,K.maze,K.arena].forEach(function(z){
    for(var x=z.x+150;x<z.x+z.w;x+=300)for(var y=z.y+150;y<z.y+z.h;y+=300)reserved.push({x:Math.min(x,z.x+z.w-100),y:Math.min(y,z.y+z.h-100),r:200})});
  reserved.push({x:K.car.x,y:K.car.y,r:300},{x:fx,y:fy,r:250},{x:sx,y:sy,r:90});
  pkPlace();
}
/* 놀이기구 위치: 지금까지 켜져 있던 시간(phase)으로 정한다 */
function pkPhase(){var K=R.park;return K.base+(K.on?Math.min(PK_ON,Math.max(0,R.clock-K.onAt)):0)}
function pkPlace(){
  var K=R.park,p=pkPhase(),i;
  for(i=0;i<K.horses.length;i++){var h=K.horses[i],a=h.a+p*(h.rad>170?.5:-.65);
    h.x=K.car.x+Math.cos(a)*h.rad-h.w/2;h.y=K.car.y+Math.sin(a)*h.rad-h.h/2}
  var z=K.arena;
  for(i=0;i<K.cars.length;i++){var c=K.cars[i];
    c.x=z.x+z.w/2+Math.sin(p*(.55+i*.11)+i*1.7)*(z.w/2-90)-c.w/2;
    c.y=z.y+z.h/2+Math.sin(p*(.83-i*.07)+i*2.9)*(z.h/2-90)-c.h/2}
}
/* 가짜는 진짜 스캐브와 같은 겉모습·움직임(순찰·수색·발견)이고 총만 쏘지 않는다. scavs 배열에는 넣지 않는다 */
function pkFake(f){
  var K=R.park,c=K.cells[(Math.random()*K.cells.length)|0],m=R.mode,tier=m.id==='n'?3:m.id==='c'?4:5;
  var gear=function(chance){return Math.random()<chance?clamp(tier+ri(-1,1),1,6):0};
  f.x=c.x+rnd(-30,30);f.y=c.y+rnd(-30,30);f.r=14;f.dead=0;f.ang=rnd(0,TAU);f.spd=0;f.state='patrol';f.react=0;f.lost=0;f.searchT=0;f.waiting=rnd(0,1.5);f.stepT=rnd(0,.4);f.strafe=Math.random()<.5?1:-1;f.strafeT=0;f.target=null;f.last=null;
  f.reactT=(rnd(.55,.9)-tier*.05)*m.react;f.vis=420+tier*40;f.fov=1.85;f.wid=wpick(SCAV_W[tier]);f.helm=gear(m.helmet);f.arm=gear(m.armor);
  return f;
}
/* 미로 안에서만 움직인다 */
function pkFakeGo(f,tx,ty,speed,dt){
  var z=R.park.maze,dx=tx-f.x,dy=ty-f.y,d=Math.hypot(dx,dy);if(d<4){f.spd=0;return}
  var px=f.x,py=f.y,a=Math.atan2(dy,dx);
  moveEnt(f,Math.cos(a)*speed*dt,Math.sin(a)*speed*dt);
  f.x=clamp(f.x,z.x+f.r,z.x+z.w-f.r);f.y=clamp(f.y,z.y+f.r,z.y+z.h-f.r);
  f.spd=dt>0?dist(f.x,f.y,px,py)/dt:0;
}
function pkNextCell(f){
  var K=R.park,list=K.cells.filter(function(c){var d=dist(c.x,c.y,f.x,f.y);return d>60&&d<PK_CELL*2.2&&los(f.x,f.y,c.x,c.y)});
  if(!list.length)list=K.cells.filter(function(c){return dist(c.x,c.y,f.x,f.y)<PK_CELL});
  f.target=list.length?pick(list):{x:f.x,y:f.y};f.wpT=0;
}
function pkFakeUpd(f,dt){
  var d=dist(f.x,f.y,P.x,P.y),toP=Math.atan2(P.y-f.y,P.x-f.x),alive=state==='raid'&&!R.spec&&!P.downed;
  var clear=alive&&los(f.x,f.y,P.x,P.y)&&!((thrZ.length||R.corn)&&smokeBlock(f.x,f.y,P.x,P.y));
  var seen=clear&&d<f.vis*(P.sneak?.65:P.sprint?1.15:1)&&angDiff(toP,f.ang)<f.fov/2;
  var heard=alive&&angDiff(toP,f.ang)<=Math.PI/2&&d<P.noise*.55;
  if(seen){f.react+=dt;f.last={x:P.x,y:P.y};if(f.react>=f.reactT&&f.state!=='combat'){f.state='combat';f.lost=0}}
  else if(heard){f.react+=dt*.8;f.last={x:P.x+rnd(-60,60),y:P.y+rnd(-60,60)};if(f.state==='patrol'&&f.react>=f.reactT*.7){f.state='search';f.searchT=0}}
  else f.react=Math.max(0,f.react-dt*.5);
  if(f.state==='combat'){
    if(!seen){f.lost+=dt;if(f.lost>1.4){f.state='search';f.searchT=0}}else f.lost=0;
    var tg=seen?P:(f.last||P),ta=Math.atan2(tg.y-f.y,tg.x-f.x);f.ang=angToward(f.ang,ta,dt*4);
    if(!seen)pkFakeGo(f,tg.x,tg.y,125,dt);
    else{f.strafeT-=dt;if(f.strafeT<=0){f.strafeT=rnd(.8,2);f.strafe=Math.random()<.5?1:-1}
      var mv=d>260?1:d<150?-1:0,a=mv?(mv>0?ta:ta+Math.PI):ta+Math.PI/2*f.strafe,sp=mv?125:69;
      pkFakeGo(f,f.x+Math.cos(a)*100,f.y+Math.sin(a)*100,sp,dt)}
  }else if(f.state==='search'){
    var t=f.last||f;
    if(dist(t.x,t.y,f.x,f.y)>46&&f.searchT<5){f.ang=angToward(f.ang,Math.atan2(t.y-f.y,t.x-f.x),dt*4);pkFakeGo(f,t.x,t.y,105,dt);if(f.spd<30)f.searchT+=dt}
    else{f.searchT+=dt;f.ang+=dt*1.6;f.spd=0}
    if(f.searchT>5){f.state='patrol';f.react=0;f.target=null}
  }else{
    if(f.waiting>0){f.waiting-=dt;f.ang+=Math.sin(performance.now()/700+f.x)*dt*.8;f.spd=0}
    else{
      if(!f.target)pkNextCell(f);
      f.wpT+=dt;
      if(dist(f.x,f.y,f.target.x,f.target.y)<30||f.wpT>5){f.target=null;f.waiting=Math.random()<.4?rnd(.8,2.4):0;f.spd=0}
      else{f.ang=angToward(f.ang,Math.atan2(f.target.y-f.y,f.target.x-f.x),dt*4);pkFakeGo(f,f.target.x,f.target.y,65,dt)}
    }
  }
  f.stepT-=dt;if(f.spd>40&&f.stepT<=0){f.stepT=.4;sndFx(f.x,f.y,f.spd>110?420:f.spd>60?260:150,f.ang,'s')}
}
function pkPower(remote,at){
  var K=R.park;if(!K||K.on||(!remote&&K.cd>0))return;
  K.on=true;K.onAt=at!=null?at:R.clock;K.cd=0;K.callT=0;K.sw.on=true;
  if(!remote&&mpOn())mpEv({k:'pkpw',t:Math.round(K.onAt*100)/100});
  toast('놀이공원 전원 가동 '+PK_ON+'초 · 놀이기구가 움직이고 음악이 울립니다','#e8c14a');
  sfxTick(330,.3,.12,'square');sfxTick(495,.5,.1,'triangle');
}
function pkOpen(remote){
  var K=R.park;if(!K||!K.box.buried)return;
  K.box.buried=false;conts=conts.filter(function(x){return x!==K.gon});if(R.near===K.gon)R.near=null;
  if(!remote&&mpOn())mpEv({k:'pkfer'});
  if(!remote){toast('관람차 보관함이 열렸습니다','#4fd1c5');sfxTick(880,.2,.1,'triangle')}
}
function pkUse(g){
  var K=R.park;
  if(g.pkf){if(!K.on){toast('전원이 꺼져 있습니다 · 배전반을 먼저 켜세요','#e0533f');return}pkOpen(false);return}
  if(K.on){toast('이미 가동 중입니다','#e8a33a');return}
  if(K.cd>0){toast('배전반 식는 중 · '+Math.ceil(K.cd)+'초','#e8a33a');return}
  pkPower(false);
}
function pkPrompt(c){
  var K=R.park;
  if(c.pkf)return K.on?PK_FER_HOLD+'초 유지 · 관람차 보관함 열기':'곤돌라가 멈춰 있습니다 · 전원을 켜야 합니다';
  return K.on?'가동 중 · '+Math.ceil(PK_ON-(R.clock-K.onAt))+'초':K.cd>0?'배전반 식는 중 · '+Math.ceil(K.cd)+'초':PK_HOLD+'초 유지 · 전원 켜기 (음악에 스캐브가 몰립니다)';
}
/* 음악 소리: 가까운 스캐브 몇 명만 회전목마 쪽으로 */
function pkCall(){
  var K=R.park,list=scavs.filter(function(s){return !s.dead&&!s.dummy&&s.state!=='combat'&&!(R.mpAll&&window.MPG&&MPG.zFollow(s))});
  list.sort(function(a,b){return dist(a.x,a.y,K.car.x,K.car.y)-dist(b.x,b.y,K.car.x,K.car.y)});
  for(var i=0;i<list.length&&i<PK_CALL;i++){var s=list[i],a=rnd(0,TAU),x=K.car.x+Math.cos(a)*330,y=K.car.y+Math.sin(a)*330;
    if(!pointFree(x,y,14))continue;s.state='search';s.target={x:x,y:y};s.lastKnown={x:x,y:y};s.searchT=0;s.alertT=0;s.react=0}
}
function updPark(dt){
  var K=R.park,i,k;
  if(K.cd>0)K.cd=Math.max(0,K.cd-dt);
  if(K.on){
    var left=PK_ON-(R.clock-K.onAt);
    K.callT-=dt;if(K.callT<=0){K.callT=PK_CALL_T;pkCall()}
    if(left<=0){K.base+=PK_ON;K.on=false;K.cd=Math.max(0,PK_CD+left);K.sw.on=false;pkPlace();toast('놀이공원 전원이 꺼졌습니다','#8e978a')}
    else{
      pkPlace();
      var alive=state==='raid'&&!R.spec&&!P.downed;
      if(K.hit>0)K.hit-=dt;
      for(i=0;i<K.cars.length;i++){var c=K.cars[i],cx=c.x+c.w/2,cy=c.y+c.h/2;
        if(alive&&K.hit<=0&&dist(P.x,P.y,cx,cy)<P.r+c.w/2+4){K.hit=1;var an=Math.atan2(P.y-cy,P.x-cx);moveEnt(P,Math.cos(an)*30,Math.sin(an)*30);
          if(!admOn('god')&&P.hp>1){P.hp=Math.max(1,P.hp-PK_BUMP);P.hurt=.5;addFloater(P.x,P.y-20,'범퍼카 -'+PK_BUMP,'#ff8a3a')}shake=8;sfxTick(90,.2,.15,'square')}}
      if(alive)resolveEnt(P);
      for(k=0;k<scavs.length;k++){var s=scavs[k];if(!(s.dead||s.cage||s.dummy||(R.mpAll&&window.MPG&&MPG.zFollow(s))))resolveEnt(s)}
    }
  }
  /* 거울 속 가짜: 쏘면 거울 조각이 튀고 잠시 뒤 다른 칸에 나타난다 */
  for(i=0;i<K.fakes.length;i++){var f=K.fakes[i];
    if(f.dead>0){f.dead-=dt;if(f.dead<=0)pkFake(f);continue}
    pkFakeUpd(f,dt);
    for(k=bullets.length-1;k>=0;k--){var b=bullets[k];if(b.src!=='p')continue;
      if(tSegDist(f.x,f.y,[b.x-b.vx*dt,b.y-b.vy*dt],[b.x,b.y])<14){bullets.splice(k,1);f.dead=12;spark(f.x,f.y,'#dff6ff',18);sfxTick(1800,.18,.1,'sawtooth');addFloater(f.x,f.y-20,'거울이었다','#9fd8ff');break}}
  }
}
/* 가짜 스캐브와 귀신의 집 구석 스캐브 */
function spawnParkCast(m){
  var K=R.park,tier=m.id==='n'?3:m.id==='c'?4:5;
  [[K.house,4],[K.maze,6],[K.fer,2],[K.arena,2]].forEach(function(q){
    var z=q[0],zx=z.r?z.x-z.r:z.x,zy=z.r?z.y-z.r:z.y,zw=z.r?z.r*2:z.w,zh=z.r?z.r*2:z.h;
    for(var i=0;i<q[1];i++)for(var tr=0;tr<60;tr++){var x=rnd(zx+40,zx+zw-40),y=rnd(zy+40,zy+zh-40);
      if(!pointFree(x,y,18)||(R.mpAll?spawns.some(function(p){return dist(x,y,p.x,p.y)<500}):dist(x,y,P.x,P.y)<500))continue;
      scavs.push(spawnScav(x,y,tier));break}
  });
}
function drawParkGround(now,vx,vy,vw,vh){
  var K=R.park,c=K.car,f=K.fer,i,p=pkPhase();
  ctx.save();
  ctx.strokeStyle='rgba(232,193,74,.35)';ctx.lineWidth=6;ctx.beginPath();ctx.arc(c.x,c.y,c.r,0,TAU);ctx.stroke();
  ctx.lineWidth=2;ctx.beginPath();for(i=0;i<10;i++){var a=i/10*TAU+p*.5;ctx.moveTo(c.x,c.y);ctx.lineTo(c.x+Math.cos(a)*c.r,c.y+Math.sin(a)*c.r)}ctx.stroke();
  /* 관람차 (바닥에 비친 바퀴) */
  ctx.strokeStyle='rgba(159,216,255,.3)';ctx.lineWidth=8;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,TAU);ctx.stroke();
  ctx.lineWidth=3;ctx.beginPath();for(i=0;i<8;i++){var a2=i/8*TAU+p*.2;ctx.moveTo(f.x,f.y);ctx.lineTo(f.x+Math.cos(a2)*f.r,f.y+Math.sin(a2)*f.r)}ctx.stroke();
  for(i=0;i<8;i++){var a3=i/8*TAU+p*.2;ctx.fillStyle=K.on?['#e0707a','#e8c14a','#6fc3ff','#9ad77a'][i%4]:'#4a4e56';ctx.beginPath();ctx.arc(f.x+Math.cos(a3)*f.r,f.y+Math.sin(a3)*f.r,18,0,TAU);ctx.fill()}
  ctx.font='900 16px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='rgba(240,220,170,.5)';
  [['귀신의 집',K.house.x+K.house.w/2,K.house.y-14],['거울 미로',K.maze.x+K.maze.w/2,K.maze.y-18],['범퍼카장',K.arena.x+K.arena.w/2,K.arena.y-14],['회전목마',c.x,c.y-c.r-14],['관람차',f.x,f.y-f.r-20]].forEach(function(q){ctx.fillText(q[0],q[1],q[2])});
  if(K.on){for(i=0;i<36;i++){var a4=i/36*TAU;ctx.fillStyle=(i+Math.floor(now*6))%2?'#ffe08a':'#ff8aa0';ctx.beginPath();ctx.arc(c.x+Math.cos(a4)*(c.r+14),c.y+Math.sin(a4)*(c.r+14),5,0,TAU);ctx.fill()}}
  ctx.restore();
}
function drawParkSolid(r,now){
  if(r.kind==='hwall'){ctx.fillStyle='#4a3858';ctx.fillRect(r.x,r.y,r.w,r.h);ctx.strokeStyle='#1d1526';ctx.lineWidth=2;ctx.strokeRect(r.x+1,r.y+1,r.w-2,r.h-2);return}
  if(r.kind==='mirror'){ctx.fillStyle='#8fb8cc';ctx.fillRect(r.x,r.y,r.w,r.h);ctx.fillStyle='rgba(255,255,255,'+(.25+.2*Math.sin(now*1.5+(r.x+r.y)*.02))+')';ctx.fillRect(r.x+2,r.y+2,r.w>r.h?r.w*.4:r.w-4,r.w>r.h?r.h-4:r.h*.4);return}
  var cx=r.x+r.w/2,cy=r.y+r.h/2;
  if(r.kind==='pkpole'){ctx.fillStyle='#8a3a4a';ctx.fillRect(r.x,r.y,r.w,r.h);ctx.fillStyle='#e8c14a';ctx.beginPath();ctx.arc(cx,cy,26,0,TAU);ctx.fill();return}
  if(r.kind==='horse'){ctx.fillStyle=r.col;ctx.beginPath();ctx.arc(cx,cy,r.w/2+2,0,TAU);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(cx-4,cy-16,8,32);return}
  ctx.fillStyle=r.col;ctx.fillRect(r.x,r.y,r.w,r.h);ctx.strokeStyle='#14161a';ctx.lineWidth=7;ctx.strokeRect(r.x+3,r.y+3,r.w-6,r.h-6);ctx.fillStyle='#22262e';ctx.fillRect(cx-10,cy-10,20,20);
}
function pkDrawBox(c,now){
  var K=R.park;
  if(c.pkf){ctx.fillStyle=K.on?'#3a5a6a':'#3a3d42';ctx.fillRect(c.x-30,c.y-20,60,40);ctx.strokeStyle=K.on?'#6fc3ff':'#70747a';ctx.lineWidth=2;ctx.strokeRect(c.x-30,c.y-20,60,40)}
  else{ctx.fillStyle='#3a3f3a';ctx.fillRect(c.x-17,c.y-15,34,30);ctx.fillStyle=K.on?'#79e08a':K.cd>0?'#777':'#e0533f';ctx.fillRect(c.x-7,c.y-7,14,14)}
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=K.on?'#b9e0a6':'#e8c14a';ctx.fillText(c.name,c.x,c.y-24);
}
function drawParkFakes(now,vx,vy,vw,vh){
  var K=R.park;
  for(var i=0;i<K.fakes.length;i++){var f=K.fakes[i];if(f.dead>0||f.x<vx-40||f.x>vx+vw+40||f.y<vy-40||f.y>vy+vh+40||!canSee(f.x,f.y))continue;
    var body=f.arm?mixCol('#a5503f',RC[f.arm]):'#8a4a3c';
    drawHuman(f.x,f.y,f.ang,body,f.helm?RC[f.helm]:'#c79a7a',WEAP[f.wid].len,0,false,'scav'+(f.arm?'+':''),-1);
    if(f.state==='combat'){ctx.fillStyle='#e0533f';ctx.font='900 16px sans-serif';ctx.textAlign='center';ctx.fillText('!',f.x,f.y-30)}
    else if(f.state==='search'){ctx.fillStyle='#e8a33a';ctx.font='900 16px sans-serif';ctx.textAlign='center';ctx.fillText('?',f.x,f.y-30)}
  }
}
/* 귀신의 집 안에서는 코앞만 보인다 */
function drawParkDark(z,vx,vy,now){
  var h=R.park.house;if(R.spec||P.x<h.x||P.x>h.x+h.w||P.y<h.y||P.y>h.y+h.h)return;
  var sx=(P.x-vx)*z,sy=(P.y-vy)*z,fl=1+.04*Math.sin(now*11)+.03*Math.sin(now*23);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  var g=ctx.createRadialGradient(sx,sy,60*z,sx,sy,230*z*fl);g.addColorStop(0,'rgba(8,4,14,0)');g.addColorStop(1,'rgba(8,4,14,.95)');
  ctx.fillStyle=g;ctx.fillRect(0,0,cv.width,cv.height);ctx.restore();
}
function pkMini(k){
  var K=R.park;
  mctx.fillStyle=K.on?'#79e08a':'#e8c14a';mctx.fillRect(K.sw.x*k-3,K.sw.y*k-3,6,6);
  if(K.box.buried){mctx.fillStyle=K.on?'#6fc3ff':'#70747a';mctx.fillRect(K.gon.x*k-3,K.gon.y*k-3,6,6)}
  if(K.on){mctx.fillStyle='#ff8aa0';mctx.beginPath();mctx.arc(K.car.x*k,K.car.y*k,3,0,TAU);mctx.fill()}
}
