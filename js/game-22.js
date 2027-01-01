'use strict';
/* ===== v490 돌아오는 무기 (보조무기): 던지면 갔다가 돌아오고, 손에 돌아와야 다시 던진다 =====
   총알(bullets)을 쓰지 않고 P.bm 하나로 계산한다. 스캐브 피해는 hitScav 를 거쳐 멀티에서도 총알과 같게 처리
   v491: 차크람(벽 튕김) · 귀환 망치(기절) · 사슬 작살(끌어오기). WEAP 의 boomer 값(=id)으로 BM 에서 성능을 고른다 */
var BM_BACK=820,BM_CLS=4,BM_LIFE=6,BM_ARRIVE=58;
var BM={
  boomerang:{dmg:55,v:720,r:14,curve:.16,desc:'갈 때·올 때 관통'},
  chakram:{dmg:40,v:900,r:14,curve:0,bounce:4,desc:'벽에 4번 튕김 · 튕길 때마다 다시 맞힘'},
  rhammer:{dmg:75,v:520,r:18,curve:0,stun:1.5,desc:'갈 때·올 때 관통 · 맞으면 1.5초 기절'},
  harpoon:{dmg:30,v:1000,r:10,curve:0,pull:1,desc:'처음 맞은 적을 끌어옴'}
};
var BM_DMG=BM.boomerang.dmg; /* v492: 캐시에 남은 옛 game-01.js(v490)가 참조해도 오류가 나지 않게 */
function bmThrow(d){
  if(P.bm)return;
  var k=d.boomer,o=BM[k],reach=d.range;
  if(!TI.on&&!o.bounce)reach=clamp(dist(P.x,P.y,mouse.wx,mouse.wy),150,d.range);
  var sp=(d.spread+P.recoil)*P_SPREAD*coldSpread();if(R.flood)sp=btSpread(sp);
  var a=P.ang+(Math.random()+Math.random()-1)*sp;
  P.bm={k:k,x:P.x,y:P.y,a:a,len:0,reach:reach,back:false,t:0,spin:0,hit:[],snd:0,n:0,drag:null};
  P.fireT=d.delay;casHot(d.name,false);alertScavs(P.x,P.y,d.noise);sfxTick(k==='rhammer'?240:520,.18,.09,'triangle');
}
function bmReturn(m){m.back=true;m.hit=[]}
/* 작살에 걸린 적을 작살 자리로 끌고 온다. 배에 탄 적은 끌 수 없다 */
function bmDrag(m){
  var s=m.drag;if(!s)return;
  if(s.dead||dist(s.x,s.y,P.x,P.y)<=BM_ARRIVE){m.drag=null;return}
  moveEnt(s,m.x-s.x,m.y-s.y);s.path=null;
  if(!(s.stunImm>0))s.stunT=Math.max(s.stunT,.6);
  if(dist(s.x,s.y,P.x,P.y)<BM_ARRIVE){var a=Math.atan2(s.y-P.y,s.x-P.x);s.x=P.x+Math.cos(a)*BM_ARRIVE;s.y=P.y+Math.sin(a)*BM_ARRIVE;resolveEnt(s);m.drag=null}
}
function updBoomer(dt){
  var m=P&&P.bm;if(!m)return;
  var o=BM[m.k];
  m.t+=dt;m.spin+=dt*(o.pull?0:22);
  var d=dist(m.x,m.y,P.x,P.y);
  if(m.t>BM_LIFE||P.downed){P.bm=null;return}
  var sx=m.x,sy=m.y,ang,v,i;
  if(!m.back){
    ang=m.a-o.curve+2*o.curve*clamp(m.len/m.reach,0,1);v=o.v; /* 부메랑은 살짝 휘어 나간다 */
    m.len+=v*dt;if(m.len>=m.reach)bmReturn(m);
  }else{
    if(d<P.r+o.r+4||d<=BM_BACK*dt){P.bm=null;sfxTick(760,.07,.08,'square');return}
    ang=Math.atan2(P.y-m.y,P.x-m.x)+o.curve*clamp((d-60)/300,0,1);v=m.drag?560:BM_BACK;
  }
  var ux=Math.cos(ang),uy=Math.sin(ang),len=v*dt;
  if(!m.back){
    var near=len,wall=null;
    for(i=0;i<solids.length;i++){var r=solids[i];if(r.riv)continue;var tw=rayRect(sx,sy,ux,uy,r,near);if(tw<near){near=tw;wall=r}}
    if(wall){
      spark(sx+ux*near,sy+uy*near,'#d9c27a',5);
      if(o.bounce&&m.n<o.bounce){ /* 부딪힌 면에 따라 가로·세로 방향을 뒤집는다 */
        m.n++;m.hit=[];m.x=sx+ux*Math.max(0,near-2);m.y=sy+uy*Math.max(0,near-2);
        if(m.x<=wall.x||m.x>=wall.x+wall.w)ux=-ux;else uy=-uy;
        m.a=Math.atan2(uy,ux);sfxTick(1500,.05,.06,'square');
      }else bmReturn(m);
      return;
    }
  }
  m.x=sx+ux*len;m.y=sy+uy*len;
  bmDrag(m);
  if(o.pull&&m.back)return;
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead||(s.subj&&s.cage)||m.hit.indexOf(s)>=0)continue;
    var t=rayCircle(sx,sy,ux,uy,s.x,s.y,s.r+o.r,len);if(t>=len||!los(sx,sy,s.x,s.y))continue;
    m.hit.push(s);
    var hx=sx+ux*t,hy=sy+uy*t,behind=angDiff(ang,s.ang)<Math.PI/2;
    hitScav(s,o.dmg,BM_CLS,hitZoneRay(s,sx,sy,ux,uy,len+s.r*2),'bullet',hx,hy,behind,undefined,true,null);
    if(o.stun&&!s.dead&&s.stunT<=0&&!(s.stunImm>0)){s.stunT=o.stun;s.burst=0;addFloater(s.x,s.y-34,'기절 '+o.stun+'초','#e8a33a');sfxTick(140,.2,.16,'square');shake=Math.max(shake,6)}
    if(o.pull){bmReturn(m);if(!s.dead&&s.boat==null)m.drag=s;break}
  }
  m.snd-=dt;if(m.snd<=0){m.snd=.12;sfxTick(o.pull?900:300,.05,.035,'triangle')}
}
function bmShape(k,x,y,a){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.lineCap='round';ctx.lineJoin='round';
  if(k==='chakram'){
    ctx.strokeStyle='#2a3238';ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,0,11,0,TAU);ctx.stroke();
    ctx.strokeStyle='#cfe4ee';ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(0,0,11,0,TAU);ctx.stroke();
    ctx.fillStyle='#fff';for(var i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(10,-4);ctx.lineTo(17,0);ctx.lineTo(10,4);ctx.fill()}
  }else if(k==='rhammer'){
    ctx.strokeStyle='#6a4a2a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(8,0);ctx.stroke();
    ctx.fillStyle='#8d949c';ctx.fillRect(5,-11,13,22);ctx.strokeStyle='#2a2e32';ctx.lineWidth=2;ctx.strokeRect(5,-11,13,22);
  }else if(k==='harpoon'){
    ctx.strokeStyle='#c9ced3';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(14,0);ctx.moveTo(5,-7);ctx.lineTo(15,0);ctx.lineTo(5,7);ctx.stroke();
  }else{
    ctx.strokeStyle='#3a2414';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-12,9);ctx.quadraticCurveTo(6,6,6,-12);ctx.stroke();
    ctx.strokeStyle='#d9a24a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-12,9);ctx.quadraticCurveTo(6,6,6,-12);ctx.stroke();
  }
  ctx.restore();
}
/* 손에 든 모습 (날아가는 동안에는 비어 있다) */
function bmDrawHeld(k){
  if(!P.bm)bmShape(k,P.x+Math.cos(P.ang)*20-Math.sin(P.ang)*5,P.y+Math.sin(P.ang)*20+Math.cos(P.ang)*5,P.ang+(k==='boomerang'?.5:0));
}
function bmDrawFly(){
  var m=P&&P.bm;if(!m)return;
  ctx.save();
  if(m.k==='harpoon'){ /* 손까지 이어진 사슬 */
    ctx.strokeStyle='#8a9096';ctx.lineWidth=3;ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(P.x,P.y);ctx.lineTo(m.x,m.y);ctx.stroke();ctx.setLineDash([]);
  }else{ctx.strokeStyle='rgba(255,220,140,.4)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(m.x,m.y,17,m.spin-2.4,m.spin);ctx.stroke()}
  ctx.restore();
  var ang=m.k==='harpoon'?(m.back?Math.atan2(m.y-P.y,m.x-P.x):m.a):m.spin;
  bmShape(m.k,m.x,m.y,ang);
}
