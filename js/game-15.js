'use strict';
/* ===== v435 야간 박물관: 전시실 10개 + 중앙 홀 · 레이저 경보선 · 순찰 경비 · 진열장(총으로 깨면 경보 / 락픽이면 조용히) ===== */
var MUS_CALL=4,MUS_VAL=.36,MUS_PICK_T=6,MUS_PANEL_T=5,MUS_OFF_T=60,MUS_CASE_HP=3,MUS_CASE=46,MUS_LASER_P=5,MUS_LASER_ON=3.2;
var MUS_NAMES={4:['청동 거울','백자 항아리','고대 금화 꾸러미'],5:['금동 불상','왕실 옥새','거장의 소묘'],6:['황금 왕관','비취 가면','명화 원본'],7:['왕가의 푸른 다이아']};
function buildMus(){
  var MP=R.map,t=22,ot=28,yN=900,yS=H-922,bx=100,by=100,bx2=W-100,by2=H-100,i;
  indoorWps=[];indoorDoors=[];
  R.mus={cases:[],lasers:[],off:0,rooms:[],hall:{x:bx+ot,y:yN+t,w:bx2-bx-2*ot,h:yS-yN-t},panel:null};
  var M=R.mus;
  floors.push({x:bx,y:by,w:bx2-bx,h:by2-by,col:'#3a3340'});
  ibWallH(bx,bx2,by,ot,[[W/2,200]]);ibWallH(bx,bx2,by2-ot,ot,[[W/2,200]]);
  ibWallV(bx,by+ot,by2-ot,ot,[]);ibWallV(bx2-ot,by+ot,by2-ot,ot,[]);
  var door=[[400,140],[1050,140],[W/2,300],[W-1250,140],[W-600,140]];
  ibWallH(bx+ot,bx2-ot,yN,t,door);ibWallH(bx+ot,bx2-ot,yS,t,door);
  var X=[bx+ot,700,1400,W-1400,W-700,bx2-ot],rooms=[];
  for(i=1;i<5;i++){ibWallV(X[i],by+ot,yN,t,[[500,130]]);ibWallV(X[i],yS+t,by2-ot,t,[[(yS+t+by2-ot)/2,130]])}
  for(i=0;i<5;i++){rooms.push({x:X[i],y:by+ot,w:X[i+1]-X[i],h:yN-by-ot});rooms.push({x:X[i],y:yS+t,w:X[i+1]-X[i],h:by2-ot-yS-t})}
  indoorRooms=rooms;M.rooms=rooms;
  var names=['고대관','조각관','도자관','공예관','보물관','중앙 로비','서화관','무기관','수장고','관제실'];
  rooms.forEach(function(r,k){r.n=names[k]});
  /* 진열장: 보물관 2 · 중앙 홀 3 · 전시실 3 */
  var tr=rooms[4],hy=(yN+yS)/2,md=R.mode.id;
  [[-230,-30],[230,-30]].forEach(function(o){musCase(tr.x+tr.w/2+o[0],tr.y+tr.h/2+o[1],md==='n'?5:6)});
  [[-640,-200],[0,200],[640,-200]].forEach(function(o){musCase(W/2+o[0],hy+o[1],md==='n'?4:5)});
  [1,3,6].forEach(function(k){var r=rooms[k];musCase(r.x+r.w/2,r.y+r.h/2,md==='t'?5:4)});
  /* 홀 기둥 */
  for(var px=420;px<W-420;px+=420){[yN+260,yS-260].forEach(function(py){
    var c={x:px-30,y:py-30,w:60,h:60};if(!nearReserved(c,30)&&!solids.some(function(s){return rectsOverlap(c,s,40)}))solids.push(c)})}
  ibScatter(16,160,yN+t+40,W-160,yS-40,MP.ck);
  rooms.forEach(function(rm){ibScatter(1,rm.x+10,rm.y+10,rm.x+rm.w-10,rm.y+rm.h-10,MP.ck)});
  /* 레이저: 홀을 세로로 가르는 선 + 보물관 입구 + 진열장 앞 */
  [560,1180,W-1180,W-560].forEach(function(x,k){musLaser(x,yN+t,x,yS,k*1.3)});
  musLaser(W/2-150,yN-10,W/2+150,yN-10,.6);
  musLaser(tr.x+t,tr.y+tr.h/2+10,tr.x+tr.w,tr.y+tr.h/2+10,2.4);
  /* 보안 패널 (관제실) */
  var cr=rooms[9];M.panel={gen:true,mpanel:true,name:'보안 패널',x:cr.x+70,y:cr.y+cr.h-70,w:30,h:30,on:false,cd:0,items:[],tier:0};
  conts.push(M.panel);reserved.push({x:M.panel.x,y:M.panel.y,r:50});
  /* 일반 전리품 */
  rooms.forEach(function(rm){
    var n=ri(1,3);
    for(var q=0;q<n;q++)for(var a=0;a<20;a++){
      var x=rnd(rm.x+34,rm.x+rm.w-34),y=rnd(rm.y+34,rm.y+rm.h-34);
      if(indoorDoors.some(function(d){return dist(d.x,d.y,x,y)<90}))continue;
      if(!pointFree(x,y,22)||nearReserved({x:x-10,y:y-10,w:20,h:20},0))continue;
      addContainer(x,y,wpick(R.mode.bld));break;
    }
  });
  var hn=0,htr=0;
  while(hn<MP.out&&htr++<800){
    var ox=rnd(170,W-170),oy=rnd(yN+t+40,yS-40);
    if(!pointFree(ox,oy,26)||nearReserved({x:ox-10,y:oy-10,w:20,h:20},0))continue;
    if(conts.some(function(c){return dist(c.x,c.y,ox,oy)<40}))continue;
    addContainer(ox,oy,wpick(R.mode.out));hn++;
  }
}
function musCase(x,y,rar){
  var M=R.mus,i=M.cases.length,s=MUS_CASE;
  x=Math.round(x);y=Math.round(y);
  var rc={x:x-s/2,y:y-s/2,w:s,h:s,kind:'case',ci:i};solids.push(rc);reserved.push({x:x,y:y,r:70});
  if(Math.random()<(rar>=6?.08:.01))rar=7;
  var it={k:'val',name:pick(MUS_NAMES[rar]),r:rar,v:Math.round(VAL_PRICE[rar]*MUS_VAL*rnd(.85,1.2)),n:1};
  /* 전시품 상자는 처음부터 만들어 두고 숨긴다 (멀티에서 상자 동기화를 그대로 쓰기 위해) */
  var box={x:x,y:y,w:32,h:22,tier:3,name:'열린 진열장',items:[it],opened:false,ph:0,buried:true};conts.push(box);
  var g={gen:true,mc:i,name:'진열장',x:x,y:y,w:s,h:s,on:false,items:[],tier:0};conts.push(g);
  M.cases.push({i:i,x:x,y:y,rect:rc,box:box,g:g,rar:rar,hp:MUS_CASE_HP,open:false,broke:false});
}
function musLaser(x1,y1,x2,y2,ph){R.mus.lasers.push({x1:x1,y1:y1,x2:x2,y2:y2,ph:ph})}
function musLaserT(l){return (R.clock+l.ph)%MUS_LASER_P}
function musOpen(i,broke,remote){
  var M=R.mus,c=M&&M.cases[i];if(!c||c.open)return;
  c.open=true;c.broke=!!broke;c.box.buried=false;
  if(broke)c.box.name='깨진 진열장';
  solids=solids.filter(function(s){return s!==c.rect});wallDirty=true;
  conts=conts.filter(function(x){return x!==c.g});if(R.near===c.g)R.near=null;
  if(!remote&&mpOn())mpEv({k:'mcase',i:i,b:broke?1:0});
  buildMiniStatic();
}
/* 총알이 유리에 맞음 */
function musHit(rc){
  var c=R.mus&&R.mus.cases[rc.ci];if(!c||c.open)return;
  c.hp--;spark(c.x,c.y,'#cfefff',8);sfxTick(1400,.05,.08,'square');
  if(c.hp>0)return;
  spark(c.x,c.y,'#ffffff',22);sfxTick(2200,.2,.12,'sawtooth');
  musOpen(c.i,true);
  triggerAlarm(c.x,c.y,'진열장 유리가 깨졌습니다');
}
/* 락픽으로 조용히 열기 */
function musPick(g){
  var k=-1;for(var i=0;i<P.inv.length;i++)if(P.inv[i].k==='pick'){k=i;break}
  if(k<0){toast('락픽이 필요합니다 · 총으로 깨면 경보가 울립니다','#e0533f');return}
  toolUse(k);musOpen(g.mc,false);
  toast('진열장을 조용히 열었습니다','#4fd1c5');sfxTick(660,.1,.06,'triangle');
}
function musPanel(g,remote){
  if(g.cd>0)return;
  R.mus.off=MUS_OFF_T;g.on=true;g.cd=MUS_OFF_T+30;
  if(!remote&&mpOn())mpEv({k:'mpanel'});
  toast('레이저 경보선 '+MUS_OFF_T+'초 정지','#4fd1c5');sfxTick(520,.2,.08,'triangle');
}
function musPrompt(c){
  if(c.mpanel)return c.on?(R.mus.off>0?'레이저 정지 중 · '+Math.ceil(R.mus.off)+'초':'패널 재사용 대기 · '+Math.ceil(c.cd)+'초'):'E '+MUS_PANEL_T+'초 유지 · 레이저 '+MUS_OFF_T+'초 정지';
  return hasPick()?'E '+MUS_PICK_T+'초 유지 · 락픽으로 조용히 열기 (1개 소모)':'잠긴 진열장 · 락픽이 없으면 총으로 깨야 합니다 (경보)';
}
function updMus(dt){
  var M=R.mus,p=M.panel;
  if(M.off>0)M.off=Math.max(0,M.off-dt);
  if(p.cd>0){p.cd-=dt;if(p.cd<=0){p.cd=0;p.on=false}}
  if(M.off>0||state!=='raid'||R.spec||P.downed||R.alarm.t>0||R.alarm.cd>0)return;
  for(var i=0;i<M.lasers.length;i++){var l=M.lasers[i];
    if(musLaserT(l)<MUS_LASER_ON&&tSegDist(P.x,P.y,[l.x1,l.y1],[l.x2,l.y2])<P.r*.8){triggerAlarm(P.x,P.y,'레이저 경보선에 걸렸습니다');return}}
}
/* v438: 소리·경보에 한 번에 몰려오지 않게 — 동시에 최대 MUS_CALL 명만, 서로 떨어진 자리로 */
function musCall(x,y,rad){
  var busy=0,cand=[],i,s;
  for(i=0;i<scavs.length;i++){s=scavs[i];if(s.dead||s.dummy)continue;
    if(s.state==='combat'||(s.musAl&&s.state==='search')){busy++;continue}
    s.musAl=false;var d=dist(s.x,s.y,x,y);if(d<rad)cand.push({s:s,d:d})}
  cand.sort(function(a,b){return a.d-b.d});
  var base=rnd(0,TAU);
  for(i=0;i<cand.length&&busy<MUS_CALL;i++,busy++){s=cand[i].s;
    var a=base+busy*TAU/MUS_CALL,tx=x+Math.cos(a)*230,ty=y+Math.sin(a)*230;if(!pointFree(tx,ty,14)){tx=x+rnd(-60,60);ty=y+rnd(-60,60)}
    if(R.mpAll&&window.MPG&&MPG.zFollow(s))continue;
    s.musAl=true;s.state='search';s.target={x:tx,y:ty};s.lastKnown={x:tx,y:ty};s.searchT=0;s.alertT=0;s.react=0}
}
/* 경비: 정해진 길을 돈다 */
function spawnMusGuards(m){
  var h=R.mus.hall,gt=m.id==='n'?3:m.id==='c'?4:5,routes=[],cy=h.y+h.h/2;
  function loop(x,y,w,hh){return [{x:x,y:y},{x:x+w,y:y},{x:x+w,y:y+hh},{x:x,y:y+hh}]}
  routes.push(loop(h.x+200,h.y+110,h.w-400,h.h-220),loop(W/2-420,cy-90,840,180),loop(h.x+110,h.y+100,500,h.h-200),loop(h.x+h.w-610,h.y+100,500,h.h-200));
  [4,0,6,9].forEach(function(k){var r=R.mus.rooms[k];routes.push(loop(r.x+80,r.y+90,r.w-160,r.h-180))});
  routes.forEach(function(rt,k){
    for(var n=0;n<(k<2?2:1);n++){
      var at=(n*2)%rt.length,p=rt[at];
      for(var tr=0;tr<40;tr++){
        var x=p.x+(tr?rnd(-90,90):0),y=p.y+(tr?rnd(-90,90):0);
        if(!pointFree(x,y,18))continue;
        if(R.mpAll?spawns.some(function(q){return dist(x,y,q.x,q.y)<500}):dist(x,y,P.x,P.y)<500)continue;
        var s=spawnScav(x,y,gt);s.beat=rt;s.bi=at;pickWaypoint(s);scavs.push(s);break;
      }
    }
  });
}
function musWaypoint(s){
  s.bi=(s.bi+1)%s.beat.length;var p=s.beat[s.bi];
  if(!los(s.x,s.y,p.x,p.y))return false;
  s.target={x:p.x,y:p.y};s.wpT=0;s.state='patrol';s.waiting=0;return true;
}
function drawMus(now,vx,vy,vw,vh){
  var M=R.mus,i;
  ctx.save();ctx.font='700 14px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='rgba(230,215,170,.4)';
  M.rooms.forEach(function(r){ctx.fillText(r.n,r.x+r.w/2,r.y+34)});
  for(i=0;i<M.cases.length;i++){var c=M.cases[i],s=MUS_CASE;
    if(c.x<vx-60||c.x>vx+vw+60||c.y<vy-60||c.y>vy+vh+60)continue;
    if(c.open)continue;
    ctx.fillStyle='#5a4632';ctx.fillRect(c.x-s/2,c.y-s/2,s,s);
    ctx.fillStyle=RC[c.rar];ctx.beginPath();ctx.arc(c.x,c.y,8+Math.sin(now*3+i),0,TAU);ctx.fill();
    ctx.fillStyle='rgba(190,230,255,.3)';ctx.fillRect(c.x-s/2+4,c.y-s/2+4,s-8,s-8);
    ctx.strokeStyle='#cfefff';ctx.lineWidth=2;ctx.strokeRect(c.x-s/2,c.y-s/2,s,s);
    if(c.hp<MUS_CASE_HP){ctx.beginPath();ctx.moveTo(c.x-18,c.y-14);ctx.lineTo(c.x+4,c.y+2);ctx.lineTo(c.x-6,c.y+18);if(c.hp<2){ctx.moveTo(c.x+4,c.y+2);ctx.lineTo(c.x+19,c.y-10)}ctx.stroke()}
  }
  var p=M.panel;ctx.fillStyle='#22303a';ctx.fillRect(p.x-15,p.y-15,30,30);ctx.fillStyle=M.off>0?'#79e08a':p.cd>0?'#777':'#e0533f';ctx.fillRect(p.x-7,p.y-7,14,14);
  ctx.fillStyle='#4fd1c5';ctx.fillText('보안 패널',p.x,p.y-22);
  for(i=0;i<M.lasers.length;i++){var l=M.lasers[i],t=musLaserT(l),on=M.off<=0&&t<MUS_LASER_ON,warn=M.off<=0&&!on&&MUS_LASER_P-t<.8;
    ctx.fillStyle='#8a8f96';ctx.fillRect(l.x1-5,l.y1-5,10,10);ctx.fillRect(l.x2-5,l.y2-5,10,10);
    if(!on&&!warn)continue;
    ctx.beginPath();ctx.moveTo(l.x1,l.y1);ctx.lineTo(l.x2,l.y2);
    if(warn){ctx.setLineDash([6,10]);ctx.strokeStyle='rgba(255,90,70,.45)';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([])}
    else{ctx.strokeStyle='rgba(255,60,50,.25)';ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle='#ff4a3a';ctx.lineWidth=2;ctx.stroke()}
  }
  ctx.restore();
}
function musMini(k){
  R.mus.cases.forEach(function(c){if(!c.open){mctx.fillStyle='#f0c040';mctx.fillRect(c.x*k-2,c.y*k-2,4,4)}});
  var p=R.mus.panel;mctx.fillStyle='#4fd1c5';mctx.fillRect(p.x*k-3,p.y*k-3,6,6);
}
