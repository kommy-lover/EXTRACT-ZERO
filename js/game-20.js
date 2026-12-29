'use strict';
/* ===== v472 옥수수 농장: 작물 속 시야 차단 · 흔들리는 잎 · 번지는 불 =====
   밭은 40px 칸 격자. 이동·총알은 막지 않고 시야만 가린다. 불은 붙은 시각만으로 번짐이 정해져
   멀티에서는 '어느 칸에 불이 붙었다'(cnf)·'등유통을 터뜨렸다'(cnk) 만 알리면 된다 */
var CN_CS=40,CN_IN=100,CN_PEN=34,CN_HEAR=560,CN_NOISE=230,CN_SPREAD=.7,CN_BURN=7,CN_CAN_HOLD=1.2,CN_CAN_FUSE=3,CN_CAN_R=75,CN_CANS=10;
function cnIdx(x,y){var C=R.corn,i=Math.floor(x/CN_CS),j=Math.floor(y/CN_CS);return i<0||j<0||i>=C.nx||j>=C.ny?-1:j*C.nx+i}
function cnAt(x,y){var k=cnIdx(x,y);return k<0?0:R.corn.g[k]}
function inCorn(x,y){return !!(R&&R.corn)&&cnAt(x,y)===1}
/* 수확기가 도는 길 (닫힌 고리). 건물·엄폐물보다 먼저 비워 둔다 */
function hvRoute(){
  var a=560,b=W-560,y1=Math.round(H*.2),y2=Math.round(H*.4),y3=Math.round(H*.6),y4=Math.round(H*.8),m=1000;
  return [[a,y1],[b,y1],[b,y2],[m,y2],[m,y3],[b,y3],[b,y4],[a,y4]];
}
function buildCornPre(){
  var R0=hvRoute();
  R0.forEach(function(p,i){var q=R0[(i+1)%R0.length],l=dist(p[0],p[1],q[0],q[1]),n=Math.ceil(l/100),k;
    for(k=0;k<n;k++)reserved.push({x:p[0]+(q[0]-p[0])*k/n,y:p[1]+(q[1]-p[1])*k/n,r:110})});
}
/* 시야 규칙: 밭 안에 있으면 CN_IN 까지만, 밖에서는 작물을 CN_PEN 만큼만 들여다본다 */
function cnCut(x1,y1,dx,dy,len){
  var t,st=10;
  if(cnDriving()&&x1===P.x&&y1===P.y)return len; /* 트랙터 위에서는 작물 너머가 보인다 */
  if(cnRig(x1+dx*len,y1+dy*len))return len; /* v476: 몰고 있는 트랙터는 작물 위로 솟아 있어 밖에서도 보인다 */
  if(cnAt(x1,y1)===1)return Math.min(len,CN_IN);
  var deep=0;
  for(t=st;t<len;t+=st)if(cnAt(x1+dx*t,y1+dy*t)===1){deep+=st;if(deep>=CN_PEN)return t}
  return len;
}
function cnRig(x,y){
  if(cnDriving()&&Math.abs(x-P.x)<2&&Math.abs(y-P.y)<2)return true;
  var L=R.corn.trc,i;if(L)for(i=0;i<L.length;i++){var t=L[i];if(t.rem>0&&!t.dead&&Math.abs(x-t.x)<TRC_R&&Math.abs(y-t.y)<TRC_R)return true}
  return false;
}
function buildCorn(){
  var nx=Math.ceil(W/CN_CS),ny=Math.ceil(H/CN_CS),C=R.corn={nx:nx,ny:ny,g:new Uint8Array(nx*ny),fire:[],cans:[],rect:[],callT:-99,stepT:0,hurtT:0,prev:{},tr:new Float32Array(nx*ny)},i,j,x,y;
  var cols=Math.max(1,Math.round((W-400)/520)),rows=Math.max(1,Math.round((H-400)/480)),bw=(W-400)/cols,bh=(H-400)/rows,gap=90;
  for(j=0;j<rows;j++)for(i=0;i<cols;i++)C.rect.push({x:200+i*bw+gap/2+rnd(-20,60),y:200+j*bh+gap/2+rnd(-20,60),w:bw-gap-rnd(0,70),h:bh-gap-rnd(0,70),v:Math.random()<.5});
  C.rect.forEach(function(z){
    for(y=Math.ceil(z.y/CN_CS);y<Math.floor((z.y+z.h)/CN_CS);y++)for(x=Math.ceil(z.x/CN_CS);x<Math.floor((z.x+z.w)/CN_CS);x++){
      var rc={x:x*CN_CS,y:y*CN_CS,w:CN_CS,h:CN_CS},cx=rc.x+CN_CS/2,cy=rc.y+CN_CS/2;
      if(blds.some(function(b){return rectsOverlap(rc,b,56)}))continue;
      if(solids.some(function(s){return rectsOverlap(rc,s,0)}))continue;
      if(spawns.some(function(s){return dist(s.x,s.y,cx,cy)<240}))continue;
      if(extracts.some(function(e){return dist(e.x,e.y,cx,cy)<150}))continue;
      if((cx<z.x+CN_CS||cx>z.x+z.w-CN_CS||cy<z.y+CN_CS||cy>z.y+z.h-CN_CS)&&Math.random()<.28)continue;
      C.g[y*nx+x]=z.v?5:1; /* 5 = 세로줄로 심은 밭 (buildCorn 끝에서 1 로) */
    }
  });
  C.row=new Uint8Array(nx*ny);
  for(i=0;i<C.g.length;i++)if(C.g[i]===5){C.g[i]=1;C.row[i]=1}
  /* 밭 속 빈터의 허수아비 */
  C.rect.forEach(function(z,n){if(n%3)return;
    var sx=Math.round(z.x+z.w/2+rnd(-60,60)),sy=Math.round(z.y+z.h/2+rnd(-50,50)),a,b;
    if(!pointFree(sx,sy,60)||conts.some(function(c){return dist(c.x,c.y,sx,sy)<70})||nearReserved({x:sx-20,y:sy-20,w:40,h:40},0))return;
    for(a=-1;a<=1;a++)for(b=-1;b<=1;b++){var k=cnIdx(sx+a*CN_CS,sy+b*CN_CS);if(k>=0)C.g[k]=0}
    solids.push({x:sx-9,y:sy-9,w:18,h:18,kind:'scare'})});
  /* 흙길의 건초 더미 · 버려진 트랙터 */
  var hay=0,ht=0;
  trcInit();
  while(hay<26&&ht++<900){
    var hz=pick(C.rect),hx=Math.round(hz.x+rnd(0,hz.w)),hy=Math.round(Math.random()<.5?hz.y-44:hz.y+hz.h+6);
    var o={x:hx,y:hy,w:40,h:40,kind:'hay'};
    if(nearReserved(o,20)||spawns.some(function(q){return dist(q.x,q.y,hx,hy)<260})||conts.some(function(c){return dist(c.x,c.y,hx,hy)<90})||solids.some(function(q){return rectsOverlap(o,q,60)})||blds.some(function(q){return rectsOverlap(o,q,60)}))continue;
    solids.push(o);hay++;
    for(var yy=o.y;yy<o.y+o.h+CN_CS;yy+=CN_CS)for(var xx=o.x;xx<o.x+o.w+CN_CS;xx+=CN_CS){var k2=cnIdx(Math.min(xx,o.x+o.w),Math.min(yy,o.y+o.h));if(k2>=0)C.g[k2]=0}
  }
  blds.forEach(function(b){b.col='#4a2a22'});
  floors.forEach(function(f){f.col='#5a3a2a'});
  hvInit();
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
  trcUpdate(dt);
  hvUpdate(dt);if(state!=='raid'&&!R.spec)return;
  cnTrample();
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
var cnTiles=null,HV_V=95,HV_L=170,HV_W=136,HV_STOP=20,HV_HOLD=1.2,HV_CD=12,HV_DMG=45,CN_TRAIL=5,CN_RISE=1.2; /* 밟힌 포기는 CN_TRAIL 초 뒤 다시 선다 (마지막 CN_RISE 초 동안 일어남) */
function cnPlant(g,x,y,v){
  g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.arc(x+4,y+5,12,0,TAU);g.fill();
  for(var i=0;i<6;i++){var a=i/6*TAU+v*.9+(i%2)*.35,l=17+((i*7+v*5)%8),ex=x+Math.cos(a)*l,ey=y+Math.sin(a)*l,mx=x+Math.cos(a)*l*.55,my=y+Math.sin(a)*l*.55,nx=-Math.sin(a)*5,ny=Math.cos(a)*5;
    g.fillStyle=['#5e8a2c','#79a636','#4c7326'][(i+v)%3];g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx+nx,my+ny,ex,ey);g.quadraticCurveTo(mx-nx,my-ny,x,y);g.fill();
    g.strokeStyle='rgba(220,235,150,.45)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx,my,ex,ey);g.stroke()}
  g.fillStyle='#e0bc4c';for(i=0;i<5;i++){var b=i/5*TAU+v;g.beginPath();g.ellipse(x+Math.cos(b)*4,y+Math.sin(b)*4,4,1.6,b,0,TAU);g.fill()}
  g.fillStyle='#f4dc7a';g.beginPath();g.arc(x,y,2.4,0,TAU);g.fill();
}
/* 타일 0~3 가로줄 · 4~7 세로줄 · 8 밟힌 자리(가로) · 9 밟힌 자리(세로) · 10 그루터기 */
function cnMakeTiles(){
  cnTiles=[];var S=CN_CS+24,o=12;
  function tile(){var c=document.createElement('canvas');c.width=c.height=S;cnTiles.push(c);return c.getContext('2d')}
  var v,d,g,i;
  for(d=0;d<2;d++)for(v=0;v<4;v++){g=tile();
    cnPlant(g,o+10+(d?v%2*3:0),o+(d?10:20)+(d?0:v%2*3-1),v);cnPlant(g,o+(d?20+v%2*3-1:30),o+(d?30:20-v%3),v+2)}
  for(d=0;d<2;d++){g=tile();g.save();g.translate(S/2,S/2);if(d)g.rotate(Math.PI/2);
    g.fillStyle='rgba(120,100,50,.55)';g.fillRect(-20,-20,40,40);g.lineCap='round';
    for(i=0;i<9;i++){var y=-18+i*4.5,x=-18+(i*13)%20;g.strokeStyle=['#a89a4e','#8d8a3c','#bfae62'][i%3];g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+18,y+((i%3)-1)*4);g.stroke()}
    g.restore()}
  g=tile();g.fillStyle='rgba(110,92,52,.5)';g.fillRect(o,o,CN_CS,CN_CS);
  for(i=0;i<8;i++){var px=o+6+(i%4)*9.5,py=o+10+(i>3?20:0);g.fillStyle='#a48c56';g.fillRect(px,py,4,4);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(px+2,py+4,4,2)}
}
function drawCornGround(now,vx,vy,vw,vh){
  var C=R.corn,x,y;if(!cnTiles)cnMakeTiles();
  var x0=Math.max(0,Math.floor(vx/CN_CS)-1),x1=Math.min(C.nx-1,Math.floor((vx+vw)/CN_CS)+1),y0=Math.max(0,Math.floor(vy/CN_CS)-1),y1=Math.min(C.ny-1,Math.floor((vy+vh)/CN_CS)+1);
  /* 흙 바닥을 먼저 깔고 포기를 겹쳐 그린다 */
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){var g=C.g[y*C.nx+x];if(!g)continue;
    ctx.fillStyle=g===2?'#4a2414':g===3?'#26221e':g===4?'#564628':'#2f3318';ctx.fillRect(x*CN_CS,y*CN_CS,CN_CS+.5,CN_CS+.5)}
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){var k=y*C.nx+x,q=C.g[k],px=x*CN_CS,py=y*CN_CS,r=C.row[k];if(!q||q===2)continue;
    if(q===3){ctx.fillStyle='#3d3832';ctx.fillRect(px+9,py+11,5,12);ctx.fillRect(px+25,py+22,11,4);continue}
    if(q===4){ctx.drawImage(cnTiles[10],px-12,py-12);continue}
    var sw=Math.sin(now*1.6+x*.55+y*.35)*1.8,tile=cnTiles[r*4+((x*7+y*13)&3)],age=C.tr[k]?R.clock-C.tr[k]:CN_TRAIL;
    if(age<CN_TRAIL){
      var u=clamp((age-(CN_TRAIL-CN_RISE))/CN_RISE,0,1);
      ctx.globalAlpha=1-u;ctx.drawImage(cnTiles[8+r],px-12,py-12);
      if(u>0){var sz=tile.width*(.55+.45*u);ctx.globalAlpha=u;ctx.drawImage(tile,px+CN_CS/2-sz/2,py+CN_CS/2-sz/2,sz,sz)}
      ctx.globalAlpha=1;continue}
    ctx.drawImage(tile,px-12+sw,py-12+sw*.4)}
}
/* 사람이 지나간 자리는 옥수수가 눕는다 (보이는 흔적) */
function cnTrample(){
  var C=R.corn,i;
  function mark(x,y){var k=cnIdx(x,y);if(k>=0&&C.g[k]===1)C.tr[k]=R.clock}
  if(!R.spec&&!P.downed&&P.spd>20&&!P.sneak)mark(P.x,P.y);
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(!s.dead&&s.spd>20)mark(s.x,s.y)}
  if(R.mpAll&&window.MPG){var L=MPG.alive();for(i=0;i<L.length;i++)if(!L[i].sn)mark(L[i].x,L[i].y)}
}
/* ===== 트랙터: 세워 둔 것을 E 로 타고 직접 몬다. 몰고 있는 동안에는 solids 에서 빠지고 R.corn.drive 에 번호가 들어간다 ===== */
var TRC_V=600,TRC_BACK=180,TRC_R=28,TRC_W=92,TRC_H=54,TRC_HOLD=.6,TRC_FIX=400,TRC_FIXD=70,TRC_COAST=220,TRC_HIT=80,TRC_SEEN=1.35,TRC_SPOT=2.5,TRC_EAR=750;
var TRC_HP=3000,TRC_CRASH=.6,TRC_RAM=60,TRC_HARV=120,TRC_BR=150,TRC_BD=150,TRC_PD=60;
function trcInit(){
  var C=R.corn;C.trc=[];C.drive=null;C.arm=false;C.sendT=0;C.noiseT=0;
  function tryAt(cx,cy){
    var o={x:Math.round(cx-TRC_W/2),y:Math.round(cy-TRC_H/2),w:TRC_W,h:TRC_H,kind:'tractor'};
    if(o.x<80||o.y<80||o.x+o.w>W-80||o.y+o.h>H-80||nearReserved(o,0)&&!spawns.some(function(q){return dist(q.x,q.y,cx,cy)<460})||
       solids.some(function(q){return rectsOverlap(o,q,44)})||blds.some(function(q){return rectsOverlap(o,q,50)})||
       conts.some(function(c){return dist(c.x,c.y,cx,cy)<110})||spawns.some(function(q){return dist(q.x,q.y,cx,cy)<150})||
       extracts.some(function(e){return dist(e.x,e.y,cx,cy)<170})||C.trc.some(function(t){return dist(t.x,t.y,cx,cy)<500}))return false;
    var t={i:C.trc.length,x:cx,y:cy,a:0,v:0,rect:o,rem:0,use:null,hits:{},roll:false,coast:false,sendT:0,hp:TRC_HP,dead:false,flash:0,crashT:-9};
    t.use={gen:true,trc:t.i,name:'트랙터',x:cx,y:cy+TRC_H/2+16,w:24,h:24,items:[],tier:0};
    o.mv=true;o.ti=t.i;C.trc.push(t);solids.push(o);conts.push(t.use);
    for(var yy=o.y-20;yy<=o.y+o.h+40;yy+=20)for(var xx=o.x-20;xx<=o.x+o.w+20;xx+=20){var k=cnIdx(xx,yy);if(k>=0)C.g[k]=0}
    return true;
  }
  /* 시작 지점마다 근처에 한 대, 그 밖에 밭 사이에 두 대 */
  spawns.forEach(function(s){for(var n=0;n<80;n++){var a=rnd(0,TAU),d=rnd(170,420);if(tryAt(Math.round(s.x+Math.cos(a)*d),Math.round(s.y+Math.sin(a)*d)))break}});
  var want=C.trc.length+2,n=0;
  while(C.trc.length<want&&n++<600){var z=pick(C.rect);tryAt(Math.round(z.x+rnd(0,z.w)),Math.round(z.y-45))}
}
function cnDriving(){return !!(R&&R.corn&&R.corn.drive!=null)}
function trcPark(t){
  var hor=Math.abs(Math.cos(t.a))>.7,w=hor?TRC_W:Math.abs(Math.sin(t.a))>.7?TRC_H:74,h=hor?TRC_H:Math.abs(Math.sin(t.a))>.7?TRC_W:74;
  t.rect.x=t.x-w/2;t.rect.y=t.y-h/2;t.rect.w=w;t.rect.h=h;t.v=0;
  if(solids.indexOf(t.rect)<0)solids.push(t.rect);
  if(t.dead)return; /* 잔해는 엄폐물로만 남는다 */
  if(conts.indexOf(t.use)<0)conts.push(t.use);
  /* 타는 자리: 벽에 막히지 않은 옆쪽 */
  var spots=[[0,h/2+16],[0,-h/2-16],[w/2+16,0],[-w/2-16,0]];
  for(var i=0;i<4;i++){t.use.x=t.x+spots[i][0];t.use.y=t.y+spots[i][1];if(pointFree(t.use.x,t.use.y,10))break}
}
function trcLeave(t){
  solids=solids.filter(function(q){return q!==t.rect});
  conts=conts.filter(function(c){return c!==t.use});if(R.near===t.use)R.near=null;
}
function trcSend(t,on,fix){if(mpOn())mpEv({k:'trc',i:t.i,x:Math.round(t.x),y:Math.round(t.y),a:Math.round(t.a*100)/100,h:Math.ceil(t.hp),on:on?1:0,r:t.roll?1:0,f:fix?1:0})}
function trcRecv(o){
  var t=R.corn&&R.corn.trc[o.i|0];if(!t||t.dead||!isFinite(+o.x)||!isFinite(+o.y))return;
  if(o.boom){if(R.corn.drive===t.i)return;t.x=+o.x;t.y=+o.y;trcExplode(t,true);return}
  if(R.corn.drive===t.i)return;
  t.x=+o.x;t.y=+o.y;t.a=+o.a||0;if(isFinite(+o.h))t.hp=Math.max(1,o.f?Math.min(TRC_HP,+o.h):Math.min(t.hp,+o.h));
  t.coast=!!o.r;
  if(o.on){if(!(t.rem>0))trcLeave(t);t.rem=2}else{t.rem=0;trcPark(t)}
}
function trcBoard(c){
  var C=R.corn,t=C.trc[c.trc];if(!t||t.dead||t.rem>0||C.drive!=null)return;
  trcLeave(t);C.drive=t.i;C.arm=false;if(!t.roll)t.v=0;t.roll=false;P.x=t.x;P.y=t.y;P.rel=null;P.heal=null;mouse.down=false;mouse.r=false;throwCharging=false;
  toast('트랙터 탑승 · WASD 운전 (반대쪽을 누르면 후진) · E 로 내리기 · 타는 동안에는 공격할 수 없습니다 · 차체 '+Math.ceil(t.hp)+'/'+TRC_HP+' (0이 되면 폭발)','#9ad77a');sfxTick(90,.5,.2,'sawtooth');
}
function trcExit(force){
  var C=R.corn,t=C.trc[C.drive];if(!t||(!force&&!C.arm))return;
  var v=t.v;C.drive=null;trcPark(t);P.x=t.use.x;P.y=t.use.y;
  if(Math.abs(v)>30){ /* v482: 달리다 내리면 트랙터는 그 속도로 계속 굴러간다. 진행 방향 옆으로 뛰어내린다 */
    t.v=v;t.roll=true;
    var off=TRC_H/2+P.r+14,px=-Math.sin(t.a)*off,py=Math.cos(t.a)*off,side=pointFree(t.x+px,t.y+py,P.r)?1:-1;
    if(pointFree(t.x+px*side,t.y+py*side,P.r)){P.x=t.x+px*side;P.y=t.y+py*side}
  }
  resolveEnt(P);P.spd=0;trcSend(t,t.roll);
}
/* 사람 없이 굴러가는 트랙터 (내린 사람의 기기가 계산) */
function trcRoll(t,dt){
  var C=R.corn,v=Math.sign(t.v)*Math.max(0,Math.abs(t.v)-TRC_COAST*dt),e={x:t.x,y:t.y,r:TRC_R},i;
  solids=solids.filter(function(q){return q!==t.rect});
  moveEnt(e,Math.cos(t.a)*v*dt,Math.sin(t.a)*v*dt);
  var hit=dist(e.x,e.y,t.x,t.y)<Math.abs(v)*dt*.4?Math.abs(v):0;
  t.x=e.x;t.y=e.y;trcPark(t);t.v=hit?0:v;
  for(var a=-28;a<=28;a+=28)for(var b=-28;b<=28;b+=28){var k=cnIdx(t.x+a,t.y+b);if(k>=0&&C.g[k]===1)C.tr[k]=R.clock}
  if(hit>90){shake=Math.max(shake,dist(t.x,t.y,P.x,P.y)<500?8:0);spark(t.x+Math.cos(t.a)*40,t.y+Math.sin(t.a)*40,'#d9c27a',10);trcDamage(t,Math.round(hit*TRC_CRASH),'충돌')}
  if(!t.dead&&Math.abs(v)>100)trcRam(t);
  if(!t.dead&&Math.abs(t.v)<20){t.v=0;t.roll=false;trcSend(t,false);return}
  if(t.dead){t.roll=false;return}
  t.sendT-=dt;if(t.sendT<=0){t.sendT=.15;trcSend(t,true)}
}
function trcRam(t){
  for(var i=0;i<scavs.length;i++){var s=scavs[i];
    if(s.dead||s.dummy||s.res||(R.mpAll&&window.MPG&&MPG.zFollow(s))||dist(s.x,s.y,t.x,t.y)>TRC_R+s.r+20||R.clock-(t.hits[i]||-9)<1)continue;
    t.hits[i]=R.clock;var an=Math.atan2(s.y-t.y,s.x-t.x);moveEnt(s,Math.cos(an)*55,Math.sin(an)*55);
    s.hp-=TRC_HIT;s.hpShow=2.5;addFloater(s.x,s.y-18,'트랙터 -'+TRC_HIT,'#9ad77a');spark(s.x,s.y,'#c9d65a',10);shake=8;sfxTick(80,.25,.2,'square');if(s.hp<=0)killScav(s);trcDamage(t,TRC_RAM,'충돌');if(t.dead)return}
}
/* 운전: 누른 방향으로 차머리를 돌리며 나아간다 */
function trcDrive(mx,my,dt){
  var C=R.corn,t=C.trc[C.drive],want=0,i;
  if(mx||my){
    var d=Math.atan2(my,mx),df=angDiff(d,t.a);
    if(df>2.5&&t.v<40){want=-TRC_BACK}
    else{t.a=angToward(t.a,d,dt*(1.6+1.6*clamp(Math.abs(t.v)/TRC_V,0,1)));want=df>1.9?60:TRC_V}
  }
  t.v+=clamp(want-t.v,-420*dt,(want<0?480:380)*dt);
  var e={x:t.x,y:t.y,r:TRC_R};moveEnt(e,Math.cos(t.a)*t.v*dt,Math.sin(t.a)*t.v*dt);
  var moved=dist(e.x,e.y,t.x,t.y),hitV=0;if(moved<Math.abs(t.v)*dt*.4){hitV=Math.abs(t.v);t.v*=.6} /* 벽에 박으면 멈춘다 */
  t.x=e.x;t.y=e.y;P.x=t.x;P.y=t.y;P.spd=Math.abs(t.v);
  if(hitV>90&&R.clock-t.crashT>.6){t.crashT=R.clock;shake=10;sfxTick(75,.3,.22,'square');spark(t.x+Math.cos(t.a)*40,t.y+Math.sin(t.a)*40,'#d9c27a',10);trcDamage(t,Math.round(hitV*TRC_CRASH),'충돌');if(t.dead)return}
  /* 옥수수를 눕힌다 (몇 초 뒤 다시 일어남) */
  if(Math.abs(t.v)>20)for(var a=-28;a<=28;a+=28)for(var b=-28;b<=28;b+=28){var k=cnIdx(t.x+a,t.y+b);if(k>=0&&C.g[k]===1)C.tr[k]=R.clock}
  if(Math.abs(t.v)>100){trcRam(t);if(t.dead)return}
  C.noiseT-=dt;if(C.noiseT<=0){C.noiseT=.8;sfxTick(55+Math.abs(t.v)*.12,.35,.08,'sawtooth');if(Math.abs(t.v)>30)alertScavs(t.x,t.y,TRC_EAR)}
  C.sendT-=dt;if(C.sendT<=0){C.sendT=.15;trcSend(t,true)}
}
/* v476: 차체 내구도. 0 이 되면 터지고 타고 있던 사람은 죽는다.
   몰고 있는 트랙터는 운전자 기기에서만, 세워 둔 트랙터는 각 기기가 계산한다 (터진 사실은 trc boom 으로 알림) */
function trcDamage(t,d,why){
  if(!t||t.dead||!(d>0)||t.rem>0)return;
  if(R.corn.drive===t.i&&admOn('god'))return;
  var was=t.hp;t.hp-=d;t.flash=.15;
  addFloater(t.x,t.y-38,(why||'차체')+' -'+Math.round(d),'#e8a33a');
  if(t.hp<=0){t.hp=0;trcExplode(t,false);return}
  if(R.corn.drive===t.i&&was>TRC_HP*.3&&t.hp<=TRC_HP*.3)toast('트랙터가 곧 터집니다! E 로 내리세요','#e0533f');
}
function trcExplode(t,remote){
  if(t.dead)return;
  var C=R.corn,driving=C.drive===t.i,x=t.x,y=t.y,i;
  t.dead=true;t.hp=0;t.rem=0;
  if(driving)C.drive=null;
  trcPark(t);conts=conts.filter(function(c){return c!==t.use});if(R.near===t.use)R.near=null;
  if(!remote&&mpOn())mpEv({k:'trc',i:t.i,x:Math.round(x),y:Math.round(y),boom:1});
  blasts.push({x:x,y:y,t:0,r:TRC_BR});spark(x,y,'#ffb347',30);spark(x,y,'#3f7a3a',14);sfxTick(50,.8,.3,'square');sfxTick(200,.25,.18,'sawtooth');
  shake=Math.min(14,shake+clamp(14-dist(x,y,P.x,P.y)/40,0,12));
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead||(R.mpAll&&window.MPG&&MPG.zFollow(s)))continue;
    var ds=dist(x,y,s.x,s.y);if(ds>=TRC_BR||(ds>50&&!los(x,y,s.x,s.y)))continue;
    var sd=Math.round(TRC_BD*(1-clamp((ds-40)/(TRC_BR-40),0,1)*.7));s.hp-=sd;s.hpShow=2.5;addFloater(s.x,s.y-18,'폭발 -'+sd,'#ffb347');if(s.hp<=0)killScav(s,remote?'r':undefined)}
  barrBlast(x,y,TRC_BR,TRC_BD);
  alertScavs(x,y,1700);
  if(state!=='raid'||R.spec)return;
  if(driving){toast('트랙터가 폭발했습니다','#e0533f');P.hp=0;endRaid('trc');return}
  var dp=dist(x,y,P.x,P.y);
  if(dp<TRC_BR&&(dp<50||los(x,y,P.x,P.y))){
    var pd=Math.round(TRC_PD*(1-clamp((dp-40)/(TRC_BR-40),0,1)*.7));P.hp-=pd;P.hurt=.7;P.hitT=.9;P.hitDir=Math.atan2(P.y-y,P.x-x)+Math.PI;
    addFloater(P.x,P.y-20,'폭발 -'+pd,'#ff8a3a');if(P.hp<=0){P.hp=0;endRaid('trc')}}
}
/* 세워 둔 트랙터에 총알·폭발이 닿으면 차체가 깎인다 */
function trcShot(i,b){var t=R.corn&&R.corn.trc[i];if(t)trcDamage(t,b.dmg,'차체')}
function trcBlast(x,y,r,dmg){
  var L=R.corn.trc,i;if(!L)return;
  for(i=0;i<L.length;i++){var t=L[i];if(t.dead||t.rem>0)continue;var d=dist(x,y,t.x,t.y);
    if(d<r+TRC_R)trcDamage(t,Math.round((dmg||60)*(1-clamp((d-TRC_R)/r,0,1)*.6)),'폭발')}
}
/* v484: 세워 둔 트랙터 옆에서 K 를 누르고 있으면 수리 (터진 잔해는 불가) */
function trcFixable(){
  if(!R||!R.corn||cnDriving()||P.downed||R.spec)return null;
  var L=R.corn.trc,best=null,bd=TRC_FIXD,i;
  for(i=0;i<L.length;i++){var t=L[i];if(t.dead||t.roll||t.rem>0||t.hp>=TRC_HP)continue;var d=trcEdge(t).d;if(d<bd){bd=d;best=t}}
  return best;
}
function trcRepair(dt){
  var C=R.corn,t=keys.KeyK?trcFixable():null;
  if(C.fix&&C.fix!==t){if(!C.fix.dead)trcSend(C.fix,false,true);C.fix=null}
  if(!t)return;
  C.fix=t;t.hp=Math.min(TRC_HP,t.hp+TRC_FIX*dt);
  C.fixT=(C.fixT||0)-dt;
  if(C.fixT<=0){C.fixT=.5;sfxTick(700,.05,.07,'square');spark(t.x+rnd(-30,30),t.y+rnd(-14,14),'#ffe9a0',5);trcSend(t,false,true)}
  if(t.hp>=TRC_HP){toast('트랙터 수리 완료','#9ad77a');trcSend(t,false,true);C.fix=null}
}
/* v485: 타는 지점을 차체 둘레에서 나와 가장 가까운 곳으로 옮긴다 → 앞뒤좌우 어디서든 E */
function trcEdge(t){
  var r=t.rect,x=clamp(P.x,r.x,r.x+r.w),y=clamp(P.y,r.y,r.y+r.h),d=dist(P.x,P.y,x,y);
  return {x:x,y:y,d:d};
}
function trcSides(){
  if(cnDriving())return;
  var L=R.corn.trc,i;
  for(i=0;i<L.length;i++){var t=L[i];if(t.dead||t.rem>0)continue;var e=trcEdge(t);
    if(e.d>0&&e.d<120){t.use.x=e.x+(P.x-e.x)/e.d*2;t.use.y=e.y+(P.y-e.y)/e.d*2}}
}
/* 남이 몰던 트랙터의 소식이 끊기면 그 자리에 세운다 */
function trcUpdate(dt){
  var C=R.corn;
  if(!keys.KeyE)C.arm=true;
  trcRepair(dt);
  trcSides();
  if(C.drive!=null&&(P.downed||R.spec))trcExit(true);
  C.trc.forEach(function(t){if(t.flash>0)t.flash-=dt;if(t.rem>0){t.rem-=dt;if(t.rem<=0){t.rem=0;trcPark(t)}}else if(t.roll&&!t.dead)trcRoll(t,dt);});
}
function trcDraw(x,y,a,driver,now,k){
  if(k==null)k=1;
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  ctx.fillStyle='#1c1c1a';ctx.fillRect(-46,-29,38,16);ctx.fillRect(-46,13,38,16);ctx.fillRect(20,-23,22,10);ctx.fillRect(20,13,22,10);
  ctx.fillStyle='#3f7a3a';ctx.fillRect(-36,-15,56,30);ctx.fillRect(14,-11,32,22);
  ctx.fillStyle='#24363f';ctx.fillRect(-30,-12,26,24);ctx.strokeStyle='#cfe0b8';ctx.lineWidth=2;ctx.strokeRect(-30,-12,26,24);
  ctx.fillStyle='#111';ctx.beginPath();ctx.arc(24,0,5,0,TAU);ctx.fill();
  ctx.fillStyle='#ffe9a0';ctx.fillRect(43,-9,4,5);ctx.fillRect(43,4,4,5);
  if(k<.75)trcDents(k);
  if(driver){ctx.fillStyle='#d8b894';ctx.beginPath();ctx.arc(-17,0,8,0,TAU);ctx.fill();ctx.strokeStyle='#222';ctx.lineWidth=2;ctx.stroke()}
  ctx.restore();
  if(k<.5)trcSmoke(x,y,a,now,k);
}
/* v483: 내구도 단계별 파손. 75% 아래 긁힘·전조등 · 50% 아래 깨진 유리·찌그러진 보닛·연기 · 25% 아래 뜯긴 바퀴덮개·불길 */
function trcDents(k){
  function poly(col,p){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();ctx.fill()}
  function line(col,w,p){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.stroke()}
  line('#b9c2a8',1.5,[-34,-13,-22,-7]);line('#b9c2a8',1.5,[6,9,19,14]);line('#8a5a2a',2,[18,-10,30,-4]);
  poly('#2b2b22',[2,-15,10,-15,6,-8]);
  ctx.fillStyle='#2a2a24';ctx.fillRect(43,4,4,5); /* 전조등 한쪽 깨짐 */
  if(k>=.5)return;
  line('#eef6ff',1,[-30,-8,-20,-2,-24,6,-12,11]);line('#eef6ff',1,[-20,-2,-8,-9]);line('#eef6ff',1,[-20,-2,-6,3]);
  poly('#35352c',[22,-11,40,-11,33,-3,45,1,30,6,24,-2]);
  poly('#1b1b17',[-12,15,0,15,-7,7]);ctx.fillStyle='#2a2a24';ctx.fillRect(43,-9,4,5);
  if(k>=.25)return;
  poly('#12110f',[18,-11,46,-11,46,11,30,9,20,2]); /* 뜯긴 보닛 · 드러난 엔진 */
  ctx.fillStyle='#5a5248';ctx.fillRect(26,-6,6,12);ctx.fillRect(36,-6,6,12);
  poly('#181612',[-36,-15,-14,-15,-22,-4,-36,-2]);
  ctx.fillStyle='#0b0b0a';ctx.fillRect(-52,17,20,10);ctx.fillRect(30,-30,18,8); /* 터진 타이어 · 떨어져 나온 바퀴 */
}
function trcSmoke(x,y,a,now,k){
  var ex=x+Math.cos(a)*30,ey=y+Math.sin(a)*30,n=k<.25?6:3,i;
  for(i=0;i<n;i++){var u=(now*.8+i/n)%1;ctx.fillStyle=(k<.25?'rgba(30,28,26,':'rgba(170,170,165,')+((1-u)*.55)+')';
    ctx.beginPath();ctx.arc(ex+Math.sin(now*2+i*2.4)*u*14,ey-u*(k<.25?70:44),5+u*(k<.25?16:10),0,TAU);ctx.fill()}
  if(k<.25){var fl=Math.sin(now*14);cnFlame(ex-5,ey+6,7,18+fl*4,'rgba(255,110,30,.85)');cnFlame(ex+6,ey+7,6,13-fl*4,'rgba(255,190,60,.85)')}
}
function trcBar(t){
  if(t.hp>=TRC_HP&&R.corn.drive!==t.i)return;
  var k=clamp(t.hp/TRC_HP,0,1);ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(t.x-32,t.y+36,64,7);
  ctx.fillStyle=k>.6?'#79b665':k>.3?'#e8a33a':'#e0533f';ctx.fillRect(t.x-31,t.y+37,62*k,5);
}
function trcWreck(t,now){
  ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.a);ctx.fillStyle='#161412';ctx.fillRect(-46,-29,38,16);ctx.fillRect(-46,13,38,16);
  ctx.fillStyle='#2e2a26';ctx.fillRect(-36,-15,56,30);ctx.fillRect(14,-11,32,22);ctx.fillStyle='#0d0c0b';ctx.fillRect(-30,-12,26,24);ctx.restore();
  ctx.fillStyle='rgba(60,60,60,.35)';for(var i=0;i<3;i++){var u=(now*.5+i/3)%1;ctx.beginPath();ctx.arc(t.x+Math.sin(now+i*2)*8,t.y-u*46,7+u*13,0,TAU);ctx.fill()}
}
function cnDrawDriving(now){
  var C=R.corn;
  C.trc.forEach(function(t){var mine=C.drive===t.i;if(mine||(t.rem>0&&canSee(t.x,t.y))){trcDraw(t.x,t.y,t.a,mine||!t.coast,now,t.hp/TRC_HP);if(mine)trcBar(t)}});
}
/* ===== 수확기: 정해진 길을 돌며 밭을 밀어 버린다. 위치는 (기준 거리, 기준 시각, 방향)으로 정해져 멀티에서도 같다 ===== */
function hvInit(){
  var C=R.corn,pts=hvRoute(),len=[],tot=0,i;
  for(i=0;i<pts.length;i++){var q=pts[(i+1)%pts.length],l=dist(pts[i][0],pts[i][1],q[0],q[1]);len.push(l);tot+=l}
  var H0=C.hv={pts:pts,len:len,tot:tot,s0:rnd(0,tot),t0:0,dir:1,cd:0,hit:0,warn:0,x:0,y:0,a:0};
  H0.rect={x:-999,y:-999,w:HV_L,h:HV_W,kind:'harv',mv:true};solids.push(H0.rect);
  H0.brake={gen:true,hvb:'stop',name:'수확기 브레이크',x:0,y:0,w:24,h:24,items:[],tier:0};
  H0.lever={gen:true,hvb:'rev',name:'수확기 조향 레버',x:0,y:0,w:24,h:24,items:[],tier:0};
  conts.push(H0.brake,H0.lever);
  hvPlace();
}
function hvStopped(){return R.clock<R.corn.hv.t0}
function hvPlace(){
  var h=R.corn.hv,s=(((h.s0+h.dir*HV_V*Math.max(0,R.clock-h.t0))%h.tot)+h.tot)%h.tot,i=0;
  while(s>h.len[i]&&i<h.len.length-1){s-=h.len[i];i++}
  var p=h.pts[i],q=h.pts[(i+1)%h.pts.length],f=s/h.len[i];
  h.x=p[0]+(q[0]-p[0])*f;h.y=p[1]+(q[1]-p[1])*f;
  h.a=Math.atan2((q[1]-p[1])*h.dir,(q[0]-p[0])*h.dir);
  var hor=Math.abs(Math.cos(h.a))>.5,w=hor?HV_L:HV_W,ht=hor?HV_W:HV_L,r=h.rect;
  r.w=w;r.h=ht;r.x=h.x-w/2;r.y=h.y-ht/2;
  var c=Math.cos(h.a),n=Math.sin(h.a),off=HV_W/2+14;
  h.brake.x=h.x-n*off;h.brake.y=h.y+c*off;h.lever.x=h.x+n*off;h.lever.y=h.y-c*off;
}
function hvApply(s0,t0,dir){var h=R.corn.hv;h.s0=s0;h.t0=t0;h.dir=dir;h.cd=HV_CD;hvPlace()}
function hvUse(c){
  var h=R.corn.hv;if(h.cd>0){toast('수확기 조작 대기 · '+Math.ceil(h.cd)+'초','#e8a33a');return}
  var cur=h.s0+h.dir*HV_V*Math.max(0,R.clock-h.t0),t0=c.hvb==='stop'?R.clock+HV_STOP:Math.max(R.clock,h.t0),dir=c.hvb==='rev'?-h.dir:h.dir;
  cur=((cur%h.tot)+h.tot)%h.tot;
  hvApply(cur,t0,dir);
  if(mpOn())mpEv({k:'hv',s:Math.round(cur),t:Math.round(t0*100)/100,d:dir});
  toast(c.hvb==='stop'?'수확기 정지 · '+HV_STOP+'초':'수확기 방향을 돌렸습니다','#e8c14a');sfxTick(180,.3,.14,'square');
}
function hvPrompt(c){
  var h=R.corn.hv;return h.cd>0?'수확기 조작 대기 · '+Math.ceil(h.cd)+'초':HV_HOLD+'초 유지 · '+(c.hvb==='stop'?HV_STOP+'초 세우기':'방향 돌리기');
}
function hvUpdate(dt){
  var C=R.corn,h=C.hv,i,k;
  if(h.cd>0)h.cd=Math.max(0,h.cd-dt);if(h.hit>0)h.hit-=dt;
  hvPlace();
  var c=Math.cos(h.a),n=Math.sin(h.a),moving=!hvStopped();
  /* 앞에 달린 예취부가 지나간 칸은 그루터기 */
  for(var f=HV_L/2-30;f<=HV_L/2+30;f+=20)for(var l=-HV_W/2-12;l<=HV_W/2+12;l+=20){
    k=cnIdx(h.x+c*f-n*l,h.y+n*f+c*l);if(k>=0&&C.g[k]===1)C.g[k]=4}
  var near=dist(P.x,P.y,h.x,h.y);
  /* 서 있어도 차체에 겹치지 않게 밀어낸다 */
  if(near<200&&state==='raid'&&!R.spec)resolveEnt(P);
  if(!moving)return;
  h.warn-=dt;if(h.warn<=0){h.warn=.45;if(near<800){sfxTick(62,.4,clamp(.16-near/6500,.02,.16),'sawtooth');if(near<300)shake=Math.max(shake,2)}}
  var front=function(e){if(e===P&&cnDriving())e={x:P.x,y:P.y,r:TRC_R};var dx=e.x-h.x,dy=e.y-h.y,fw=dx*c+dy*n,sd=-dx*n+dy*c;return fw>HV_L/2-10&&fw<HV_L/2+e.r+26&&Math.abs(sd)<HV_W/2+e.r};
  for(i=0;i<scavs.length;i++){var s=scavs[i];if(s.dead||s.dummy||s.res||(R.mpAll&&window.MPG&&MPG.zFollow(s)))continue;
    var dx=s.x-h.x,dy=s.y-h.y,fw=dx*c+dy*n,sd=-dx*n+dy*c;
    /* 전투 중이 아니면 엔진 소리를 듣고 비킨다 */
    if(s.state!=='combat'&&fw>0&&fw<380&&Math.abs(sd)<HV_W/2+40){var side=sd<0?-1:1;moveEnt(s,-n*side*150*dt,c*side*150*dt)}
    if(front(s)){spark(s.x,s.y,'#c9d65a',14);addFloater(s.x,s.y-18,'수확기','#ff8a3a');killScav(s,'env')}}
  if(state==='raid'&&!R.spec&&!P.downed&&h.hit<=0&&front(P)&&!admOn('god')){
    h.hit=1;var sd2=-(P.x-h.x)*n+(P.y-h.y)*c,sg=sd2<0?-1:1;
    if(cnDriving()){var tt=R.corn.trc[R.corn.drive];moveEnt(tt,-n*sg*90,c*sg*90);P.x=tt.x;P.y=tt.y;shake=14;trcDamage(tt,TRC_HARV,'수확기');return}
    moveEnt(P,-n*sg*90,c*sg*90);P.hp-=HV_DMG;P.hurt=.7;shake=14;addFloater(P.x,P.y-20,'수확기 -'+HV_DMG,'#ff8a3a');sfxTick(80,.4,.25,'sawtooth');
    if(P.hp<=0){P.hp=0;endRaid('harv')}
  }
}
function hvDraw(r,now){
  var h=R.corn.hv,i,moving=!hvStopped();
  ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.a);
  var L=HV_L,Wd=HV_W;
  ctx.fillStyle='#1c1c1a';[[18,-Wd/2,44,24],[18,Wd/2-24,44,24],[-L/2+6,-Wd/2+10,30,16],[-L/2+6,Wd/2-26,30,16]].forEach(function(q){ctx.fillRect(q[0],q[1],q[2],q[3])});
  ctx.fillStyle='#b83a26';ctx.fillRect(-L/2,-Wd/2+22,L-40,Wd-44);
  ctx.fillStyle='#8c2a1c';ctx.fillRect(-L/2+10,-Wd/2+32,52,Wd-64);
  ctx.fillStyle='#d9b24a';ctx.fillRect(-L/2+16,-Wd/2+38,40,Wd-76); /* 곡물통 */
  ctx.fillStyle='#24363f';ctx.fillRect(8,-24,34,48);ctx.strokeStyle='#e8e2cf';ctx.lineWidth=3;ctx.strokeRect(8,-24,34,48);
  /* 예취부: 도는 날 */
  ctx.fillStyle='#d2a22c';ctx.fillRect(L/2-40,-Wd/2,40,Wd);
  ctx.strokeStyle='#4a3a10';ctx.lineWidth=5;var ph=moving?(now*60)%18:0;
  ctx.beginPath();for(i=-Wd/2+ph;i<Wd/2;i+=18){ctx.moveTo(L/2-36,i);ctx.lineTo(L/2-6,i)}ctx.stroke();
  ctx.fillStyle='#c9ced3';for(i=-Wd/2+6;i<Wd/2;i+=22){ctx.beginPath();ctx.moveTo(L/2,i-6);ctx.lineTo(L/2+16,i);ctx.lineTo(L/2,i+6);ctx.fill()}
  ctx.fillStyle=moving&&(now*4|0)%2?'#ffb02a':'#7a5a1a';ctx.beginPath();ctx.arc(-6,0,7,0,TAU);ctx.fill();
  ctx.restore();
}
function hvDrawCtl(c,now){
  ctx.fillStyle=c.hvb==='stop'?'#e0533f':'#e8c14a';ctx.beginPath();ctx.arc(c.x,c.y,9,0,TAU);ctx.fill();ctx.strokeStyle='#1a1a18';ctx.lineWidth=3;ctx.stroke();
  ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffe9b0';ctx.fillText(c.hvb==='stop'?'브레이크':'조향',c.x,c.y-14);
}
function cnDrawSolid(r,now){
  var x=r.x+r.w/2,y=r.y+r.h/2,i;
  if(r.kind==='harv'){hvDraw(r,now);return}
  if(r.kind==='hay'){ctx.fillStyle='#c9a24a';ctx.beginPath();ctx.arc(x,y,r.w/2+2,0,TAU);ctx.fill();ctx.strokeStyle='#8a6a26';ctx.lineWidth=2;
    for(i=6;i<r.w/2;i+=6){ctx.beginPath();ctx.arc(x,y,i,i*.4,i*.4+5);ctx.stroke()}return}
  if(r.kind==='scare'){ctx.strokeStyle='#6a4a2a';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x-28,y);ctx.lineTo(x+28,y);ctx.stroke();
    ctx.fillStyle='#4a5a7a';ctx.fillRect(x-14,y-8,28,16);ctx.strokeStyle='#e0bc4c';ctx.lineWidth=2;ctx.beginPath();for(i=-1;i<=1;i++){ctx.moveTo(x-28,y);ctx.lineTo(x-37,y+i*7);ctx.moveTo(x+28,y);ctx.lineTo(x+37,y+i*7)}ctx.stroke();
    ctx.fillStyle='#d9a84a';ctx.beginPath();ctx.arc(x,y,15,0,TAU);ctx.fill();ctx.fillStyle='#8a5a2a';ctx.beginPath();ctx.arc(x,y,8,0,TAU);ctx.fill();return}
  var t=R.corn.trc[r.ti];if(t&&t.dead){trcWreck(t,now);return}
  if(t){trcDraw(t.x,t.y,t.a,false,now,t.hp/TRC_HP);trcBar(t);
    if(trcFixable()===t){ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffe9a0';ctx.fillText((TI.on?'🔧':'K')+' 누르고 있으면 수리 · '+Math.floor(t.hp)+'/'+TRC_HP,t.x,t.y+58)}
    if(dist(P.x,P.y,t.x,t.y)<220){ctx.font='700 11px "Noto Sans KR",sans-serif';ctx.textAlign='center';ctx.fillStyle='#cfe8a8';ctx.fillText('트랙터',t.x,t.y-r.h/2-8)}}
}
function hvMini(k){
  var h=R.corn.hv,hor=Math.abs(Math.cos(h.a))>.5;
  mctx.fillStyle=hvStopped()?'#aaa':'#ff4a2a';mctx.fillRect(h.x*k-(hor?5:3),h.y*k-(hor?3:5),hor?10:6,hor?6:10);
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
  for(i=0;i<C.g.length;i++){var g=C.g[i];if(g<2)continue;mctx.fillStyle=g===2?'#ff7a2a':g===4?'#6a5630':'#2a2620';mctx.fillRect((i%C.nx)*CN_CS*k,((i/C.nx)|0)*CN_CS*k,CN_CS*k+.5,CN_CS*k+.5)}
  hvMini(k);
  C.trc.forEach(function(t){if(t.dead)return;mctx.fillStyle='#9ad77a';mctx.fillRect(t.x*k-3,t.y*k-2,6,4)});
  C.cans.forEach(function(c){if(c.on)return;mctx.fillStyle='#e0533f';mctx.fillRect(c.x*k-2,c.y*k-2,4,4)});
}
