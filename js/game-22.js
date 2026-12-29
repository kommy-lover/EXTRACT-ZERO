'use strict';
/* ===== v490 부메랑 (보조무기): 던지면 갔다가 돌아온다. 가는 길·오는 길에 각각 한 번씩 관통해 맞히고, 손에 돌아와야 다시 던진다 =====
   총알(bullets)을 쓰지 않고 P.bm 하나로 계산한다. 스캐브 피해는 hitScav 를 거쳐 멀티에서도 총알과 같게 처리 */
var BM_V=720,BM_BACK=820,BM_DMG=55,BM_CLS=4,BM_R=14,BM_LIFE=6;
function bmThrow(d){
  if(P.bm)return;
  var reach=d.range;
  if(!TI.on)reach=clamp(dist(P.x,P.y,mouse.wx,mouse.wy),150,d.range);
  var sp=(d.spread+P.recoil)*P_SPREAD*coldSpread();if(R.flood)sp=btSpread(sp);
  var a=P.ang+(Math.random()+Math.random()-1)*sp;
  P.bm={x:P.x,y:P.y,a:a,len:0,reach:reach,back:false,t:0,spin:0,hit:[],snd:0};
  P.fireT=d.delay;casHot('부메랑',false);alertScavs(P.x,P.y,d.noise);sfxTick(520,.18,.09,'triangle');
}
function updBoomer(dt){
  var m=P&&P.bm;if(!m)return;
  m.t+=dt;m.spin+=dt*22;
  var d=dist(m.x,m.y,P.x,P.y);
  if(m.t>BM_LIFE||P.downed){P.bm=null;return}
  var sx=m.x,sy=m.y,ang,v;
  if(!m.back){
    ang=m.a-.16+.32*clamp(m.len/m.reach,0,1);v=BM_V; /* 살짝 휘어 나간다 */
    m.len+=v*dt;if(m.len>=m.reach){m.back=true;m.hit=[]}
  }else{
    if(d<P.r+BM_R+4||d<=BM_BACK*dt){P.bm=null;sfxTick(760,.07,.08,'square');return}
    ang=Math.atan2(P.y-m.y,P.x-m.x)+.16*clamp((d-60)/300,0,1);v=BM_BACK;
  }
  var ux=Math.cos(ang),uy=Math.sin(ang),len=v*dt,i;
  if(!m.back)for(i=0;i<solids.length;i++){var r=solids[i];if(r.riv)continue;
    if(rayRect(sx,sy,ux,uy,r,len)<len){m.back=true;m.hit=[];spark(sx,sy,'#d9c27a',5);return}} /* 벽에 맞으면 바로 돌아온다 */
  m.x=sx+ux*len;m.y=sy+uy*len;
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead||(s.subj&&s.cage)||m.hit.indexOf(s)>=0)continue;
    var t=rayCircle(sx,sy,ux,uy,s.x,s.y,s.r+BM_R,len);if(t>=len||!los(sx,sy,s.x,s.y))continue;
    m.hit.push(s);
    var hx=sx+ux*t,hy=sy+uy*t,behind=angDiff(ang,s.ang)<Math.PI/2;
    hitScav(s,BM_DMG,BM_CLS,hitZoneRay(s,sx,sy,ux,uy,len+s.r*2),'bullet',hx,hy,behind,undefined,true,null);
  }
  m.snd-=dt;if(m.snd<=0){m.snd=.12;sfxTick(300,.05,.035,'triangle')}
}
function bmShape(x,y,a){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.lineCap='round';ctx.lineJoin='round';
  ctx.strokeStyle='#3a2414';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-12,9);ctx.quadraticCurveTo(6,6,6,-12);ctx.stroke();
  ctx.strokeStyle='#d9a24a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-12,9);ctx.quadraticCurveTo(6,6,6,-12);ctx.stroke();
  ctx.restore();
}
/* 손에 든 모습 (날아가는 동안에는 비어 있다) */
function bmDrawHeld(){
  if(!P.bm)bmShape(P.x+Math.cos(P.ang)*20-Math.sin(P.ang)*5,P.y+Math.sin(P.ang)*20+Math.cos(P.ang)*5,P.ang+.5);
}
function bmDrawFly(){
  var m=P&&P.bm;if(!m)return;
  ctx.save();ctx.strokeStyle='rgba(255,220,140,.4)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(m.x,m.y,17,m.spin-2.4,m.spin);ctx.stroke();ctx.restore();
  bmShape(m.x,m.y,m.spin);
}
