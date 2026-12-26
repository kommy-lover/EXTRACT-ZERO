'use strict';
/* ===== v444 화물열차: 옆 선로에 나란히 붙는 적 무장 열차 =====
   지붕 아래쪽에 적 열차 갑판이 붙는다(발판 2개로 건너감). 객차 안에는 주기적으로 창문 사격. 시간표는 시계로만 정해져 멀티에서도 같다 */
var ETR_AT=[75,260,440],ETR_WARN=5,ETR_STAY=35,ETR_LEN=1500,ETR_GAP=50,ETR_H=220,ETR_PW=100;
var ETR_MEN={n:4,c:5,t:6},ETR_STRAFE_P=6,ETR_STRAFE_W=1.6,ETR_STRAFE_DMG=25,ETR_FALL_DMG=60;
/* 지금 몇 번째 습격의 어느 단계인지. st: 1 접근, 2 접현 */
function etrNow(){
  var c=R.clock,i;
  for(i=0;i<ETR_AT.length;i++){var t=c-ETR_AT[i];
    if(t>=-ETR_WARN&&t<0)return {st:1,i:i,left:-t,t:t};
    if(t>=0&&t<ETR_STAY)return {st:2,i:i,left:ETR_STAY-t,t:t}}
  return {st:0,i:-1};
}
/* 상자는 출격 때 미리 만들어 숨겨 둔다 (멀티 상자 동기화를 그대로 쓰기 위해) */
function etrBuild(){
  var T=R.train;T.etr={x:0,i:-1,dock:-1,done:-1,boxes:[],solids:[],base:null,leave:null,hit:-1};
  for(var s=0;s<solids.length;s++){var q=solids[s];if(q.kind==='sea'&&q.x===0&&q.w===W&&q.y===T.ry+TR_ROOF/2){T.etr.base=q;break}}
  ETR_AT.forEach(function(at,i){
    var list=[];
    for(var k=0;k<2;k++){addContainer(W-10,T.ry,3);var c=conts[conts.length-1];c.buried=true;c.name=k?'적 열차 탄약함':'적 열차 금고';c.etr=i;
      if(!k)c.items.push({k:'val',name:pick(VALS[5]),r:5,v:Math.round(VAL_PRICE[5]*rnd(.85,1.2)),n:1});list.push(c)}
    T.etr.boxes.push(list)});
}
function etrGunners(){return ETR_MEN[R.mode.id]||4}
function etrDeckY(){return R.train.ry+TR_ROOF/2+ETR_GAP}
function etrPlanks(x){return [x+260,x+ETR_LEN-360]}
function etrOnDeck(y,x){var T=R.train,E=T.etr;return E.dock>=0&&y>T.ry+TR_ROOF/2&&y<etrDeckY()+ETR_H&&x>E.x-20&&x<E.x+ETR_LEN+20}
function etrDock(i,x,remote){
  var T=R.train,E=T.etr,b=E.base;if(E.dock>=0||E.done>=i||!b)return;
  E.dock=i;E.i=i;E.x=x;E.leave=null;
  var r0=b.y,y0=etrDeckY(),y1=y0+ETR_H,end=b.y+b.h,p=etrPlanks(x);
  solids=solids.filter(function(q){return q!==b});
  function sea(sx,sy,w,h){if(w>0&&h>0){var q={x:sx,y:sy,w:w,h:h,kind:'sea',riv:true,keep:true,etr:true};solids.push(q);E.solids.push(q)}}
  sea(0,r0,x,end-r0);sea(x+ETR_LEN,r0,W-x-ETR_LEN,end-r0);sea(x,y1,ETR_LEN,end-y1);
  sea(x,r0,p[0]-x,y0-r0);sea(p[0]+ETR_PW,r0,p[1]-p[0]-ETR_PW,y0-r0);sea(p[1]+ETR_PW,r0,x+ETR_LEN-p[1]-ETR_PW,y0-r0);
  [[120,30],[470,110],[720,40],[990,120],[1300,50]].forEach(function(o){var q={x:x+o[0],y:y0+o[1],w:52,h:52,kind:'crate',keep:true,etr:true};solids.push(q);E.solids.push(q)});
  wallDirty=true;
  E.boxes[i].forEach(function(c,k){c.x=x+(k?600:860);c.y=y1-36;c.buried=false});
  if(!remote){mpEv({k:'etr',i:i,x:Math.round(x)});etrSpawn(x)}
  sfxTick(200,.8,.2,'sawtooth');shake=Math.min(12,shake+6);
  toast('적 열차가 옆에 붙었습니다 · 지붕의 발판으로 건너가 털 수 있습니다 · '+ETR_STAY+'초 뒤 떨어져 나갑니다','#ff6a3a');
}
function etrSpawn(x){
  var y0=etrDeckY(),n=etrGunners(),k,tr,s,px,py,sent=[];
  for(k=0;k<n;k++){
    for(tr=0;tr<60;tr++){px=rnd(x+60,x+ETR_LEN-60);py=rnd(y0+30,y0+ETR_H-70);if(pointFree(px,py,16)&&dist(px,py,P.x,P.y)>220)break}
    if(tr>=60)continue;
    if(R.mpAll){s=reinforce('etr',px,py);if(!s)break}else{s=mkBandit();s.x=px;s.y=py}
    s.chase=false;s.etr=true;s.state='patrol';s.target={x:px,y:py};s.ang=-Math.PI/2;scavs.push(s);sent.push(s);
  }
  if(sent.length)sendDeploy(sent);
}
function etrLeave(){
  var T=R.train,E=T.etr,i=E.dock,alive=state==='raid'&&!R.spec;
  if(alive&&etrOnDeck(P.y,P.x)){
    P.y=T.ry+60;cam.y=P.y;P.hp-=ETR_FALL_DMG;P.hurt=.8;shake=14;addFloater(P.x,P.y-20,'추락 -'+ETR_FALL_DMG,'#ff6a3a');
    toast('간신히 매달려 지붕으로 돌아왔습니다','#e8a33a');
  }
  scavs.forEach(function(s){if(!s.dead&&etrOnDeck(s.y,s.x))s.dead=true});
  if(lootC&&lootC.etr===i){closeLoot();$('inv').hidden=true}
  E.boxes[i].forEach(function(c){c.buried=true;c.x=W-10;c.y=T.ry});
  conts=conts.filter(function(c){return !etrOnDeck(c.y,c.x)}); /* 갑판에 떨어진 시체·물건 */
  solids=solids.filter(function(q){return !q.etr});solids.push(E.base);E.solids=[];wallDirty=true;
  E.done=i;E.dock=-1;E.leave={t:R.clock,x:E.x};R.near=null;
  toast('적 열차가 떨어져 나갔습니다','#79b665');
  if(alive&&P.hp<=0){P.hp=0;endRaid('dead')}
}
function etrUpd(dt){
  var T=R.train,E=T.etr,N=etrNow();if(!E)return;
  if(E.dock>=0&&!(N.st&&N.i===E.dock)){etrLeave();return} /* 멀티: 시계가 살짝 늦어 접근 단계일 때 받은 접현은 유지 */
  if(N.st===1&&E.warn!==N.i){E.warn=N.i;sfxTick(260,.9,.18,'square');toast('옆 선로에서 적 열차 접근! '+ETR_WARN+'초','#ff6a3a')}
  if(N.st!==2)return;
  if(E.dock<0&&E.done<N.i&&evAuth()){
    var x=clamp(Math.round(P.x-ETR_LEN/3),Math.round(Math.max(T.x0,T.cut+20)),T.x1-ETR_LEN);etrDock(N.i,x)}
  if(E.dock<0)return;
  /* 객차 안 창문 사격: 예고 뒤 C 로 엎드리지 않으면 맞는다 */
  var k=Math.floor(N.t/ETR_STRAFE_P),ph=N.t%ETR_STRAFE_P,key=N.i*100+k;
  if(ph>=ETR_STRAFE_W&&ph<ETR_STRAFE_W+.5&&E.hit!==key){
    E.hit=key;sfxTick(110,.35,.2,'square');
    if(state==='raid'&&!R.spec&&!P.downed&&!trRoof(P.y)&&!sneakOn&&!admOn('god')&&P.x>E.x&&P.x<E.x+ETR_LEN){
      P.hp-=ETR_STRAFE_DMG;P.hurt=.8;shake=10;addFloater(P.x,P.y-20,'창문 사격 -'+ETR_STRAFE_DMG,'#ff6a3a');
      if(P.hp<=0){P.hp=0;endRaid('dead')}}
  }
}
function etrTrain(x,alpha){
  var T=R.train,y0=etrDeckY(),i;
  ctx.globalAlpha=alpha;
  ctx.fillStyle='#8a8f94';ctx.fillRect(x-60,y0+14,ETR_LEN+120,7);ctx.fillRect(x-60,y0+ETR_H-20,ETR_LEN+120,7);
  for(i=0;i<3;i++){var cx=x+i*ETR_LEN/3;
    ctx.fillStyle='#53302c';ctx.fillRect(cx+1,y0,ETR_LEN/3-2,ETR_H);ctx.strokeStyle='#1c100e';ctx.lineWidth=6;ctx.strokeRect(cx+4,y0+3,ETR_LEN/3-8,ETR_H-6)}
  ctx.fillStyle='#e0533f';ctx.font='900 22px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillText('적 무장 열차',x+ETR_LEN/2,y0+ETR_H/2+8);
  ctx.globalAlpha=1;
}
function etrDrawGround(){
  var T=R.train,E=T.etr,N=etrNow();if(!E)return;
  if(E.dock>=0){etrTrain(E.x,1);
    etrPlanks(E.x).forEach(function(px){var y=T.ry+TR_ROOF/2;ctx.fillStyle='#8a6a3a';ctx.fillRect(px,y-10,ETR_PW,ETR_GAP+20);
      ctx.strokeStyle=N.left<8&&Math.floor(R.clock*4)%2?'#ff4a3a':'#e8c23a';ctx.lineWidth=3;ctx.strokeRect(px,y-10,ETR_PW,ETR_GAP+20)});
  }else if(N.st===1&&E.done<N.i){ /* 뒤에서 따라붙는 모습 */
    var x=clamp(P.x-ETR_LEN/3,Math.max(T.x0,T.cut+20),T.x1-ETR_LEN);etrTrain(x-Math.pow(N.left/ETR_WARN,2)*1800,.8);
  }else if(E.leave&&R.clock-E.leave.t<3){var u=R.clock-E.leave.t;etrTrain(E.leave.x-200*u*u,1-u/3)}
}
function etrDraw(){
  var T=R.train,E=T.etr,N=etrNow();if(!E||E.dock<0||N.st!==2)return;
  if(trRoof(R.spec?cam.y:P.y))return;
  var ph=N.t%ETR_STRAFE_P;if(ph>=ETR_STRAFE_W+.5)return;
  var y0=T.iy-TR_CH/2,x,hot=ph>=ETR_STRAFE_W;
  ctx.strokeStyle=hot?'#ffd07a':'rgba(255,80,60,.5)';ctx.lineWidth=hot?3:1.5;if(!hot)ctx.setLineDash([8,10]);
  ctx.beginPath();for(x=E.x+60;x<E.x+ETR_LEN;x+=130){ctx.moveTo(x,y0+TR_T);ctx.lineTo(x+(hot?rnd(-40,40):0),y0+TR_CH-TR_T)}ctx.stroke();ctx.setLineDash([]);
}
function etrText(){
  var T=R.train,E=T.etr,N=etrNow();if(!E||E.dock<0||N.st!==2||R.spec)return;
  var ph=N.t%ETR_STRAFE_P;
  if(!trRoof(P.y)&&ph<ETR_STRAFE_W&&P.x>E.x&&P.x<E.x+ETR_LEN){ctx.font='900 17px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle=sneakOn?'#5fd0a8':'#ff5a3a';ctx.fillText('창문 사격 · '+(sneakOn?'엎드림':'C 로 엎드리기!'),P.x,P.y-48)}
  if(etrOnDeck(P.y,P.x)&&N.left<10){ctx.font='900 17px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#ff5a3a';ctx.fillText('지붕으로 돌아가세요 · '+Math.ceil(N.left)+'초',P.x,P.y-48)}
}
function etrHud(){var N=etrNow();return N.st===2?' · [적 열차 '+Math.ceil(N.left)+'초]':N.st===1?' · [적 열차 접근 '+Math.ceil(N.left)+'초]':''}
function etrMini(k){var E=R.train.etr;if(!E||E.dock<0)return;mctx.fillStyle='rgba(224,83,63,.7)';mctx.fillRect(E.x*k,etrDeckY()*k,ETR_LEN*k,ETR_H*k)}
