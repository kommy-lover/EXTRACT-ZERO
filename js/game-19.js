'use strict';
/* ===== v465 지하철 종착역: 주기 열차(치이면 즉사) · 선로 전환기(열차 호출) · 마지막 열차 탈출 =====
   정기 열차는 R.clock 으로만 정해져 멀티에서도 같고, 전환기로 부른 열차만 'mtc' 이벤트로 알린다 */
var MT_P=32,MT_WARN=4,MT_V=1500,MT_LEN=1500,MT_HALF=96,MT_CALL_WARN=3,MT_CALL_CD=40,MT_SW_HOLD=2,
    MT_LAST_LEFT=240,MT_LAST_STAY=60,MT_LAST_T=4;
function mtBox(x,y,w,h,kind){solids.push({x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h),kind:kind})}
function mtLoot(x,y,tier){if(pointFree(x,y,18)&&!conts.some(function(c){return dist(c.x,c.y,x,y)<40}))addContainer(x,y,tier)}
/* 벽이 있는 방: 위·아래 가운데에 문 */
function mtRoom(x,y,w,h,loot){
  var t=22,d=130,i;
  floors.push({x:x,y:y,w:w,h:h,col:'#3a3c42'});
  mtBox(x,y,(w-d)/2,t,'mwall');mtBox(x+(w+d)/2,y,(w-d)/2,t,'mwall');
  mtBox(x,y+h-t,(w-d)/2,t,'mwall');mtBox(x+(w+d)/2,y+h-t,(w-d)/2,t,'mwall');
  mtBox(x,y+t,t,h-2*t,'mwall');mtBox(x+w-t,y+t,t,h-2*t,'mwall');
  for(i=0;i<loot.length;i++)mtLoot(x+60+(w-120)*(loot.length>1?i/(loot.length-1):.5),y+(i%2?h-60:60),loot[i]||wpick(R.mode.bld));
  for(var rx=x+w/4;rx<x+w;rx+=w/4)reserved.push({x:rx,y:y+h/2,r:Math.max(h/2,w/6)+30});
}
function buildMetro(){
  var K=R.metro={ys:[Math.round(H*.36),Math.round(H*.64)],calls:[],cd:[0,0],sw:[],trains:[],last:{t:Math.max(120,R.total-MT_LAST_LEFT),x:Math.round(W*.8),st:0},warned:{}},i,x;
  var y0=K.ys[0],y1=K.ys[1],mid=(y0+y1)/2;
  /* 선로 위에는 엄폐물·상자를 두지 않는다 */
  K.ys.forEach(function(y){for(var x=0;x<=W;x+=150)reserved.push({x:x,y:y,r:MT_HALF+38})});
  /* 승강장 기둥 */
  K.ys.forEach(function(y){for(var x=520;x<W-400;x+=420){mtBox(x,y-200,54,54,'mwall');mtBox(x+210,y+150,54,54,'mwall')}});
  /* 버려진 객차 3량 (가운데 승강장) · 역무실 · 매표소 · 신호소 */
  [.22,.5,.76].forEach(function(f){mtRoom(Math.round(W*f-330),mid-95,660,190,[0,3,0])});
  mtRoom(Math.round(W*.3-330),Math.round(H*.11),660,400,[0,3,0,3,0]);
  mtRoom(Math.round(W*.7-330),Math.round(H*.77),660,400,[0,3,0,3,0]);
  mtRoom(Math.round(W*.72-240),Math.round(H*.12),480,320,[0,0,0]);
  mtRoom(Math.round(W*.28-240),Math.round(H*.78),480,320,[0,0,0]);
  /* 선로 전환기: 선로마다 양쪽에 하나씩 */
  [[0,.34,-1],[0,.66,1],[1,.34,-1],[1,.66,1]].forEach(function(q){
    var c={gen:true,msw:q[0],name:'선로 전환기',x:Math.round(W*q[1]),y:K.ys[q[0]]+q[2]*(MT_HALF+36),w:30,h:30,on:false,items:[],tier:0};
    K.sw.push(c);conts.push(c);reserved.push({x:c.x,y:c.y,r:60})});
  for(i=0;i<2;i++){var r={x:-9999,y:K.ys[i]-MT_HALF,w:MT_LEN,h:MT_HALF*2,kind:'metro',mv:true,i:i};solids.push(r);K.trains.push(r)}
}
function mtDir(i){return i?-1:1}
function mtDur(){return (W+MT_LEN)/MT_V}
/* 막차가 서 있는 동안(앞뒤 여유 포함)에는 아래 선로에 다른 열차가 없다 */
function mtBlocked(i,t){var L=R.metro.last;return i===1&&t+mtDur()>L.t-3&&t<L.t+MT_LAST_STAY+4}
/* 선로 i 의 상태: run = 지나가는 중인 열차의 경과 시간(없으면 -1), warn = 다음 열차까지 남은 초 */
function mtState(i){
  var K=R.metro,now=R.clock,off=i?30:14,dur=mtDur(),run=-1,warn=1e9,k=Math.floor((now-off)/MT_P),j,t;
  for(j=k;j<=k+1;j++){if(j<0)continue;t=j*MT_P+off;if(mtBlocked(i,t))continue;
    if(now>=t&&now<t+dur)run=now-t;else if(t>now&&t-now<=MT_WARN)warn=Math.min(warn,t-now)}
  for(j=0;j<K.calls.length;j++){var c=K.calls[j];if(c.i!==i)continue;
    if(now>=c.t&&now<c.t+dur)run=now-c.t;else if(c.t>now)warn=Math.min(warn,c.t-now)}
  return {run:run,warn:warn};
}
function mtCall(i,remote,at){
  var K=R.metro;if(!K||(!remote&&K.cd[i]>0))return;
  var t=at!=null?at:R.clock+MT_CALL_WARN;
  K.calls.push({i:i,t:t});K.cd[i]=MT_CALL_CD;
  if(!remote&&mpOn())mpEv({k:'mtc',i:i,t:Math.round(t*100)/100});
}
function mtUse(g){
  var K=R.metro,i=g.msw;
  if(K.cd[i]>0){toast('전환기 재사용 대기 · '+Math.ceil(K.cd[i])+'초','#e8a33a');return}
  if(mtBlocked(i,R.clock+MT_CALL_WARN)){toast('막차 구간 · 지금은 열차를 보낼 수 없습니다','#e8a33a');return}
  mtCall(i,false);
  toast((i?'아래':'위')+' 선로로 열차를 보냈습니다 · '+MT_CALL_WARN+'초 뒤 통과','#e8c14a');sfxTick(240,.2,.12,'square');
}
function mtPrompt(c){
  var cd=R.metro.cd[c.msw];
  return cd>0?'전환기 재사용 대기 · '+Math.ceil(cd)+'초':MT_SW_HOLD+'초 유지 · '+(c.msw?'아래':'위')+' 선로로 열차 보내기';
}
function mtLastOn(){var L=R.metro.last;return R.clock>=L.t&&R.clock<L.t+MT_LAST_STAY}
function updMetro(dt){
  var K=R.metro,i,k,L=K.last;
  /* 막차 탈출 지점은 멀티의 탈출 지점 배정이 끝난 뒤(첫 틱)에 붙인다 */
  if(!extracts.some(function(e){return e.last})){extracts.push({x:L.x,y:K.ys[1],r:90,id:'막차',last:true,t:MT_LAST_T});buildMiniStatic()}
  if(L.st===0&&R.clock>=L.t-30){L.st=1;toast('30초 뒤 마지막 열차가 아래 선로에 도착합니다','#6fc3ff');sfxTick(660,.5,.12,'triangle')}
  if(L.st===1&&R.clock>=L.t){L.st=2;toast('마지막 열차 도착 · '+MT_LAST_STAY+'초 안에 타세요 (미니맵 파랑)','#6fc3ff');sfxTick(520,.6,.14,'triangle')}
  if(L.st===2&&R.clock>=L.t+MT_LAST_STAY){L.st=3;toast('마지막 열차가 떠났습니다 · 다른 탈출 지점을 이용하세요','#e8a33a')}
  for(i=K.calls.length-1;i>=0;i--)if(R.clock>K.calls[i].t+mtDur())K.calls.splice(i,1);
  for(i=0;i<2;i++){
    if(K.cd[i]>0)K.cd[i]=Math.max(0,K.cd[i]-dt);
    var S=mtState(i),r=K.trains[i],y=K.ys[i],d=mtDir(i);
    var near=Math.abs(P.y-y)<700;
    if(S.warn<1e9){
      var tick=Math.ceil(S.warn*2);
      if(K.warned[i]!==tick){K.warned[i]=tick;if(near)sfxTick(tick%2?880:660,.12,.07,'square')}
      /* 전투 중이 아닌 스캐브는 경적을 듣고 비킨다 */
      for(k=0;k<scavs.length;k++){var w=scavs[k];if(w.dead||w.state==='combat'||(R.mpAll&&window.MPG&&MPG.zFollow(w))||Math.abs(w.y-y)>MT_HALF+40)continue;
        moveEnt(w,0,(w.y<y?-1:1)*170*dt);w.path=null}
    }
    if(S.run<0){r.x=-9999;continue}
    var front=d>0?MT_V*S.run:W-MT_V*S.run;
    r.x=d>0?front-MT_LEN:front;
    if(near)shake=Math.max(shake,3);
    var hit=function(e){return Math.abs(e.y-y)<MT_HALF+e.r*.5&&e.x>r.x-e.r&&e.x<r.x+r.w+e.r};
    for(k=0;k<scavs.length;k++){var s=scavs[k];if(s.dead||s.dummy||(R.mpAll&&window.MPG&&MPG.zFollow(s))||!hit(s))continue;
      spark(s.x,s.y,'#ffd27a',14);addFloater(s.x,s.y-18,'열차','#ff8a3a');killScav(s,'env')}
    if(state==='raid'&&!R.spec&&!P.downed&&hit(P)){
      if(admOn('god'))moveEnt(P,0,(P.y<y?-1:1)*(MT_HALF+P.r));
      else{P.hp=0;shake=14;sfxTick(60,.6,.25,'sawtooth');endRaid('metro');return}}
  }
}
function drawMetroGround(now,vx,vy,vw,vh){
  var K=R.metro,i,x;
  ctx.save();
  for(i=0;i<2;i++){var y=K.ys[i],S=mtState(i);
    ctx.fillStyle='#14131a';ctx.fillRect(vx,y-MT_HALF,vw,MT_HALF*2);
    ctx.fillStyle='#3a332c';for(x=Math.floor(vx/48)*48;x<vx+vw;x+=48)ctx.fillRect(x,y-68,18,136);
    ctx.fillStyle='#8d949c';ctx.fillRect(vx,y-54,vw,8);ctx.fillRect(vx,y+46,vw,8);
    var w=S.warn<1e9&&(now*4|0)%2;
    ctx.fillStyle=w?'#ff4a3a':'#c9a83a';ctx.fillRect(vx,y-MT_HALF-10,vw,8);ctx.fillRect(vx,y+MT_HALF+2,vw,8);
    if(S.warn<1e9){ctx.font='900 26px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#ff6a3a';
      ctx.fillText((mtDir(i)>0?'▶▶ ':'◀◀ ')+'열차 접근 '+Math.ceil(S.warn),P.x,y+9)}
  }
  ctx.restore();
}
function drawMetroTrain(r,now){
  var i,d=mtDir(r.i);
  ctx.fillStyle='#b8c0c8';ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.fillStyle=r.i?'#3a7a5a':'#3a5a8a';ctx.fillRect(r.x,r.y+10,r.w,14);ctx.fillRect(r.x,r.y+r.h-24,r.w,14);
  ctx.fillStyle='#232a33';for(i=30;i<r.w-60;i+=90)ctx.fillRect(r.x+i,r.y+36,56,r.h-72);
  ctx.strokeStyle='#4a5058';ctx.lineWidth=4;ctx.strokeRect(r.x+2,r.y+2,r.w-4,r.h-4);
  ctx.fillStyle='#fff3b0';var fx=d>0?r.x+r.w-12:r.x;ctx.fillRect(fx,r.y+14,12,18);ctx.fillRect(fx,r.y+r.h-32,12,18);
}
/* 서 있는 막차 (치이지 않고, 올라타면 탈출) */
function drawMetroLast(now){
  if(!mtLastOn())return;
  var L=R.metro.last,y=R.metro.ys[1],x=L.x-450;
  ctx.save();ctx.globalAlpha=.92;drawMetroTrain({x:x,y:y-MT_HALF,w:900,h:MT_HALF*2,i:1},now);ctx.globalAlpha=1;
  ctx.fillStyle='rgba(121,224,138,'+(.5+.3*Math.sin(now*5))+')';ctx.fillRect(L.x-60,y-MT_HALF,120,MT_HALF*2);
  ctx.font='900 18px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#0c1410';ctx.fillText('탑승 '+Math.ceil(L.t+MT_LAST_STAY-R.clock)+'초',L.x,y+6);
  ctx.restore();
}
function mtDrawSwitch(c,now){
  var cd=R.metro.cd[c.msw];
  ctx.fillStyle='#3a3f3a';ctx.fillRect(c.x-15,c.y-15,30,30);
  ctx.strokeStyle=cd>0?'#777':'#e8c14a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(c.x,c.y+6);ctx.lineTo(c.x+(cd>0?10:-10),c.y-12);ctx.stroke();
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#e8c14a';ctx.fillText('전환기',c.x,c.y-22);
}
function mtMini(k){
  var K=R.metro,i;
  for(i=0;i<2;i++){var S=mtState(i);
    mctx.fillStyle=S.warn<1e9&&(performance.now()/200|0)%2?'#ff4a3a':'rgba(201,168,58,.7)';mctx.fillRect(0,K.ys[i]*k-1,mmc.width,2);
    var r=K.trains[i];if(S.run>=0){mctx.fillStyle='#ff6a3a';mctx.fillRect(r.x*k,K.ys[i]*k-3,r.w*k,6)}}
  K.sw.forEach(function(c){mctx.fillStyle=K.cd[c.msw]>0?'#777':'#e8c14a';mctx.fillRect(c.x*k-2,c.y*k-2,4,4)});
  if(mtLastOn()){mctx.fillStyle='#6fc3ff';mctx.fillRect(K.last.x*k-10,K.ys[1]*k-3,20,6)}
}
