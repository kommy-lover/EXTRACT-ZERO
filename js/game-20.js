'use strict';
/* ===== v472 옥수수 농장: 작물 속 시야 차단 · 흔들리는 잎 · 번지는 불 =====
   밭은 40px 칸 격자. 이동·총알은 막지 않고 시야만 가린다. 불은 붙은 시각만으로 번짐이 정해져
   멀티에서는 '어느 칸에 불이 붙었다'(cnf)·'등유통을 터뜨렸다'(cnk) 만 알리면 된다 */
var CN_CS=40,CN_IN=100,CN_PEN=34,CN_HEAR=560,CN_NOISE=230,CN_SPREAD=.7,CN_BURN=7,CN_CAN_HOLD=1.2,CN_CAN_FUSE=3,CN_CAN_R=75,CN_CANS=10;
function cnIdx(x,y){var C=R.corn,i=Math.floor(x/CN_CS),j=Math.floor(y/CN_CS);return i<0||j<0||i>=C.nx||j>=C.ny?-1:j*C.nx+i}
function cnAt(x,y){var k=cnIdx(x,y);return k<0?0:R.corn.g[k]}
function inCorn(x,y){return !!(R&&R.corn)&&cnAt(x,y)===1}
/* 시야 규칙: 밭 안에 있으면 CN_IN 까지만, 밖에서는 작물을 CN_PEN 만큼만 들여다본다 */
function cnCut(x1,y1,dx,dy,len){
  var t,st=10;
  if(cnAt(x1,y1)===1)return Math.min(len,CN_IN);
  var deep=0;
  for(t=st;t<len;t+=st)if(cnAt(x1+dx*t,y1+dy*t)===1){deep+=st;if(deep>=CN_PEN)return t}
  return len;
}
function buildCorn(){
  var nx=Math.ceil(W/CN_CS),ny=Math.ceil(H/CN_CS),C=R.corn={nx:nx,ny:ny,g:new Uint8Array(nx*ny),fire:[],cans:[],rect:[],callT:-99,stepT:0,hurtT:0,prev:{}},i,j,x,y;
  var cols=Math.max(1,Math.round((W-400)/520)),rows=Math.max(1,Math.round((H-400)/480)),bw=(W-400)/cols,bh=(H-400)/rows,gap=90;
  for(j=0;j<rows;j++)for(i=0;i<cols;i++)C.rect.push({x:200+i*bw+gap/2,y:200+j*bh+gap/2,w:bw-gap,h:bh-gap});
  C.rect.forEach(function(z){
    for(y=Math.ceil(z.y/CN_CS);y<Math.floor((z.y+z.h)/CN_CS);y++)for(x=Math.ceil(z.x/CN_CS);x<Math.floor((z.x+z.w)/CN_CS);x++){
      var rc={x:x*CN_CS,y:y*CN_CS,w:CN_CS,h:CN_CS},cx=rc.x+CN_CS/2,cy=rc.y+CN_CS/2;
      if(blds.some(function(b){return rectsOverlap(rc,b,56)}))continue;
      if(solids.some(function(s){return rectsOverlap(rc,s,0)}))continue;
      if(spawns.some(function(s){return dist(s.x,s.y,cx,cy)<240}))continue;
      if(extracts.some(function(e){return dist(e.x,e.y,cx,cy)<150}))continue;
      C.g[y*nx+x]=1;
    }
  });
  /* 밭 속에 숨은 상자: 상자 자리는 한 칸 비운다 */
  var n=0,tr=0,want=Math.round(16*(R.map.mk||1));
  while(n<want&&tr++<1500){
    var z=pick(C.rect);x=rnd(z.x+50,z.x+z.w-50);y=rnd(z.y+50,z.y+z.h-50);
    if(cnAt(x,y)!==1||!pointFree(x,y,22)||conts.some(function(c){return dist(c.x,c.y,x,y)<150}))continue;
    addContainer(x,y,n%4===0?3:wpick(R.mode.out));C.g[cnIdx(x,y)]=0;n++;
  }
  /* 등유통: E 로 열어 두면 CN_CAN_FUSE 초 뒤 주변에 불이 붙는다 */
  tr=0;var cn=Math.round(CN_CANS*(R.map.mk||1));
  while(C.cans.length<cn&&tr++<2000){
    var q=pick(C.rect),side=ri(0,3);
    x=side===0?q.x-20:side===1?q.x+q.w+20:rnd(q.x+40,q.x+q.w-40);
    y=side===2?q.y-20:side===3?q.y+q.h+20:rnd(q.y+40,q.y+q.h-40);
    if(!pointFree(x,y,18)||C.cans.some(function(c){return dist(c.x,c.y,x,y)<420})||conts.some(function(c){return dist(c.x,c.y,x,y)<60})||spawns.some(function(s){return dist(s.x,s.y,x,y)<300}))continue;
    var c={gen:true,cnk:C.cans.length,name:'등유통',x:Math.round(x),y:Math.round(y),w:24,h:28,on:false,fuse:0,items:[],tier:0};
    C.cans.push(c);conts.push(c);
  }
}
/* 칸에 불 붙이기. remote 면 다시 알리지 않는다 */
function cnIgnite(k,remote,spread){
  var C=R&&R.corn;if(!C||k<0||k>=C.g.length||C.g[k]!==1)return false;
  C.g[k]=2;C.fire.push({k:k,t:R.clock,sp:false});
  if(!spread){
    if(!remote&&mpOn())mpEv({k:'cnf',i:k});
    if(R.clock-C.callT>12){C.callT=R.clock;var x=(k%C.nx+.5)*CN_CS,y=(((k/C.nx)|0)+.5)*CN_CS;alertScavs(x,y,700);
      if(dist(x,y,P.x,P.y)<900){toast('밭에 불이 붙었습니다 · 번지는 불길을 피하세요','#ff8a3a');sfxShot(900,.6,.09)}}
  }
  return true;
}
/* 반경 안의 작물에 바로 불 (등유통). 터뜨린 사실은 cnk 로 알리므로 칸은 따로 보내지 않는다 */
function cnBurnAt(x,y,r,remote){
  var C=R.corn,a,b;
  for(b=Math.floor((y-r)/CN_CS);b<=Math.floor((y+r)/CN_CS);b++)for(a=Math.floor((x-r)/CN_CS);a<=Math.floor((x+r)/CN_CS);a++){
    var cx=(a+.5)*CN_CS,cy=(b+.5)*CN_CS;
    if(a<0||b<0||a>=C.nx||b>=C.ny||dist(cx,cy,x,y)>r+CN_CS*.5)continue;
    cnIgnite(b*C.nx+a,remote,true);
  }
}
function cnBlast(x,y,r){
  var C=R.corn,a,b,rr=Math.min(r*.6,120),hit=[];
  for(b=Math.floor((y-rr)/CN_CS);b<=Math.floor((y+rr)/CN_CS);b++)for(a=Math.floor((x-rr)/CN_CS);a<=Math.floor((x+rr)/CN_CS);a++){
    if(a<0||b<0||a>=C.nx||b>=C.ny||C.g[b*C.nx+a]!==1||dist((a+.5)*CN_CS,(b+.5)*CN_CS,x,y)>rr)continue;
    hit.push(b*C.nx+a)}
  for(a=0;a<hit.length;a++)cnIgnite(hit[a]);
}
/* 소이탄: 총알이 처음 닿은 작물 칸에 불 */
function cnBullet(b,sx,sy,ux,uy,len){
  if(b.cnDone)return;
  for(var t=0;t<=len;t+=16){var x=sx+ux*t,y=sy+uy*t;if(cnAt(x,y)===1&&dist(x,y,P.x,P.y)>70){b.cnDone=true;cnIgnite(cnIdx(x,y));return}}
}
function cnLight(c,remote){
  if(c.on)return;c.on=true;c.fuse=CN_CAN_FUSE;
  if(!remote){if(mpOn())mpEv({k:'cnk',i:c.cnk});toast('등유를 부었습니다 · '+CN_CAN_FUSE+'초 뒤 불이 붙습니다, 물러나세요!','#ff8a3a');sfxTick(300,.3,.1,'sawtooth')}
}
function cnPrompt(c){return c.on?(c.fuse>0?'곧 불이 붙습니다 · 물러나세요':'빈 등유통'):CN_CAN_HOLD+'초 유지 · 등유 붓고 불 붙이기'}
/* 순찰 중인 스캐브는 불 속으로 걸어 들어가지 않는다. 길이 없으면 null */
function cnAvoid(s,ang,step){
  var d=step+24;
  function bad(a){return cnAt(s.x+Math.cos(a)*d,s.y+Math.sin(a)*d)===2}
  if(cnAt(s.x,s.y)===2||!bad(ang))return ang;
  for(var k=1;k<=5;k++){if(!bad(ang+k*.5))return ang+k*.5;if(!bad(ang-k*.5))return ang-k*.5}
  return null;
}
function updCorn(dt){
  var C=R.corn,i,k;
  for(i=0;i<C.cans.length;i++){var c=C.cans[i];if(c.fuse>0){c.fuse-=dt;if(c.fuse<=0){c.fuse=0;
    cnBurnAt(c.x,c.y,CN_CAN_R,true);alertScavs(c.x,c.y,800);spark(c.x,c.y,'#ffb347',18);sfxTick(70,.5,.18,'square')}}}
  for(i=C.fire.length-1;i>=0;i--){var f=C.fire[i],age=R.clock-f.t;
    if(!f.sp&&age>=CN_SPREAD){f.sp=true;var a=f.k%C.nx;
      if(a>0)cnIgnite(f.k-1,true,true);if(a<C.nx-1)cnIgnite(f.k+1,true,true);cnIgnite(f.k-C.nx,true,true);cnIgnite(f.k+C.nx,true,true)}
    if(age>=CN_BURN){C.g[f.k]=3;C.fire.splice(i,1)}}
  var alive=state==='raid'&&!R.spec&&!P.downed;
  C.hurtT-=dt;
  if(C.hurtT<=0){C.hurtT=.5;
    for(k=0;k<scavs.length;k++){var s=scavs[k];if(s.dead||s.res||s.dummy||(R.mpAll&&window.MPG&&MPG.zFollow(s))||cnAt(s.x,s.y)!==2)continue;
      if(!(s.burn>0))addFloater(s.x,s.y-34,'화상','#ff8a3a');s.burn=BURN_T;if(!(s.burnT>0))s.burnT=0}
    if(alive&&cnAt(P.x,P.y)===2){burnMe(4);if(state!=='raid')return}
  }
  /* 작물 속에서 뛰거나 걸으면 잎이 흔들린다: 가까운 순찰 스캐브가 확인하러 온다 (C 살금걸음은 조용) */
  C.stepT-=dt;
  if(alive&&C.stepT<=0&&P.spd>40&&!P.sneak&&inCorn(P.x,P.y)){
    C.stepT=.6;sfxTick(1400,.08,.025,'triangle');
    var rad=P.sprint?CN_NOISE*1.5:CN_NOISE;
    for(k=0;k<scavs.length;k++){var w=scavs[k];if(w.dead||w.dummy||w.state==='combat'||w.stunT>0||(R.mpAll&&window.MPG&&MPG.zFollow(w))||dist(w.x,w.y,P.x,P.y)>rad)continue;
      w.state='search';w.lastKnown={x:P.x+rnd(-50,50),y:P.y+rnd(-50,50)};w.target=w.lastKnown;w.searchT=0}
  }
}
var cnTiles=null;
function cnMakeTiles(){
  cnTiles=[];
  for(var v=0;v<4;v++){var c=document.createElement('canvas');c.width=c.height=CN_CS+8;var g=c.getContext('2d');
    g.fillStyle='#3c4a22';g.fillRect(4,4,CN_CS,CN_CS);
    for(var i=0;i<6;i++){var x=10+((i*17+v*11)%30),y=10+((i*23+v*7)%30),a=(i*2.1+v)%TAU;
      g.strokeStyle=['#6f8c33','#88a53c','#55702a'][i%3];g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(x-Math.cos(a)*9,y-Math.sin(a)*9);g.quadraticCurveTo(x+4,y-4,x+Math.cos(a)*10,y+Math.sin(a)*10);g.stroke();
      if(i%3===0){g.fillStyle='#d9b84a';g.beginPath();g.arc(x,y,2.6,0,TAU);g.fill()}}
    cnTiles.push(c)}
}
function drawCornGround(now,vx,vy,vw,vh){
  var C=R.corn,x,y;if(!cnTiles)cnMakeTiles();
  var x0=Math.max(0,Math.floor(vx/CN_CS)),x1=Math.min(C.nx-1,Math.floor((vx+vw)/CN_CS)),y0=Math.max(0,Math.floor(vy/CN_CS)),y1=Math.min(C.ny-1,Math.floor((vy+vh)/CN_CS));
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){var g=C.g[y*C.nx+x];if(!g)continue;var px=x*CN_CS,py=y*CN_CS;
    if(g===1)ctx.drawImage(cnTiles[(x*7+y*13)&3],px-4,py-4);
    else{ctx.fillStyle=g===2?'#4a2414':'#26221e';ctx.fillRect(px,py,CN_CS,CN_CS);
      if(g===3){ctx.fillStyle='#3d3832';ctx.fillRect(px+9,py+11,5,12);ctx.fillRect(px+25,py+22,11,4)}}}
}
function cnFlame(x,y,w,h,col){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y-h);ctx.quadraticCurveTo(x+w,y-h*.3,x+w*.7,y);ctx.quadraticCurveTo(x,y+4,x-w*.7,y);ctx.quadraticCurveTo(x-w,y-h*.3,x,y-h);ctx.fill()}
/* 불꽃은 안개 위에도 보인다 */
function drawCornFire(now,vx,vy,vw,vh){
  var C=R.corn,i;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(i=0;i<C.fire.length;i++){var k=C.fire[i].k,x=(k%C.nx+.5)*CN_CS,y=(((k/C.nx)|0)+.5)*CN_CS;
    if(x<vx-40||x>vx+vw+40||y<vy-40||y>vy+vh+40)continue;
    var fl=Math.sin(now*9+k*1.7);
    ctx.fillStyle='rgba(255,90,20,.22)';ctx.beginPath();ctx.arc(x,y,21+fl*2,0,TAU);ctx.fill();
    cnFlame(x-8+fl*2,y+12,9,24+fl*6,'rgba(255,110,30,.6)');cnFlame(x+9-fl*2,y+14,8,19-fl*5,'rgba(255,150,40,.6)');cnFlame(x+fl*3,y+13,5,13+fl*3,'rgba(255,225,110,.7)')}
  ctx.restore();
}
function cnRustle(x,y,now,seed){
  var i,ox=Math.sin(now*3.1+seed)*7,oy=Math.cos(now*2.3+seed*2)*7;
  ctx.lineWidth=3;ctx.lineCap='round';ctx.strokeStyle='rgba(188,214,104,.9)';
  for(i=0;i<5;i++){var a=i/5*TAU+seed,sw=Math.sin(now*14+i*2+seed)*.5,px=x+ox+Math.cos(a)*11,py=y+oy+Math.sin(a)*11;
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(a+sw)*11,py+Math.sin(a+sw)*11);ctx.stroke()}
}
/* 시야 밖에서 작물 속을 움직이는 것은 흔들리는 잎으로만 보인다 (위치는 대략) */
function drawCornRustle(now){
  var C=R.corn,i;
  function moved(key,x,y){var p=C.prev[key];if(!p)p=C.prev[key]={x:x,y:y,t:-9};
    if(Math.abs(x-p.x)+Math.abs(y-p.y)>1.5){p.x=x;p.y=y;p.t=R.clock}
    return R.clock-p.t<.3}
  ctx.save();
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead||!inCorn(s.x,s.y))continue;
    if(moved('s'+i,s.x,s.y)&&dist(s.x,s.y,P.x,P.y)<CN_HEAR&&!canSee(s.x,s.y))cnRustle(s.x,s.y,now,i)}
  if(R.mpAll&&window.MPG){var L=MPG.alive();for(i=0;i<L.length;i++){var r=L[i];if(r.sn||!inCorn(r.x,r.y))continue;
    if(moved('p'+r.id,r.x,r.y)&&dist(r.x,r.y,P.x,P.y)<CN_HEAR&&!canSee(r.x,r.y))cnRustle(r.x,r.y,now,i+40)}}
  if(!R.spec&&!P.downed&&inCorn(P.x,P.y)&&P.spd>40&&!P.sneak)cnRustle(P.x,P.y,now,99);
  ctx.restore();
}
function cnDrawCan(c,now){
  ctx.fillStyle=c.on&&!(c.fuse>0)?'#55584f':'#b4472e';ctx.fillRect(c.x-12,c.y-14,24,28);ctx.strokeStyle='#2a1a12';ctx.lineWidth=2;ctx.strokeRect(c.x-12,c.y-14,24,28);
  ctx.fillStyle='#2a1a12';ctx.fillRect(c.x-6,c.y-19,12,5);
  if(c.fuse>0){ctx.strokeStyle='rgba(255,150,60,'+(.5+.5*Math.sin(now*12))+')';ctx.setLineDash([6,6]);ctx.beginPath();ctx.arc(c.x,c.y,CN_CAN_R+CN_CS/2,0,TAU);ctx.stroke();ctx.setLineDash([])}
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#e8a33a';ctx.fillText(c.on&&!(c.fuse>0)?'빈 통':'등유통',c.x,c.y-24);
}
function cnMiniStatic(c,k){
  var C=R.corn;c.fillStyle='rgba(120,150,55,.55)';
  for(var i=0;i<C.g.length;i++)if(C.g[i]===1)c.fillRect((i%C.nx)*CN_CS*k,((i/C.nx)|0)*CN_CS*k,CN_CS*k+.5,CN_CS*k+.5);
}
function cnMini(k){
  var C=R.corn,i;
  for(i=0;i<C.g.length;i++){var g=C.g[i];if(g<2)continue;mctx.fillStyle=g===2?'#ff7a2a':'#2a2620';mctx.fillRect((i%C.nx)*CN_CS*k,((i/C.nx)|0)*CN_CS*k,CN_CS*k+.5,CN_CS*k+.5)}
  C.cans.forEach(function(c){if(c.on)return;mctx.fillStyle='#e0533f';mctx.fillRect(c.x*k-2,c.y*k-2,4,4)});
}
