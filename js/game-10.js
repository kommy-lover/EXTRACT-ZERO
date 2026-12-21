'use strict';
/* ===== v362 카지노 도박 화면 (슬롯머신 · 룰렛) =====
   기계 앞에서 E 를 누르면 전체 화면 도박판이 열린다. 세계는 멈추지 않는다(레이드 시간 흐름 · 경비 순찰 계속).
   피격·경보가 나면 도박판이 강제로 닫히고 진행 중인 판은 즉시 정산된다.
   슬롯: 릴이 하나씩 멈추고, 앞 두 릴이 같으면 '리치' (마지막 릴이 느리게 기어감 · 심장 박동 · 붉은 비네팅). 당첨 뒤 더블 업.
   룰렛: 유럽식 37칸 · 여러 칸에 동시에 칩 · 공이 돌다 튕기며 떨어진다. */
var CG={open:false,kind:'',m:null,el:null,cv:null,g:null,raf:0,last:0,hp0:0,hot0:false,fx:[],shake:0,flash:0,tens:0,ban:null,sl:null,rl:null,cnt:0,hb:0,bet:10000,allin:false,info:'',chips:'',rhist:[],tk:0};
var CG_W=640,CG_H=400,CG_BETS=[5000,10000,50000,100000,500000];
var CG_SYM=['🍒','🍋','🔔','⭐','💎','7'];
var RL_ORDER=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
var RL_RED={1:1,3:1,5:1,7:1,9:1,12:1,14:1,16:1,18:1,19:1,21:1,23:1,25:1,27:1,30:1,32:1,34:1,36:1};
var CG_FONT='"Pretendard","Noto Sans KR","Malgun Gothic",sans-serif';
function cgS(f,l,v,t,d){if(d)setTimeout(function(){sfxTick(f,l,v,t)},d*1000);else sfxTick(f,l,v,t)}
function cgMod(a,n){return ((a%n)+n)%n}
function cgEsc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function cgRR(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
/* ---------- DOM ---------- */
function cgDom(){
  if(CG.el)return;
  var d=document.createElement('div');d.id='casUI';d.className='cas';d.hidden=true;
  d.innerHTML='<div class="casBar"><b id="casTitle"></b><span id="casInfo"></span><span id="casChips"></span><button type="button" id="casX" class="btn sm">나가기 · Esc</button></div>'+
    '<div class="casMain"><canvas id="casCv" width="'+CG_W+'" height="'+CG_H+'"></canvas><div id="casCtl"></div></div>';
  document.body.appendChild(d);CG.el=d;CG.cv=d.querySelector('#casCv');CG.g=CG.cv.getContext('2d');
  d.querySelector('#casX').addEventListener('click',function(){casClose(false)});
  d.addEventListener('click',function(e){var b=e.target.closest?e.target.closest('[data-cg]'):null;if(!b||b.disabled)return;cgAct(b.getAttribute('data-cg'),b.getAttribute('data-v'))});
  d.addEventListener('contextmenu',function(e){e.preventDefault()});
  /* 도박판이 열려 있는 동안 게임 단축키를 모두 막는다 (캡처 단계) */
  window.addEventListener('keydown',function(e){
    if(!CG.open)return;
    e.stopPropagation();
    if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.code)>=0)e.preventDefault();
    if(e.code==='Escape'){casClose(false);return}
    if(e.repeat)return;
    if(e.code==='Space'||e.code==='Enter'){
      if(CG.kind==='sl'){var S=CG.sl;if(S.pend>0&&S.dbl.stage==='none')cgAct('collect');else cgAct('spin')}
      else cgAct('rspin');
    }
  },true);
}
function casReset(){CG.open=false;if(CG.raf)cancelAnimationFrame(CG.raf);CG.raf=0;if(CG.el)CG.el.hidden=true}
/* ---------- 열기 / 닫기 ---------- */
function casOpen(c){
  if(CG.open||!R||!R.casino)return;
  cgDom();
  for(var k in keys)keys[k]=false;mouse.down=false;mouse.r=false;R.gc=0;
  CG.open=true;CG.m=c;CG.kind=c.rl?'rl':'sl';CG.hp0=P.hp;CG.hot0=R.casino.hot;CG.fx=[];CG.shake=0;CG.flash=0;CG.tens=0;CG.ban=null;CG.cnt=0;CG.hb=0;CG.info='';CG.chips='';
  if(CG.kind==='sl')cgSlInit();else cgRlInit();
  var w=Math.floor(R.wallet);if(CG.bet>w||CG.allin)CG.bet=Math.max(0,Math.min(w,CG.allin?w:CG.bet));
  $('casTitle').textContent=c.rl?'🎡 룰렛 테이블':'🎰 슬롯머신 · LUCKY 777';
  CG.el.classList.remove('win','allin');CG.el.setAttribute('data-k',CG.kind);CG.el.hidden=false;
  cgCtl();CG.last=performance.now();CG.raf=requestAnimationFrame(cgLoop);
  cgS(520,.08,.06,'triangle');cgS(780,.1,.06,'triangle',.08);
}
function casClose(forced,why){
  if(!CG.open)return;
  var m=CG.m;
  if(CG.kind==='sl'){
    var S=CG.sl;
    if(S.phase==='spin'&&!S.settled){S.settled=true;if(S.out.mul>0)R.wallet+=S.bet*S.out.mul}
    if(S.dbl.stage==='flip'){if(S.dbl.win)S.pend*=2;else S.pend=0}
    if(S.pend>0){R.wallet+=S.pend;S.pend=0}
  }else{
    var L=CG.rl;
    if(L.phase==='spin'&&!L.settled)cgRlSettle(true);
  }
  CG.open=false;if(CG.raf)cancelAnimationFrame(CG.raf);CG.raf=0;CG.el.hidden=true;
  if(m)m.cd=.4;
  if(forced)toast(why?why+' · 도박을 중단합니다 (진행 중이던 판은 정산됨)':'도박을 중단합니다','#e0533f');
}
/* 매 프레임(게임 update)에서 호출: 피격·경보·쓰러짐이면 도박판을 닫는다 */
function casGuard(){
  if(!CG.open)return;
  if(P.hp>CG.hp0)CG.hp0=P.hp;
  if(P.downed||P.hp<CG.hp0-.5){casClose(true,'피격');return}
  if(R.casino.hot&&!CG.hot0){casClose(true,'경보');return}
}
/* ---------- 컨트롤 (DOM) ---------- */
function cgBetRow(dis){
  var w=Math.floor(R.wallet),h='<div class="cgRow"><span class="cgLb">베팅</span>';
  CG_BETS.forEach(function(v){h+='<button type="button" class="cgb'+(!CG.allin&&CG.bet===v?' on':'')+'" data-cg="bet" data-v="'+v+'"'+((dis||v>w)?' disabled':'')+'>'+(v>=10000?(v/10000)+'만':(v/1000)+'천')+'</button>'});
  h+='<button type="button" class="cgb allin'+(CG.allin?' on':'')+'" data-cg="bet" data-v="all"'+((dis||w<=0)?' disabled':'')+'>ALL-IN</button></div>';
  return h;
}
function cgCtl(){
  var el=CG.el.querySelector('#casCtl'),h='';
  if(CG.kind==='sl'){
    var S=CG.sl,busy=S.phase==='spin',D=S.dbl;
    if(D.stage==='pick'){
      h+='<div class="cgMsg">카드 색을 맞히면 <b>×2</b>, 틀리면 전부 잃습니다<br>현재 ₩'+fmt(S.pend)+' → ₩'+fmt(S.pend*2)+'</div><div class="cgRow"><button type="button" class="cgBig red" data-cg="pick" data-v="red">♥♦ 빨강</button><button type="button" class="cgBig blk" data-cg="pick" data-v="blk">♠♣ 검정</button></div>';
    }else if(D.stage==='flip'){
      h+='<div class="cgMsg">…카드를 뒤집는 중…</div>';
    }else if(S.pend>0){
      h+='<div class="cgMsg">당첨금 <b>₩'+fmt(S.pend)+'</b>'+(D.n?' · 더블 업 '+D.n+'회 성공':'')+'</div><div class="cgRow"><button type="button" class="cgBig" data-cg="collect">수령 (Space)</button><button type="button" class="cgBig dbl" data-cg="dbl"'+(D.n>=3?' disabled':'')+'>더블 업 ×2 · 48%</button></div>';
    }else{
      h+=cgBetRow(busy)+'<div class="cgRow"><button type="button" class="cgBig spin" data-cg="spin"'+(busy||Math.floor(R.wallet)<=0?' disabled':'')+'>'+(busy?'…':'SPIN (Space)')+'</button></div>';
    }
    h+='<div class="cgPay"><b>배당</b> 7 7 7 ×15 · 💎💎💎 ×4 · 같은 그림 3개 ×2 · 첫 릴 🍒 = 본전<br>앞 두 릴이 같으면 <b>리치</b> — 마지막 릴이 느리게 돕니다. 당첨 후 더블 업 최대 3번</div>';
  }else{
    var L=CG.rl,spin=L.phase==='spin',tot=cgRlTotal();
    h+='<div class="cgRow"><span class="cgLb">칩</span>';
    CG_BETS.forEach(function(v){h+='<button type="button" class="cgb'+(L.chip===v?' on':'')+'" data-cg="chip" data-v="'+v+'">'+(v>=10000?(v/10000)+'만':(v/1000)+'천')+'</button>'});
    h+='</div>';
    h+=cgRlTable(spin);
    h+='<div class="cgRow"><span class="cgLb">총 ₩'+fmt(tot)+'</span><button type="button" class="cgb" data-cg="rundo"'+((spin||!L.stack.length)?' disabled':'')+'>되돌리기</button><button type="button" class="cgb" data-cg="rclear"'+((spin||!L.stack.length)?' disabled':'')+'>비우기</button><button type="button" class="cgb" data-cg="rrebet"'+((spin||!L.last)?' disabled':'')+'>다시 걸기</button></div>';
    h+='<div class="cgRow"><button type="button" class="cgBig spin" data-cg="rspin"'+((spin||tot<=0)?' disabled':'')+'>'+(spin?'…공이 돕니다…':'SPIN (Space)')+'</button></div>';
    h+='<div class="cgPay"><b>배당</b> 숫자 ×36 · 열/줄 ×3 · 빨강·검정·홀·짝·1-18·19-36 ×2 · 0 은 숫자에만 적중</div>';
  }
  el.innerHTML=h;
  CG.el.classList.toggle('allin',CG.kind==='sl'&&CG.allin&&CG.sl.phase==='spin');
}
function cgAct(a,v){
  if(!CG.open)return;
  if(a==='bet'){
    var S0=CG.sl;if(CG.kind!=='sl'||S0.phase==='spin')return;
    if(v==='all'){CG.allin=true;CG.bet=Math.floor(R.wallet);cgS(110,.25,.12,'sawtooth');cgS(90,.3,.1,'sine',.1)}
    else{CG.allin=false;CG.bet=Math.min(+v,Math.floor(R.wallet));cgS(700,.04,.05,'triangle')}
    cgCtl();return;
  }
  if(a==='spin')cgSpin();
  else if(a==='collect')cgCollect();
  else if(a==='dbl')cgDblStart();
  else if(a==='pick')cgDblPick(v);
  else if(a==='chip'){CG.rl.chip=+v;cgS(700,.04,.05,'triangle');cgCtl()}
  else if(a==='rbet')cgRlBet(v);
  else if(a==='rundo')cgRlUndo();
  else if(a==='rclear'){var L=CG.rl;if(L.phase!=='spin'){L.bets={};L.stack=[];cgCtl()}}
  else if(a==='rrebet')cgRlRebet();
  else if(a==='rspin')cgRlSpin();
}
/* ---------- 효과 ---------- */
function cgCoins(n,fountain){
  for(var i=0;i<n&&CG.fx.length<520;i++){
    var f=fountain&&Math.random()<.6;
    CG.fx.push({kind:'coin',x:f?rnd(250,390):rnd(10,CG_W-10),y:f?320:rnd(-80,-10),vx:f?rnd(-220,220):rnd(-60,60),vy:f?rnd(-720,-380):rnd(0,140),g:900,r:rnd(7,12),rot:rnd(0,TAU),vr:rnd(-9,9),t:0,life:5.5})
  }
}
function cgConfetti(n){
  var cols=['#f0c040','#e0533f','#6fe3ff','#79e08a','#ff8ad8','#ffffff'];
  for(var i=0;i<n&&CG.fx.length<520;i++)CG.fx.push({kind:'conf',x:rnd(0,CG_W),y:rnd(-120,-10),vx:rnd(-80,80),vy:rnd(60,200),g:140,r:rnd(4,8),rot:rnd(0,TAU),vr:rnd(-8,8),t:0,life:5,col:pick(cols)});
}
function cgBurst(x,y,col,n){
  for(var i=0;i<n;i++){var a=rnd(0,TAU),s=rnd(80,320);CG.fx.push({kind:'spk',x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:260,r:rnd(2,4),rot:0,vr:0,t:0,life:rnd(.7,1.3),col:col})}
}
function cgFxUp(dt){
  for(var i=CG.fx.length-1;i>=0;i--){
    var p=CG.fx[i];p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;p.t+=dt;
    if(p.kind==='coin'&&p.y>CG_H-14&&p.vy>0){p.y=CG_H-14;p.vy*=-.42;p.vx*=.7;if(Math.abs(p.vy)<70){p.vy=0;p.g=0;p.vx=0;p.vr=0}}
    if(p.t>p.life||p.y>CG_H+60)CG.fx.splice(i,1);
  }
}
function cgFxDraw(g){
  for(var i=0;i<CG.fx.length;i++){
    var p=CG.fx[i];
    if(p.kind==='coin'){
      var w=Math.max(1.5,Math.abs(Math.cos(p.rot))*p.r);
      g.fillStyle='#c8961e';g.beginPath();g.ellipse(p.x,p.y,w,p.r,0,0,TAU);g.fill();
      g.fillStyle='#f6d35a';g.beginPath();g.ellipse(p.x,p.y,Math.max(1,w*.72),p.r*.72,0,0,TAU);g.fill();
    }else if(p.kind==='conf'){
      g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.fillStyle=p.col;g.fillRect(-p.r,-p.r*.4,p.r*2,p.r*.8);g.restore();
    }else{
      g.globalAlpha=Math.max(0,1-p.t/p.life);g.fillStyle=p.col;g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.fill();g.globalAlpha=1;
    }
  }
}
/* 당첨 연출: 배수에 따라 코인·화면 번쩍임·흔들림·팡파레·월드 스파크 */
function cgWinFx(win,bet){
  var ratio=win/Math.max(1,bet),tier=ratio>=12?4:ratio>=4?3:ratio>=2?2:1;
  var txt=tier===4?'JACKPOT!':tier===3?'BIG WIN!':tier===2?'WIN!':'소소한 당첨',col=tier===4?'#ffd84a':tier===3?'#79e08a':tier===2?'#f0c040':'#e8a33a';
  CG.ban={txt:txt,amt:win,col:col,tier:tier,t:0,life:0};CG.cnt=0;
  cgCoins([0,18,50,110,260][tier],tier>=3);
  if(tier>=3)cgConfetti(tier===4?160:60);
  CG.flash=[0,0,.25,.55,.9][tier];CG.shake=[0,0,2,5,9][tier];
  CG.el.classList.add('win');setTimeout(function(){if(CG.el)CG.el.classList.remove('win')},[0,500,900,1500,2600][tier]);
  var f={1:[660,880],2:[523,659,784,1047],3:[523,659,784,1047,1319,1568],4:[392,523,659,784,1047,1319,1568,2093,1568,2093]}[tier];
  f.forEach(function(n,i){cgS(n,.22,.1,'triangle',i*.09);if(tier>=3)cgS(n*2,.12,.04,'square',i*.09+.02)});
  for(var i=0;i<[0,4,10,20,40][tier];i++)cgS(1500+Math.random()*1400,.05,.05,'square',.3+Math.random()*(tier*.5));
  if(tier===4)[[160,120],[480,100],[320,70],[560,170],[90,180]].forEach(function(p,i){setTimeout(function(){cgBurst(p[0],p[1],pick(['#ffd84a','#ff8ad8','#6fe3ff','#79e08a']),40);cgS(300+i*60,.2,.08,'sawtooth')},i*260)});
  var m=CG.m;
  if(m){m.winT=[0,1,2,3,5][tier];spark(m.x,m.y,'#f0c040',[0,6,12,22,40][tier]);addFloater(m.x,m.y-30,'+₩'+fmt(win),'#f0c040')}
}
function cgLoseFx(tease,txt,sub){
  CG.ban={txt:txt||(tease?'아깝다!':'꽝'),sub:sub||(tease?'한 칸 차이…':''),col:tease?'#ff8a7a':'#9aa3ad',tier:0,t:0,life:2.2};
  CG.shake=tease?5:2;
  cgS(200,.25,.12,'sawtooth');cgS(150,.3,.12,'sawtooth',.18);cgS(100,.4,.12,'sawtooth',.38);
  if(tease)cgS(70,.5,.16,'sine',.5);
}
/* ---------- 슬롯 ---------- */
function cgSlInit(){
  var reels=[];
  for(var i=0;i<3;i++){var strip=[];for(var j=0;j<24;j++)strip.push(ri(0,5));reels.push({strip:strip,pos:ri(0,23),tgt:0,spd:0,st:'idle',from:0,D:0,T:1,t:0,pw:3,bt:0,vis:0});reels[i].tgt=reels[i].pos}
  CG.sl={reels:reels,phase:'idle',t:0,out:null,bet:0,settled:true,reach:false,hi:false,at2:0,pend:0,dbl:{n:0,stage:'none',pick:'',actual:'',win:false,t:0,tk:0}};
}
/* 결과를 먼저 정하고(배당표) 그 결과에 맞는 그림을 릴에 착지시킨다 */
function cgSlRoll(){
  var r=Math.random(),mul=0,mid,a,b,c,tease=false,side=0;
  if(r<.02){mul=15;mid=[5,5,5]}
  else if(r<.08){mul=4;mid=[4,4,4]}
  else if(r<.22){mul=2;a=pick([0,1,2,3]);mid=[a,a,a]}
  else if(r<.32){mul=1;b=ri(1,5);c=ri(1,5);mid=[0,b,c]}
  else if(Math.random()<.3){a=Math.random()<.6?5:4;c=ri(0,5);if(c===a)c=(a+1)%6;mid=[a,a,c];tease=true;side=Math.random()<.5?1:-1}
  else{a=ri(1,5);b=ri(0,5);c=ri(0,5);if(a===b&&b===c)c=(c+1)%6;mid=[a,b,c]}
  var top=[ri(0,5),ri(0,5),ri(0,5)],bot=[ri(0,5),ri(0,5),ri(0,5)];
  if(tease){if(side>0)top[2]=mid[0];else bot[2]=mid[0]}
  return {mul:mul,mid:mid,top:top,bot:bot,tease:tease};
}
function cgSpin(){
  var S=CG.sl;if(!S||S.phase==='spin'||S.pend>0||S.dbl.stage!=='none')return;
  var w=Math.floor(R.wallet);if(CG.allin)CG.bet=w;if(CG.bet>w)CG.bet=w;
  if(CG.bet<=0){toast('칩이 없습니다 · 지참금이나 금고 현금이 필요합니다','#e0533f');return}
  R.wallet-=CG.bet;S.bet=CG.bet;S.out=cgSlRoll();S.settled=false;S.phase='spin';S.t=0;S.reach=false;S.at2=0;S.hi=false;
  S.reels.forEach(function(r){r.st='spin';r.spd=0});
  CG.ban=null;CG.cnt=0;
  cgS(220,.12,.08,'square');cgS(330,.1,.06,'square',.08);
  cgCtl();
}
function cgStopReel(i,D,pw){
  var S=CG.sl,r=S.reels[i],o=S.out;
  r.st='stop';r.from=r.pos;r.tgt=Math.ceil(r.pos+D);r.D=r.tgt-r.pos;r.pw=pw;r.t=0;r.T=Math.max(.5,pw*r.D/Math.max(8,r.spd));
  var F=cgMod(r.tgt,24);r.strip[F]=o.mid[i];r.strip[cgMod(F+1,24)]=o.top[i];r.strip[cgMod(F-1,24)]=o.bot[i];
}
function cgReelUp(r,dt,i){
  var old=r.pos;
  if(r.st==='spin'){r.spd=Math.min(18,r.spd+70*dt);r.pos+=r.spd*dt}
  else if(r.st==='stop'){
    r.t+=dt;var s=Math.min(1,r.t/r.T),e=1-Math.pow(1-s,r.pw);
    r.pos=r.from+r.D*e;
    if(Math.floor(r.pos)!==Math.floor(old)&&s>.3)cgS(560-s*160,.03,.05,'triangle');
    if(s>=1){r.st='bounce';r.bt=0;r.pos=r.tgt;cgLand(i)}
  }else if(r.st==='bounce'){
    r.bt+=dt;var k=r.bt/.3;
    if(k>=1){r.st='idle';r.pos=r.tgt}else r.pos=r.tgt+.11*Math.sin(k*10)*(1-k);
  }
  r.vis=Math.abs(r.pos-old)/Math.max(.0001,dt);
}
function cgLand(i){
  var S=CG.sl,o=S.out;
  cgS(170,.09,.14,'square');cgS(90,.12,.12,'sine');CG.shake=Math.max(CG.shake,2.2);
  if(i===1){
    S.reach=(o.mid[0]===o.mid[1]);S.hi=S.reach&&(o.mid[0]>=4);
    S.at2=S.t+(S.reach?(S.hi?1.3:.8):.45);
    if(S.reach){cgS(80,.35,.18,'sine');cgS(160,.2,.08,'sawtooth',.05)}
  }
  if(i===2)cgSlDone();
}
function cgSlUp(dt){
  var S=CG.sl,R0=S.reels;
  for(var i=0;i<3;i++)cgReelUp(R0[i],dt,i);
  if(S.phase==='spin'){
    S.t+=dt;
    if(R0[0].st==='spin'&&S.t>=.9)cgStopReel(0,4.3,3);
    if(R0[1].st==='spin'&&S.t>=1.7)cgStopReel(1,4.6,3);
    if(S.at2&&R0[2].st==='spin'&&S.t>=S.at2){
      if(S.reach)cgStopReel(2,S.hi?11:8,S.hi?5:4);else cgStopReel(2,5,3);
    }
  }
  /* 긴장도: 리치가 걸린 채 마지막 릴이 도는 동안 올라간다 */
  var tgt=(S.phase==='spin'&&S.reach&&R0[2].st!=='idle'&&R0[2].st!=='bounce')?(S.hi?1:.6):0;
  CG.tens+=(tgt-CG.tens)*Math.min(1,dt*3);
  if(CG.tens>.25){
    CG.hb-=dt;
    if(CG.hb<=0){CG.hb=.8-.4*CG.tens;cgS(62,.12,.22,'sine');cgS(52,.15,.18,'sine',.17);CG.shake=Math.max(CG.shake,CG.tens*2.6)}
  }
  if(S.phase==='spin'&&CG.allin&&S.t>.5){CG.hb-=dt*.4}
  /* 더블 업 카드 */
  var D=S.dbl;
  if(D.stage==='flip'){
    D.t+=dt;D.tk-=dt;
    if(D.tk<=0){D.tk=Math.max(.07,.4-D.t*.18);cgS(300+D.t*220,.05,.08,'triangle')}
    if(D.t>=2.4)cgDblResolve();
  }
}
function cgSlDone(){
  var S=CG.sl,o=S.out;S.phase='done';S.settled=true;
  if(o.mul===0)cgLoseFx(o.tease);
  else if(o.mul===1){R.wallet+=S.bet;CG.ban={txt:'본전',sub:'₩'+fmt(S.bet)+' 환급',col:'#e8a33a',tier:1,t:0,life:2};cgS(660,.1,.08,'triangle');cgS(880,.12,.08,'triangle',.1)}
  else{S.pend=S.bet*o.mul;cgWinFx(S.pend,S.bet)}
  if(CG.allin&&Math.floor(R.wallet)<=0){CG.allin=false;CG.bet=CG_BETS[0]}
  if(CG.bet>Math.floor(R.wallet)&&!CG.allin)CG.bet=Math.max(0,Math.min(CG_BETS[0],Math.floor(R.wallet)));
  cgCtl();
}
function cgCollect(){
  var S=CG.sl;if(S.pend<=0||S.dbl.stage!=='none')return;
  R.wallet+=S.pend;cgS(900,.05,.06,'square');cgS(1200,.07,.06,'square',.06);
  S.pend=0;S.dbl.n=0;CG.ban=null;S.phase='idle';cgCtl();
}
function cgDblStart(){
  var S=CG.sl,D=S.dbl;if(S.pend<=0||D.n>=3||D.stage!=='none')return;
  D.stage='pick';CG.ban=null;cgS(330,.1,.08,'triangle');cgCtl();
}
function cgDblPick(c){
  var D=CG.sl.dbl;if(D.stage!=='pick')return;
  D.pick=c;D.win=Math.random()<.48;D.actual=D.win?c:(c==='red'?'blk':'red');D.suit=D.actual==='red'?pick(['♥','♦']):pick(['♠','♣']);
  D.stage='flip';D.t=0;D.tk=0;cgCtl();
}
function cgDblResolve(){
  var S=CG.sl,D=S.dbl;
  D.stage='none';
  if(D.win){
    S.pend*=2;D.n++;
    CG.ban={txt:'DOUBLE!',amt:S.pend,col:'#79e08a',tier:2,t:0,life:0};CG.cnt=S.pend/2;
    cgCoins(30+D.n*15,true);CG.flash=.3;CG.shake=3;
    [659,784,1047,1319].forEach(function(n,i){cgS(n,.2,.1,'triangle',i*.08)});
    CG.m&&spark(CG.m.x,CG.m.y,'#f0c040',10);
  }else{
    var lost=S.pend;S.pend=0;D.n=0;S.phase='idle';
    cgLoseFx(false,'날아갔다…','₩'+fmt(lost)+' 몰수');CG.flash=.35;CG.shake=6;
    cgS(60,.6,.2,'sine');
  }
  cgCtl();
}
function cgPerim(x,y,w,h,p){
  var P2=(w+h)*2,d=p*P2;
  if(d<w)return [x+d,y];d-=w;
  if(d<h)return [x+w,y+d];d-=h;
  if(d<w)return [x+w-d,y+h];d-=w;
  return [x,y+h-d];
}
function cgSymDraw(g,idx,x,y,sc){
  if(idx===5){
    g.font='900 '+Math.round(78*sc)+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
    g.lineWidth=5;g.strokeStyle='#f0c040';g.strokeText('7',x,y+3);g.fillStyle='#d92b2b';g.fillText('7',x,y+3);
  }else{
    g.font=Math.round(56*sc)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#000';g.fillText(CG_SYM[idx],x,y+3);
  }
}
function cgDrawSl(g,t){
  var S=CG.sl,cy=212,rowH=80,i,j,done=S.phase==='done'&&S.out&&S.out.mul>=2&&S.settled;
  var bg=g.createLinearGradient(0,0,0,CG_H);bg.addColorStop(0,'#2a1233');bg.addColorStop(1,'#12091a');g.fillStyle=bg;g.fillRect(-20,-20,CG_W+40,CG_H+40);
  /* 간판 */
  var gl=.6+.4*Math.sin(t*5);
  g.textAlign='center';g.textBaseline='alphabetic';g.font='900 34px Georgia,serif';
  g.shadowColor='#f0c040';g.shadowBlur=(done?26:12)*gl;g.fillStyle='rgba(246,211,90,'+(.8+.2*gl)+')';g.fillText('LUCKY  777',320,58);g.shadowBlur=0;
  /* 캐비닛 */
  g.fillStyle='#3a1f46';cgRR(g,92,76,456,276,14);g.fill();
  g.lineWidth=4;g.strokeStyle='#c8961e';g.stroke();
  /* 릴 */
  for(i=0;i<3;i++){
    var r=S.reels[i],x0=110+i*140;
    g.save();g.beginPath();g.rect(x0,92,130,240);g.clip();
    g.fillStyle='#efe8d6';g.fillRect(x0,92,130,240);
    for(j=Math.floor(r.pos)-2;j<=Math.floor(r.pos)+3;j++){
      var y=cy+(r.pos-j)*rowH;
      cgSymDraw(g,r.strip[cgMod(j,24)],x0+65,y,1);
    }
    var sh=g.createLinearGradient(0,92,0,332);sh.addColorStop(0,'rgba(0,0,0,.55)');sh.addColorStop(.3,'rgba(0,0,0,0)');sh.addColorStop(.7,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.55)');
    g.fillStyle=sh;g.fillRect(x0,92,130,240);
    if(r.vis>9){g.fillStyle='rgba(255,255,255,'+Math.min(.4,(r.vis-9)/30)+')';g.fillRect(x0,92,130,240)}
    g.restore();
    g.lineWidth=2;g.strokeStyle='#8a6a2a';g.strokeRect(x0,92,130,240);
    /* 리치: 마지막 릴이 붉게 맥동 */
    if(i===2&&S.reach&&S.phase==='spin'&&r.st!=='idle'){
      var pu=.5+.5*Math.sin(t*(S.hi?16:10));g.lineWidth=5;g.strokeStyle='rgba(255,60,60,'+(.5+.5*pu)+')';g.strokeRect(x0-2,90,134,244);
    }
    if(done){var pf=.5+.5*Math.sin(t*14);g.lineWidth=4;g.strokeStyle='rgba(255,216,74,'+(.5+.5*pf)+')';g.strokeRect(x0+3,cy-rowH/2+3,124,rowH-6)}
  }
  /* 페이라인 */
  g.strokeStyle='rgba(224,60,60,.9)';g.lineWidth=3;g.beginPath();g.moveTo(98,cy);g.lineTo(542,cy);g.stroke();
  g.fillStyle='#e03c3c';g.beginPath();g.moveTo(90,cy-9);g.lineTo(104,cy);g.lineTo(90,cy+9);g.fill();g.beginPath();g.moveTo(550,cy-9);g.lineTo(536,cy);g.lineTo(550,cy+9);g.fill();
  /* 전구 */
  var rate=done?14:(CG.tens>.3?9:S.phase==='spin'?5:1.6),n=44;
  for(i=0;i<n;i++){
    var pp=cgPerim(92,76,456,276,i/n),on=((i+Math.floor(t*rate))%3)===0;
    var col=CG.tens>.3?(on?'#ff4a4a':'#4a1414'):done?(on?'#ffe27a':'#6a5a1a'):(on?'#ffd84a':'#5a4a1a');
    g.fillStyle=col;g.shadowColor=col;g.shadowBlur=on?8:0;g.beginPath();g.arc(pp[0],pp[1],4,0,TAU);g.fill();g.shadowBlur=0;
  }
  /* 하단 문구 */
  g.textBaseline='alphabetic';g.font='700 14px '+CG_FONT;g.fillStyle='#d8c9a0';g.textAlign='center';
  g.fillText(S.phase==='spin'?(S.reach?(S.hi?'REACH!!  마지막 릴…':'REACH!'):'SPINNING…'):'베팅하고 SPIN',320,382);
  g.textAlign='left';g.fillStyle='#8f84a0';g.font='700 12px '+CG_FONT;g.fillText('베팅 ₩'+fmt(S.phase==='idle'?CG.bet:S.bet),16,382);
  g.textAlign='right';g.fillText('칩 ₩'+fmt(R.wallet),CG_W-16,382);
  /* 리치 비네팅 */
  if(CG.tens>.02){
    var vg=g.createRadialGradient(320,200,120,320,200,380);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(200,20,20,'+(.55*CG.tens*(.7+.3*Math.sin(t*(6+CG.tens*8))))+')');
    g.fillStyle=vg;g.fillRect(-20,-20,CG_W+40,CG_H+40);
  }
  /* 더블 업 카드 */
  if(S.dbl.stage!=='none')cgDrawCard(g,S.dbl,t);
}
function cgDrawCard(g,D,t){
  g.fillStyle='rgba(0,0,0,.72)';g.fillRect(-20,-20,CG_W+40,CG_H+40);
  var cx=320,cy=200,w=150,h=210,flipT=D.stage==='flip'?D.t:99,face=false,sx=1,shake=0;
  if(D.stage==='flip'){
    if(D.t<1.6)shake=Math.sin(D.t*40)*Math.min(7,1+D.t*4);
    else if(D.t<2.0){sx=Math.cos((D.t-1.6)/.4*Math.PI/2);}
    else{face=true;sx=Math.sin((D.t-2.0)/.4*Math.PI/2);if(D.t>2.4)sx=1}
    if(D.t>=2.0&&D.t<2.4)face=true;
    if(D.t<2.0)face=false;
  }
  g.save();g.translate(cx+shake,cy);g.scale(Math.max(.02,Math.abs(sx)),1);
  if(!face){
    g.fillStyle='#7a1d2a';cgRR(g,-w/2,-h/2,w,h,12);g.fill();g.lineWidth=4;g.strokeStyle='#f0c040';g.stroke();
    g.strokeStyle='rgba(240,192,64,.5)';g.lineWidth=2;for(var k=-3;k<=3;k++){g.beginPath();g.moveTo(-w/2+10,k*26);g.lineTo(w/2-10,k*26+26);g.stroke()}
    g.fillStyle='#f0c040';g.font='900 54px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('?',0,4);
  }else{
    var red=D.actual==='red';
    g.fillStyle='#f7f3e8';cgRR(g,-w/2,-h/2,w,h,12);g.fill();g.lineWidth=4;g.strokeStyle=red?'#d92b2b':'#222';g.stroke();
    g.fillStyle=red?'#d92b2b':'#1a1a1a';g.font='900 96px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(D.suit,0,6);
    g.font='900 28px Georgia,serif';g.fillText(D.suit,-w/2+22,-h/2+28);g.fillText(D.suit,w/2-22,h/2-26);
  }
  g.restore();
  g.textBaseline='alphabetic';g.textAlign='center';g.font='900 20px '+CG_FONT;
  if(D.stage==='pick'){g.fillStyle='#f0c040';g.fillText('빨강? 검정?',320,60)}
  else if(D.stage==='flip'){g.fillStyle='#f0c040';g.fillText(D.pick==='red'?'♥♦ 빨강에 걸었다':'♠♣ 검정에 걸었다',320,60)}
  g.font='700 15px '+CG_FONT;g.fillStyle='#d8c9a0';g.fillText('₩'+fmt(CG.sl.pend)+'  →  ₩'+fmt(CG.sl.pend*2),320,360);
}
/* ---------- 룰렛 ---------- */
function cgRlInit(){
  CG.rl={bets:{},stack:[],chip:10000,phase:'idle',last:null,t:0,T:7,res:null,stake:0,settled:true,th0:0,tb0:0,W:0,B:0,pk:0,relIdx:-1,hb:0,win:0};
}
function cgRlTotal(){var s=0,k,b=CG.rl.bets;for(k in b)s+=b[k];return s}
function cgRlBet(k){
  var L=CG.rl;if(L.phase==='spin')return;
  var left=Math.floor(R.wallet)-cgRlTotal(),amt=Math.min(L.chip,left);
  if(amt<=0){toast('칩이 부족합니다','#e0533f');cgS(150,.1,.08,'sawtooth');return}
  L.bets[k]=(L.bets[k]||0)+amt;L.stack.push({k:k,a:amt});cgS(900,.03,.06,'triangle');cgS(1300,.03,.04,'triangle',.03);cgCtl();
}
function cgRlUndo(){var L=CG.rl;if(L.phase==='spin'||!L.stack.length)return;var s=L.stack.pop();L.bets[s.k]-=s.a;if(L.bets[s.k]<=0)delete L.bets[s.k];cgS(500,.05,.05,'triangle');cgCtl()}
function cgRlRebet(){
  var L=CG.rl;if(L.phase==='spin'||!L.last)return;
  var tot=0,k;for(k in L.last)tot+=L.last[k];
  if(tot>Math.floor(R.wallet)){toast('칩이 부족해 다시 걸 수 없습니다','#e0533f');return}
  L.bets={};L.stack=[];for(k in L.last){L.bets[k]=L.last[k];L.stack.push({k:k,a:L.last[k]})}
  cgS(800,.05,.06,'triangle');cgCtl();
}
function cgRlTable(dis){
  var L=CG.rl,h='<div class="rlT">',r,c,n,k,BT=(L.phase==='spin'&&L.snap)?L.snap:L.bets;
  function cell(key,label,cls){var a=BT[key];return '<button type="button" class="rc '+cls+'" data-cg="rbet" data-v="'+key+'"'+(dis?' disabled':'')+'>'+label+(a?'<i class="chip">'+(a>=10000?(a/10000)+'만':(a/1000)+'천')+'</i>':'')+'</button>'}
  h+='<div class="rlG">'+cell('n0','0','gr rz');
  for(r=0;r<3;r++){
    for(c=0;c<12;c++){n=c*3+(3-r);h+=cell('n'+n,n,RL_RED[n]?'rd':'bk')}
    h+=cell('c'+(3-r===3?3:3-r===2?2:1),'2:1','gr');
  }
  h+='</div><div class="rlO">'+cell('d1','1~12','gr')+cell('d2','13~24','gr')+cell('d3','25~36','gr')+'</div>';
  h+='<div class="rlO6">'+cell('low','1-18','gr')+cell('even','짝','gr')+cell('red','빨강','rd')+cell('blk','검정','bk')+cell('odd','홀','gr')+cell('high','19-36','gr')+'</div></div>';
  return h;
}
function cgRlPay(n,bets){
  var w=0,k,a,m;
  for(k in bets){
    a=bets[k];m=0;
    if(k.charAt(0)==='n')m=(+k.slice(1)===n)?36:0;
    else if(n>0){
      switch(k){
        case 'red':m=RL_RED[n]?2:0;break;case 'blk':m=RL_RED[n]?0:2;break;
        case 'odd':m=n%2===1?2:0;break;case 'even':m=n%2===0?2:0;break;
        case 'low':m=n<=18?2:0;break;case 'high':m=n>=19?2:0;break;
        case 'd1':m=n<=12?3:0;break;case 'd2':m=(n>12&&n<=24)?3:0;break;case 'd3':m=n>24?3:0;break;
        case 'c1':m=n%3===1?3:0;break;case 'c2':m=n%3===2?3:0;break;case 'c3':m=n%3===0?3:0;break;
      }
    }
    w+=a*m;
  }
  return w;
}
function cgRlSpin(){
  var L=CG.rl,tot=cgRlTotal();
  if(L.phase==='spin')return;
  if(tot<=0){toast('칩을 걸어 주세요','#e8a33a');return}
  if(tot>Math.floor(R.wallet)){toast('칩이 부족합니다','#e0533f');return}
  R.wallet-=tot;L.stake=tot;L.last=Object.assign({},L.bets);L.snap=Object.assign({},L.bets);
  L.res=Math.floor(Math.random()*37);L.phase='spin';L.settled=false;L.t=0;L.T=6.6+Math.random()*.9;L.hb=0;L.relIdx=-1;L.win=0;
  L.bets={};L.stack=[];CG.ban=null;
  var pa=TAU/37;L.th0=Math.random()*TAU;L.tb0=Math.random()*TAU;L.W=TAU*(2.6+Math.random()*1.2);L.we=.35;
  L.pk=RL_ORDER.indexOf(L.res)*pa+pa/2;
  var thT=L.th0+L.W+L.we*L.T;
  L.B=TAU*6+cgMod(L.tb0-thT-L.pk,TAU);
  cgS(260,.15,.08,'sine');cgS(330,.15,.07,'sine',.1);
  cgCtl();
}
function cgRlAng(L,t){
  var s=Math.min(1,t/L.T),ew=1-Math.pow(1-s,2),eb=1-Math.pow(1-s,3);
  var th=L.th0+L.W*ew+L.we*t;
  if(t>=L.T)return {th:th,tb:th+L.pk,rb:124,s:1};
  var tb=L.tb0-L.B*eb,rb=146;
  if(s>.74){var q=Math.min(1,(s-.74)/.14);rb=146-22*q*q}
  if(s>.86){var u=(s-.86)/.14;tb+=Math.pow(1-u,2)*.55*Math.sin(u*26);rb=124+Math.pow(1-u,2)*10*Math.abs(Math.sin(u*18))}
  return {th:th,tb:tb,rb:rb,s:s};
}
function cgRlSettle(forced){
  var L=CG.rl;if(L.settled)return;L.settled=true;
  var win=cgRlPay(L.res,L.snap);R.wallet+=win;L.win=win;L.phase=forced?'idle':'done';
  CG.rhist.push(L.res);if(CG.rhist.length>14)CG.rhist.shift();
  if(forced)return;
  var col=L.res===0?'초록':RL_RED[L.res]?'빨강':'검정';
  if(win>0){
    cgWinFx(win,L.stake);CG.ban.txt=L.res+' '+col+(win>=L.stake*12?' · JACKPOT!':win>L.stake?' · WIN!':' · 일부 적중');
  }else cgLoseFx(false,L.res+' '+col,'꽝 −₩'+fmt(L.stake));
  L.phase='idle';cgCtl();
}
function cgRlUp(dt){
  var L=CG.rl;
  if(L.phase!=='spin')return;
  L.t+=dt;
  var a=cgRlAng(L,L.t),pa=TAU/37;
  /* 공이 칸 경계를 지날 때 '딱' 소리 (느려질수록 간격이 벌어진다) */
  if(a.s>.55&&a.s<1){
    var idx=Math.floor(cgMod(a.tb-a.th,TAU)/pa);
    if(idx!==L.relIdx){L.relIdx=idx;cgS(900-a.s*350,.025,.06,'triangle')}
  }
  /* 마지막 순간 심장 박동 */
  CG.tens=a.s>.78&&a.s<1?Math.min(1,(a.s-.78)/.12)*.8:0;
  if(CG.tens>.25){L.hb-=dt;if(L.hb<=0){L.hb=.7-.3*CG.tens;cgS(62,.12,.2,'sine');cgS(52,.15,.16,'sine',.17);CG.shake=Math.max(CG.shake,CG.tens*2)}}
  if(L.t>=L.T){CG.tens=0;cgS(180,.1,.14,'square');cgRlSettle(false)}
}
function cgDrawRl(g,t){
  var L=CG.rl,cx=320,cy=186,pa=TAU/37,i;
  var bg=g.createLinearGradient(0,0,0,CG_H);bg.addColorStop(0,'#10281a');bg.addColorStop(1,'#08150d');g.fillStyle=bg;g.fillRect(-20,-20,CG_W+40,CG_H+40);
  var a=L.phase==='spin'||L.t>0?cgRlAng(L,Math.min(L.t,L.T+99)):{th:t*.35,tb:0,rb:124,s:0};
  var th=L.phase==='idle'&&L.t===0?t*.3:a.th;
  /* 나무 테 */
  g.fillStyle='#4a2c14';g.beginPath();g.arc(cx,cy,170,0,TAU);g.fill();
  g.fillStyle='#6b4423';g.beginPath();g.arc(cx,cy,158,0,TAU);g.fill();
  g.fillStyle='#caa24a';g.beginPath();g.arc(cx,cy,152,0,TAU);g.fill();
  g.fillStyle='#2a1c10';g.beginPath();g.arc(cx,cy,142,0,TAU);g.fill();
  /* 칸 */
  for(i=0;i<37;i++){
    var n=RL_ORDER[i],a0=th+i*pa,a1=a0+pa;
    g.fillStyle=n===0?'#1f8f4a':RL_RED[n]?'#c0262b':'#161616';
    g.beginPath();g.arc(cx,cy,140,a0,a1);g.arc(cx,cy,108,a1,a0,true);g.closePath();g.fill();
    g.strokeStyle='#caa24a';g.lineWidth=1;g.stroke();
    var am=a0+pa/2;g.save();g.translate(cx+Math.cos(am)*126,cy+Math.sin(am)*126);g.rotate(am+Math.PI/2);
    g.fillStyle='#f3efe0';g.font='700 10px '+CG_FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(n,0,0);g.restore();
  }
  /* 안쪽 허브 */
  g.fillStyle='#2a1c10';g.beginPath();g.arc(cx,cy,108,0,TAU);g.fill();
  var hg=g.createRadialGradient(cx,cy,6,cx,cy,96);hg.addColorStop(0,'#e8c14a');hg.addColorStop(.35,'#8a5a22');hg.addColorStop(1,'#3a2410');g.fillStyle=hg;g.beginPath();g.arc(cx,cy,96,0,TAU);g.fill();
  g.strokeStyle='#f6d35a';g.lineWidth=5;for(i=0;i<4;i++){var sa=th+i*Math.PI/2;g.beginPath();g.moveTo(cx+Math.cos(sa)*10,cy+Math.sin(sa)*10);g.lineTo(cx+Math.cos(sa)*92,cy+Math.sin(sa)*92);g.stroke()}
  g.fillStyle='#f6d35a';g.beginPath();g.arc(cx,cy,14,0,TAU);g.fill();
  /* 공 */
  if(L.phase==='spin'||L.t>0){
    var bx=cx+Math.cos(a.tb)*a.rb,by=cy+Math.sin(a.tb)*a.rb;
    g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(bx+2,by+3,6,0,TAU);g.fill();
    var bgd=g.createRadialGradient(bx-2,by-2,1,bx,by,7);bgd.addColorStop(0,'#fff');bgd.addColorStop(1,'#bdbdbd');g.fillStyle=bgd;g.beginPath();g.arc(bx,by,6.5,0,TAU);g.fill();
  }
  /* 기록 */
  g.textAlign='left';g.textBaseline='middle';g.font='700 11px '+CG_FONT;g.fillStyle='#8fb09a';g.fillText('최근',10,18);
  for(i=0;i<CG.rhist.length;i++){var hn=CG.rhist[CG.rhist.length-1-i];g.fillStyle=hn===0?'#1f8f4a':RL_RED[hn]?'#c0262b':'#222';g.fillRect(10,30+i*22,30,18);g.fillStyle='#fff';g.textAlign='center';g.fillText(hn,25,40+i*22)}
  /* 상단 문구 */
  g.textAlign='center';g.font='900 18px '+CG_FONT;g.fillStyle='#e8c14a';
  g.fillText(L.phase==='spin'?(L.t<1.2?'NO MORE BETS':'…'):'칩을 걸고 SPIN',cx,18);
  g.textBaseline='alphabetic';g.textAlign='right';g.font='700 12px '+CG_FONT;g.fillStyle='#8fb09a';g.fillText('칩 ₩'+fmt(R.wallet),CG_W-12,CG_H-10);
  g.textAlign='left';g.fillText('총 베팅 ₩'+fmt(L.phase==='spin'?L.stake:cgRlTotal()),12,CG_H-10);
  if(CG.tens>.02){var vg=g.createRadialGradient(320,190,140,320,190,380);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(220,40,20,'+(.5*CG.tens*(.7+.3*Math.sin(t*10)))+')');g.fillStyle=vg;g.fillRect(-20,-20,CG_W+40,CG_H+40)}
}
/* ---------- 공통 루프 ---------- */
function cgBanner(g,dt){
  var b=CG.ban;if(!b)return;
  b.t+=dt;
  if(b.life>0&&b.t>b.life){CG.ban=null;return}
  if(b.amt!=null&&CG.cnt<b.amt){CG.cnt=Math.min(b.amt,CG.cnt+b.amt*dt/(b.tier>=3?1.8:1.1));CG.tk-=dt;if(CG.tk<=0){CG.tk=.06;cgS(1100+Math.random()*700,.03,.04,'square')}}
  var k=Math.min(1,b.t/.35),sc=.4+.6*(1-Math.pow(1-k,3))+(b.tier>=3?.05*Math.sin(b.t*14):0),al=b.life>0?Math.min(1,(b.life-b.t)/.5):1;
  g.save();g.globalAlpha=Math.max(0,Math.min(1,al));
  if(b.tier>=4){
    g.save();g.translate(320,196);g.rotate(b.t*.5);
    for(var i=0;i<16;i++){g.rotate(TAU/16);g.fillStyle='rgba(255,216,74,.17)';g.beginPath();g.moveTo(0,0);g.lineTo(480,-26);g.lineTo(480,26);g.closePath();g.fill()}
    g.restore();
  }
  g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,148,CG_W,106);
  g.translate(320,200);g.scale(sc,sc);g.textAlign='center';g.textBaseline='middle';
  g.font='900 '+(b.tier>=3?64:b.tier===2?52:44)+'px '+CG_FONT;g.lineWidth=7;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(b.txt,0,-14);
  g.shadowColor=b.col;g.shadowBlur=b.tier>=2?22:6;g.fillStyle=b.col;g.fillText(b.txt,0,-14);g.shadowBlur=0;
  var sub=b.amt!=null?'+₩'+fmt(Math.round(CG.cnt)):(b.sub||'');
  if(sub){g.font='900 30px '+CG_FONT;g.lineWidth=5;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(sub,0,36);g.fillStyle='#fff';g.fillText(sub,0,36)}
  g.restore();
}
function cgLoop(now){
  if(!CG.open)return;
  var dt=Math.min(.05,(now-CG.last)/1000);CG.last=now;
  var g=CG.g,t=now/1000;
  if(CG.kind==='sl')cgSlUp(dt);else cgRlUp(dt);
  cgFxUp(dt);
  CG.shake=Math.max(0,CG.shake-dt*12);CG.flash=Math.max(0,CG.flash-dt*1.6);
  g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,CG_W,CG_H);g.restore();
  g.save();
  if(CG.shake>.2)g.translate((Math.random()-.5)*CG.shake*2,(Math.random()-.5)*CG.shake*2);
  if(CG.kind==='sl')cgDrawSl(g,t);else cgDrawRl(g,t);
  cgFxDraw(g);cgBanner(g,dt);
  if(CG.flash>.01){g.fillStyle='rgba(255,230,140,'+Math.min(.85,CG.flash*.7)+')';g.fillRect(-20,-20,CG_W+40,CG_H+40)}
  g.restore();
  /* 상단 정보 줄: 레이드 시간 + 경계 상태 (세계는 계속 흐른다) */
  var tm=Math.ceil(R.time),inf='⏱ '+Math.floor(tm/60)+':'+('0'+(tm%60)).slice(-2)+' · '+(R.casino.hot?'경계 중':'평온');
  if(inf!==CG.info){CG.info=inf;$('casInfo').textContent=inf}
  var cp='칩 ₩'+fmt(R.wallet)+((CG.kind==='sl'&&CG.sl.pend>0)?' (+₩'+fmt(CG.sl.pend)+' 대기)':'');
  if(cp!==CG.chips){CG.chips=cp;$('casChips').textContent=cp}
  CG.raf=requestAnimationFrame(cgLoop);
}
