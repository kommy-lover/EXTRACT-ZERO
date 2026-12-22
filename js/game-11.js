'use strict';
/* ============ v362 카지노 — 룰렛 · 블랙잭 (공통 틀은 game-10.js) ============ */

/* ===== 룰렛: 유러피언 37칸 (0 하나). 베팅은 칸을 눌러 칩을 올리고, 휠이 돌고 공이 칸을 하나씩 넘으며 멈춘다 ===== */
var CG_WHEEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
var CG_REDS={1:1,3:1,5:1,7:1,9:1,12:1,14:1,16:1,18:1,19:1,21:1,23:1,25:1,27:1,30:1,32:1,34:1,36:1};
var CG_CHIPS=[5000,10000,50000,100000,500000,1000000],CG_CHIPC=['#d8d4c4','#4a90e2','#e0533f','#2e9e5b','#8e44ad','#e8a33a'];
function cgRlCol(n){return n===0?'g':CG_REDS[n]?'r':'b'}
function cgRlMul(k,n){ /* 이긴 베팅이 돌려받는 배수(원금 포함). 0 은 모든 바깥 베팅이 진다 */
  if(k.charAt(0)==='n')return (+k.slice(1))===n?36:0;
  if(n===0)return 0;
  switch(k){
    case 'd1':return n<=12?3:0;case 'd2':return n>12&&n<=24?3:0;case 'd3':return n>24?3:0;
    case 'c1':return n%3===1?3:0;case 'c2':return n%3===2?3:0;case 'c3':return n%3===0?3:0;
    case 'lo':return n<=18?2:0;case 'hi':return n>=19?2:0;case 'ev':return n%2===0?2:0;case 'od':return n%2===1?2:0;
    case 'rd':return CG_REDS[n]?2:0;case 'bk':return CG_REDS[n]?0:2}
  return 0;
}
function cgRlPay(bets,n){var t=0;for(var k in bets)t+=bets[k]*cgRlMul(k,n);return Math.round(t)}
function cgRlTotal(){return casRlStake()}

/* ===== v372: 룰렛은 게임 시간(R.clock)에 맞춰 혼자 계속 돈다. 4개 테이블이 같은 회차를 공유하고, 결과는 맵 중앙 전광판(drawRlBoard)에 중계된다.
   회차 = 베팅 RL_BET초 → 회전 RL_SPIN초 → 결과 공개. 번호는 (출격 시드, 회차)로만 정해져 멀티에서도 모두 같다. 건 칩은 자리를 떠나도 테이블에 남아 자동 정산된다. */
var RL_BET=20,RL_SPIN=8,RL_SHOW=7,RL_CYC=RL_BET+RL_SPIN+RL_SHOW,RL_LAND=1.1;
function casRlNum(rd){return Math.floor(xzSeedRng(((R.seed>>>0)^Math.imul(rd+1,0x9E3779B1))>>>0)()*37)}
function casRlNow(){var c=Math.max(0,R.clock),rd=Math.floor(c/RL_CYC),t=c-rd*RL_CYC;
  return {rd:rd,t:t,ph:t<RL_BET?'bet':t<RL_BET+RL_SPIN?'spin':'show',left:t<RL_BET?RL_BET-t:RL_CYC-t,n:casRlNum(rd),done:rd+(t>=RL_BET+RL_SPIN+RL_LAND?1:0)}}
function casRlHist(cnt){var d=casRlNow().done,a=[],i;for(i=Math.max(0,d-cnt);i<d;i++)a.push(casRlNum(i));return a}
function casRlBets(){var C=R.casino;return C.rlb||(C.rlb={bets:{},log:[],rd:-1,c:null})}
function casRlStake(){var C=R&&R.casino,q=C&&C.rlb,t=0;if(q)for(var k in q.bets)t+=q.bets[k];return t}
function casRlName(n){return n+(cgRlCol(n)==='r'?' RED':cgRlCol(n)==='b'?' BLACK':' ZERO')}
/* 공이 떨어진 회차의 베팅을 정산 (자리에 앉아 있지 않아도 된다) */
function casRlTick(){
  var C=R&&R.casino,q=C&&C.rlb;if(!q||casRlStake()<=0||casRlNow().done<=q.rd)return;
  var n=casRlNum(q.rd),stake=casRlStake(),pay=cgRlPay(q.bets,n),bets=q.bets,before=R.wallet+stake,k;
  C.rlLast={};for(k in bets)C.rlLast[k]=bets[k];
  q.bets={};q.log=[];
  R.wallet+=pay;if(q.c)q.c.lost=(q.c.lost||0)+stake-pay; /* 기기 파손 환급용 손익 */
  if(CG.open&&CG.kind==='rl'&&CG.rl){cgRlSettle(n,stake,pay,bets,before);return}
  if(CG.open)CG.w0+=pay; /* 다른 기기에 앉아 있을 때 그 기기의 손익에 섞이지 않게 */
  C.spins++;C.net=(C.net||0)+pay-stake;if(pay-stake>(C.best||0))C.best=pay-stake;
  if(pay>stake){toast('룰렛 '+casRlName(n)+' 당첨! +'+cgW(pay-stake)+' · 칩 '+cgW(R.wallet),'#f0c040');CGS.coin();CGS.coin(.08);cgHeatAdd(pay-stake)}
  else toast('룰렛 '+casRlName(n)+' · '+(pay>0?'환급 '+cgW(pay):'−'+cgW(stake))+' · 칩 '+cgW(R.wallet),'#e0533f');
  if(CG.open)cgBetUi();
}
/* 출격이 끝날 때: 아직 마감 전이면 돌려주고, 이미 돌고 있으면 결과대로 정산 */
function casRlEnd(){
  var C=R&&R.casino,q=C&&C.rlb,st=casRlStake();if(!st)return;
  var N=casRlNow();
  if(N.rd===q.rd&&N.ph==='bet')R.wallet+=st;else{var p=cgRlPay(q.bets,casRlNum(q.rd));R.wallet+=p;C.spins++;C.net=(C.net||0)+p-st}
  q.bets={};q.log=[];
}
function cgRlHtml(){
  return '<div class="cgRl"><div class="cgWheelBox"><div class="cgWheelW"><canvas id="cgWheel" width="340" height="340"></canvas><div class="cgRes" id="cgRes" hidden></div></div>'+
    '<div class="cgHist" id="cgHist"></div><div class="cgMsg" id="cgMsg">칩을 올려 베팅하세요</div></div>'+
    '<div class="cgBoardBox"><div class="cgBoard" id="cgBoard"></div><div class="cgChipRow" id="cgChipRow"></div>'+
    '<div class="cgRlBtn"><span class="cgTot">베팅 합계 <b id="cgRlTot">₩0</b></span>'+
    '<span class="cgRlCd" id="cgCd"></span>'+
    '<button type="button" data-a="undo">되돌리기 <kbd>Z</kbd></button><button type="button" data-a="clear">비우기 <kbd>X</kbd></button>'+
    '<button type="button" data-a="rebet">같은 베팅 <kbd>V</kbd></button><button type="button" data-a="x2">×2 <kbd>D</kbd></button></div>'+
    '<div class="cgRlNote">숫자 36배 · 12개 묶음/세로줄 3배 · 홀짝·색·1-18·19-36 2배 · 0 이 나오면 바깥 베팅은 모두 집니다 · 칸 우클릭으로 칩 빼기 · 숫자키 1-6 칩 선택<br>휠은 '+RL_CYC+'초마다 자동으로 돕니다 · 일어나도 건 칩은 남고 중앙 전광판에서 결과를 볼 수 있습니다</div></div></div>';
}
function cgRlInit(){
  var cv=$('cgWheel');
  CG.rl={cv:cv,cx:cv.getContext('2d'),ph:'',rd:-1,done:-1,chip:1,wa:Math.random()*TAU,omega:.4,res:0,ri:0,rel:0,br:100,pk:-1,tk:0,rollT:0,hb:0,hasBall:false,big:false,hit:null,q:1,sec:-1};
  cgRlSize();cgRlRender();cgRlHist();cgRlUpdate(0);
}
function cgRlSize(){var b=CG.rl;if(!b)return;var q=CG.q2;b.cv.width=Math.round(340*q);b.cv.height=Math.round(340*q);b.q=q;cgWheelDraw()}
function cgRlCell(k,lab,cls,r,c,rs,cs){
  var b=CG.rl,a=casRlBets().bets[k]||0,hit=b.hit&&b.hit[k]?' hit':'',chip='';
  if(a>0){var ci=0;for(var i=0;i<CG_CHIPS.length;i++)if(a>=CG_CHIPS[i])ci=i;chip='<i class="cgChipOn" style="--cc:'+CG_CHIPC[ci]+'">'+cgK(a)+'</i>'}
  return '<div class="cgC '+cls+hit+'" data-a="bet" data-v="'+k+'" data-k="'+k+'" style="grid-row:'+r+(rs?' / span '+rs:'')+';grid-column:'+c+(cs?' / span '+cs:'')+'">'+lab+chip+'</div>';
}
function cgRlRender(){
  var b=CG.rl,h='',n,i;
  h+=cgRlCell('n0','0','zero',1,1,3,0);
  for(n=1;n<=36;n++)h+=cgRlCell('n'+n,n,cgRlCol(n)==='r'?'red':'blk',3-((n-1)%3),2+Math.floor((n-1)/3),0,0);
  h+=cgRlCell('c3','2:1','out',1,14,0,0)+cgRlCell('c2','2:1','out',2,14,0,0)+cgRlCell('c1','2:1','out',3,14,0,0);
  h+=cgRlCell('d1','1st 12','out',4,2,0,4)+cgRlCell('d2','2nd 12','out',4,6,0,4)+cgRlCell('d3','3rd 12','out',4,10,0,4);
  h+=cgRlCell('lo','1-18','out',5,2,0,2)+cgRlCell('ev','짝수','out',5,4,0,2)+cgRlCell('rd','RED','out red',5,6,0,2)+cgRlCell('bk','BLACK','out blk',5,8,0,2)+cgRlCell('od','홀수','out',5,10,0,2)+cgRlCell('hi','19-36','out',5,12,0,2);
  $('cgBoard').innerHTML=h;
  var ch='';for(i=0;i<CG_CHIPS.length;i++)ch+='<button type="button" class="cgChipB'+(b.chip===i?' on':'')+'" style="--cc:'+CG_CHIPC[i]+'" data-a="chip" data-v="'+i+'"'+(CG_CHIPS[i]>R.wallet&&b.chip!==i?' disabled':'')+'>'+cgK(CG_CHIPS[i])+'</button>';
  $('cgChipRow').innerHTML=ch;cgRlUi();
}
function cgRlLock(){return casRlNow().ph!=='bet'}
function cgRlUi(){
  var b=CG.rl;if(!b)return;
  $('cgRlTot').textContent=cgW(casRlStake());
  var bs=CG.el.querySelectorAll('.cgRlBtn button, .cgChipB'),i,lock=cgRlLock();
  for(i=0;i<bs.length;i++){var a=bs[i].getAttribute('data-a');if(a==='chip'){bs[i].disabled=lock||(CG_CHIPS[+bs[i].getAttribute('data-v')]>R.wallet&&b.chip!==+bs[i].getAttribute('data-v'));continue}bs[i].disabled=lock}
}
function cgRlHist(){
  var H=casRlHist(12),h='',i;for(i=0;i<H.length;i++)h+='<span class="'+cgRlCol(H[i])+'">'+H[i]+'</span>';
  $('cgHist').innerHTML=h||'<small>기록 없음</small>';
}
function cgRlClean(){var b=CG.rl;if(b.hit){b.hit=null;cgRlRender()}}
function cgRlTouch(){var q=casRlBets();q.rd=casRlNow().rd;q.c=CG.c}
function cgRlAct(a,v){
  var b=CG.rl;if(!b)return;
  if(a==='chip'){if(!cgRlLock()){b.chip=+v;CGS.click();cgRlRender()}return}
  if(a==='spin'||cgRlLock())return;
  if(a==='bet'){cgRlPlace(v);return}
  cgRlClean();
  var q=casRlBets(),last=R.casino.rlLast;
  switch(a){
    case 'undo':if(q.log.length){var l=q.log.pop();q.bets[l.k]-=l.a;if(q.bets[l.k]<=0)delete q.bets[l.k];R.wallet+=l.a;CGS.chip();cgRlRender();cgBetUi()}break;
    case 'clear':if(q.log.length){R.wallet+=casRlStake();q.bets={};q.log=[];CGS.chip();cgRlRender();cgBetUi()}break;
    case 'rebet':if(!last)break;
      var tt=0,k;for(k in last)tt+=last[k];
      if(tt>R.wallet){toast('칩이 부족합니다','#e0533f');break}
      cgRlTouch();for(k in last){q.bets[k]=(q.bets[k]||0)+last[k];q.log.push({k:k,a:last[k]})}R.wallet-=tt;CGS.chip();cgRlRender();cgBetUi();break;
    case 'x2':var t2=casRlStake();if(t2<=0)break;if(t2>R.wallet){toast('칩이 부족합니다','#e0533f');break}
      cgRlTouch();Object.keys(q.bets).forEach(function(kk){var a2=q.bets[kk];q.bets[kk]+=a2;q.log.push({k:kk,a:a2})});R.wallet-=t2;CGS.chip();cgRlRender();cgBetUi();break;
  }
}
function cgRlPlace(k){
  var b=CG.rl;if(cgRlLock())return;cgRlClean();
  var amt=Math.min(CG_CHIPS[b.chip],Math.floor(R.wallet));if(amt<=0){toast('칩이 부족합니다','#e0533f');return}
  cgRlTouch();var q=casRlBets();q.bets[k]=(q.bets[k]||0)+amt;R.wallet-=amt;q.log.push({k:k,a:amt});CGS.chip();cgRlRender();cgBetUi();
}
function cgRlRemove(k){
  var b=CG.rl;if(!b||cgRlLock())return;var q=casRlBets();
  for(var i=q.log.length-1;i>=0;i--)if(q.log[i].k===k){var l=q.log.splice(i,1)[0];q.bets[k]-=l.a;if(q.bets[k]<=0)delete q.bets[k];R.wallet+=l.a;CGS.chip();cgRlRender();cgBetUi();return}
}
function cgRlMsg(t,c){var m=$('cgMsg');if(m.textContent!==t)m.textContent=t;var cl='cgMsg'+(c?' '+c:'');if(m.className!==cl)m.className=cl}
/* 휠 연출: 상태는 전부 게임 시간에서 뽑으므로 앉은 시점과 상관없이 전광판과 같은 순간을 보여 준다 */
function cgRlUpdate(dt){
  var b=CG.rl,step=TAU/37,N=casRlNow(),newRd=N.rd!==b.rd;
  if(newRd){b.rd=N.rd;b.pk=-1;b.hb=0;$('cgRes').hidden=true;if(b.ph){b.ph='';}cgRlClean();if(N.ph==='bet')cgRlMsg(casRlStake()>0?'베팅 접수 중':'칩을 올려 베팅하세요')}
  var idx=CG_WHEEL.indexOf(N.n),relF=idx*step,first=b.ph==='';
  if(N.ph!==b.ph){
    b.ph=N.ph;
    if(N.ph==='spin'){var st=casRlStake();b.big=st>0&&st>=(R.wallet+st)*.25;if(!first){CGS.bell();cgNoise(.35,.14,600,0,'lowpass')}$('cgRes').hidden=true}
    cgRlRender();
  }
  if(N.ph==='bet'){
    b.omega+=(.35-b.omega)*Math.min(1,dt);b.wa+=b.omega*dt;
    var pn=casRlNum(Math.max(0,N.rd-1));b.hasBall=N.rd>0;b.ri=CG_WHEEL.indexOf(pn);b.rel=b.ri*step;b.br=100;
    var sec=Math.ceil(N.left);if(sec!==b.sec){b.sec=sec;if(sec<=5)CGS.tick(1300)}
    if(N.left<=5&&!b.hit)cgRlMsg('곧 마감! '+sec,'tens');
  }else if(N.ph==='spin'){
    var u=Math.min(1,(N.t-RL_BET)/RL_SPIN);
    b.ri=idx;b.hasBall=true;b.omega=.55+4.45*Math.pow(1-u,2);b.wa+=b.omega*dt;
    b.rel=relF+TAU*6.2*Math.pow(1-u,2.6);
    var v=Math.max(0,Math.min(1,(u-.5)/.38));
    b.br=140-40*(1-Math.pow(1-v,2.2))+((v>0&&v<1)?Math.pow(1-v,1.3)*Math.abs(Math.sin(v*Math.PI*5.5))*14:0);
    var pk=Math.floor(b.rel/step+.5);
    if(pk!==b.pk){b.pk=pk;if(u>.45&&CG.t>b.tk){b.tk=CG.t+.035;CGS.tick(380+700*Math.pow(1-u,.7))}}
    if(u<.55&&CG.t>b.rollT){b.rollT=CG.t+.11;cgNoise(.1,.05,500+Math.random()*300,0,'lowpass')}
    if(b.big&&u>.6){b.hb-=dt;if(b.hb<=0){b.hb=.62-.3*u;CGS.heart(.8+u*.4)}}
    cgRlMsg(u>.92?'…!':u>.8?'점점 느려진다…':'베팅 마감 · 공이 돈다…',u>.8?'tens':'');
  }else{
    b.ri=idx;b.hasBall=true;b.rel=relF;b.br=100;b.omega+=(.35-b.omega)*Math.min(1,dt*1.2);b.wa+=b.omega*dt;
    var r=$('cgRes'),c=cgRlCol(N.n);
    if(r.hidden&&N.t-RL_BET-RL_SPIN>.2){r.hidden=false;r.className='cgRes '+c;r.textContent=N.n;if(!first){CGS.stop();cgTone(240,.12,.12,'square');cgShake()}if(!b.hit)cgRlMsg(casRlName(N.n))}
  }
  if(N.done!==b.done){b.done=N.done;cgRlHist()}
  var cd=$('cgCd'),tx=N.ph==='bet'?'베팅 마감까지 '+Math.ceil(N.left)+'초':'다음 베팅까지 '+Math.ceil(N.left)+'초';
  if(cd.textContent!==tx){cd.textContent=tx;cd.className='cgRlCd'+(N.ph==='bet'&&N.left<=5?' hurry':'')}
  cgWheelDraw();
}
function cgRlSettle(n,stake,pay,bets,before){
  var b=CG.rl,ri=CG_WHEEL.indexOf(n);
  b.hit={};for(var k in bets)if(cgRlMul(k,n)>0)b.hit[k]=1;
  cgRlRender();
  var cell=CG.el.querySelector('[data-k="n'+n+'"]');if(cell)cell.classList.add('hit');
  var msg=pay>stake?n+' 당첨! +'+cgW(pay-stake):pay>0?n+' · 본전 근처 '+cgW(pay):n+' · 전부 잃었습니다 −'+cgW(stake);
  var near=pay<=0&&Object.keys(bets).some(function(kk){if(kk.charAt(0)!=='n')return false;var d=Math.abs(CG_WHEEL.indexOf(+kk.slice(1))-ri);return d===1||d===36});
  if(near){msg+=' · 바로 옆 칸이었다!';CGS.groan()}
  cgRlMsg(msg,pay>stake?'win':pay>0?'':'lose');
  cgResult(stake,pay,casRlName(n),'cgWheel',before);
  cgRlUi();cgBetUi();
}
function cgWheelDraw(){
  var b=CG.rl;if(!b)return;
  var cx=b.cx,q=b.q||1,C=170,step=TAU/37,W=b.wa,i,g;
  cx.setTransform(q,0,0,q,0,0);cx.clearRect(0,0,340,340);
  g=cx.createRadialGradient(C,C,100,C,C,170);g.addColorStop(0,'#4a2c14');g.addColorStop(1,'#1f1208');cx.fillStyle=g;cx.beginPath();cx.arc(C,C,168,0,TAU);cx.fill();
  cx.strokeStyle='#e8c14a';cx.lineWidth=3;cx.beginPath();cx.arc(C,C,165,0,TAU);cx.stroke();
  g=cx.createRadialGradient(C,C,118,C,C,158);g.addColorStop(0,'#2a1a10');g.addColorStop(.5,'#110a06');g.addColorStop(1,'#33210f');cx.fillStyle=g;cx.beginPath();cx.arc(C,C,158,0,TAU);cx.fill();
  cx.fillStyle='#c9a24a';for(i=0;i<8;i++){var sa=i*TAU/8+.4;cx.beginPath();cx.arc(C+Math.cos(sa)*151,C+Math.sin(sa)*151,3.2,0,TAU);cx.fill()}
  cx.fillStyle='#0b0b0b';cx.beginPath();cx.arc(C,C,122,0,TAU);cx.fill();
  var pulse=.5+.5*Math.sin(CG.t*8);
  for(i=0;i<37;i++){
    var n=CG_WHEEL[i],a0=W+i*step-step/2-Math.PI/2,a1=a0+step,col=cgRlCol(n);
    cx.beginPath();cx.moveTo(C+Math.cos(a0)*78,C+Math.sin(a0)*78);cx.arc(C,C,120,a0,a1);cx.arc(C,C,78,a1,a0,true);cx.closePath();
    cx.fillStyle=col==='r'?'#b3262d':col==='b'?'#16161b':'#14683a';cx.fill();cx.strokeStyle='#c9a24a';cx.lineWidth=1;cx.stroke();
    if(b.ph==='show'&&i===b.ri&&b.hasBall){cx.fillStyle='rgba(255,226,120,'+(.25+.4*pulse)+')';cx.fill();cx.strokeStyle='rgba(255,230,120,'+(.6+.4*pulse)+')';cx.lineWidth=2.5;cx.stroke()}
    cx.save();cx.translate(C,C);cx.rotate(W+i*step);cx.fillStyle='#fff';cx.font='700 10.5px Arial,sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(String(n),0,-100);cx.restore();
  }
  g=cx.createRadialGradient(C-14,C-14,6,C,C,80);g.addColorStop(0,'#f6dc8a');g.addColorStop(.55,'#b88a26');g.addColorStop(1,'#5b4210');cx.fillStyle=g;cx.beginPath();cx.arc(C,C,77,0,TAU);cx.fill();
  cx.save();cx.translate(C,C);cx.rotate(W);cx.strokeStyle='#7a5a12';cx.lineWidth=7;cx.lineCap='round';for(i=0;i<4;i++){cx.rotate(Math.PI/2);cx.beginPath();cx.moveTo(10,0);cx.lineTo(58,0);cx.stroke();cx.fillStyle='#e8c14a';cx.beginPath();cx.arc(62,0,6,0,TAU);cx.fill()}cx.restore();
  g=cx.createRadialGradient(C-3,C-3,1,C,C,13);g.addColorStop(0,'#fff6c8');g.addColorStop(1,'#a37a1c');cx.fillStyle=g;cx.beginPath();cx.arc(C,C,13,0,TAU);cx.fill();
  if(b.hasBall){
    var ba=W+b.rel-Math.PI/2,bx=C+Math.cos(ba)*b.br,by=C+Math.sin(ba)*b.br;
    cx.fillStyle='rgba(0,0,0,.4)';cx.beginPath();cx.arc(bx+2,by+3,5,0,TAU);cx.fill();
    g=cx.createRadialGradient(bx-1.8,by-1.8,.6,bx,by,6);g.addColorStop(0,'#fff');g.addColorStop(1,'#b9bcc4');cx.fillStyle=g;cx.beginPath();cx.arc(bx,by,5.6,0,TAU);cx.fill();
  }
}

/* ===== v372: 중앙 전광판 — 맵 한가운데 공중에 걸린 화면 (시야 어둠 위에 그려 언제나 밝게, 아래에 누가 있으면 반투명) ===== */
var RL_BD={w:420,h:210};
function drawRlBoard(now,vx,vy,vw,vh){
  var w=RL_BD.w,h=RL_BD.h,cx=W/2,cy=H/2,x=cx-w/2,y=cy-h/2,i;
  if(x>vx+vw||x+w<vx||y>vy+vh||y+h<vy)return;
  var N=casRlNow(),under=function(o){return o.x>x-10&&o.x<x+w+10&&o.y>y-10&&o.y<y+h+10};
  var see=under(P)||scavs.some(function(s){return !s.dead&&under(s)&&canSee(s.x,s.y)});
  ctx.save();ctx.globalAlpha=see?.38:.97;
  ctx.fillStyle='#0b0709';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#e8c14a';ctx.lineWidth=4;ctx.strokeRect(x,y,w,h);
  for(i=0;i<28;i++){var on=(i+Math.floor(now*6))%3===0;ctx.fillStyle=on?'#fff1a8':'#6a5320';var px=x+10+(w-20)*(i%14)/13,py=i<14?y:y+h;ctx.beginPath();ctx.arc(px,py,3,0,TAU);ctx.fill()}
  ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.fillStyle='#f0c040';ctx.font='900 17px "Noto Sans KR",sans-serif';ctx.fillText('LIVE ROULETTE · '+(N.rd+1)+'회차',cx,y+20);
  var num=null,cap,cc='#d9d0b4';
  if(N.ph==='bet'){cap='베팅 마감까지 '+Math.ceil(N.left)+'초';if(N.left<=5)cc='#ff6a5a'}
  else if(N.ph==='spin'){var u=(N.t-RL_BET)/RL_SPIN,pos=CG_WHEEL.indexOf(N.n)-Math.floor(74*Math.pow(1-u,2.6));num=CG_WHEEL[((pos%37)+37)%37];cap='공이 돌고 있습니다…';cc='#ffd27a'}
  else{num=N.n;cap='당첨 번호 '+casRlName(N.n);cc='#ffe27a'}
  var by=y+92;
  if(num===null){ctx.fillStyle='#f4efe0';ctx.font='900 66px "Big Shoulders Display","Noto Sans KR",sans-serif';ctx.fillText('BET',cx,by)}
  else{var col=cgRlCol(num);
    /* 휠에서 이웃한 번호를 띠처럼 함께 보여 준다 */
    var wi=CG_WHEEL.indexOf(num);
    for(i=-3;i<=3;i++){var m=CG_WHEEL[(wi+i+37)%37],mc=cgRlCol(m),bw=i?38:72,bh=i?46:76,bx=cx+i*46+(i>0?17:i<0?-17:0);
      ctx.fillStyle=mc==='r'?'#b3262d':mc==='b'?'#1c1c22':'#14683a';ctx.fillRect(bx-bw/2,by-bh/2,bw,bh);
      ctx.fillStyle=i?'rgba(255,255,255,.6)':'#fff';ctx.font='900 '+(i?20:46)+'px "Big Shoulders Display",sans-serif';ctx.fillText(String(m),bx,by+2)}
    ctx.strokeStyle=N.ph==='show'?'rgba(255,230,120,'+(.55+.45*Math.sin(now*9))+')':'#c9a24a';ctx.lineWidth=4;ctx.strokeRect(cx-36,by-38,72,76)}
  ctx.fillStyle=cc;ctx.font='700 16px "Noto Sans KR",sans-serif';ctx.fillText(cap,cx,y+147);
  var H0=casRlHist(10);
  for(i=0;i<H0.length;i++){var hn=H0[H0.length-1-i],hc=cgRlCol(hn),hx=cx-((H0.length-1)*38)/2+i*38;
    ctx.fillStyle=hc==='r'?'#b3262d':hc==='b'?'#1c1c22':'#14683a';ctx.beginPath();ctx.arc(hx,y+176,15,0,TAU);ctx.fill();ctx.strokeStyle=i?'#6a5320':'#ffe27a';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='700 14px Arial,sans-serif';ctx.fillText(String(hn),hx,y+177)}
  var mine=casRlStake();
  ctx.fillStyle='#9d927a';ctx.font='700 12px "Noto Sans KR",sans-serif';ctx.fillText(mine>0?'내 베팅 '+cgW(mine):'룰렛 테이블에서 E 로 베팅',cx,y+h-14);
  ctx.restore();
}

/* ===== 블랙잭: 6덱 · 딜러 17에서 스탠드 · 블랙잭 3:2 · 더블 가능 (스플릿·인슈어런스 없음) ===== */
var CG_SUITS=['♠','♥','♦','♣'],CG_RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
function cgDraw(){
  if(!CG.shoe||CG.shoe.length<40){var s=[],d,i,j;for(d=0;d<6;d++)for(i=0;i<4;i++)for(j=0;j<13;j++)s.push({r:j,s:i});
    for(i=s.length-1;i>0;i--){j=Math.floor(Math.random()*(i+1));var t=s[i];s[i]=s[j];s[j]=t}CG.shoe=s}
  return CG.shoe.pop();
}
function cgHv(h,n){var v=0,a=0,m=n==null?h.length:n;for(var i=0;i<m;i++){var c=h[i];if(c.r===0){a++;v+=11}else v+=Math.min(10,c.r+1)}while(v>21&&a>0){v-=10;a--}return {v:v,soft:a>0}}
function cgBjHtml(){
  return '<div class="cgBj"><div class="cgFelt"><div class="cgBjRow"><span class="cgLbl">딜러 <b id="cgDT"></b></span><div class="cgCards" id="cgDC"></div></div>'+
    '<div class="cgMsg cgBjMid" id="cgMsg">베팅하고 DEAL</div>'+
    '<div class="cgBjRow"><span class="cgLbl">나 <b id="cgPT"></b></span><div class="cgCards" id="cgPC"></div></div><div class="cgBjStake" id="cgBjStake"></div></div>'+
    '<div class="cgBjCtl"><div id="cgBjBet" class="cgBjBet">'+cgBetHtml()+'<button type="button" class="cgSpin" id="cgDeal" data-a="deal">DEAL <kbd>Space</kbd></button></div>'+
    '<div id="cgBjAct" class="cgBjAct" hidden><button type="button" class="hit" data-a="hit">HIT <kbd>H</kbd></button><button type="button" class="stand" data-a="stand">STAND <kbd>S</kbd></button><button type="button" class="dbl" id="cgDbl" data-a="dbl">DOUBLE <kbd>D</kbd></button></div></div></div>';
}
function cgBjInit(){
  CG.bj={ph:'bet',bet:0,base:0,p:[],d:[],sp:0,sd:0,pBJ:false,dBJ:false,dplan:false,credited:false,before:0,hole:null,out:null};
  cgBjUi();
}
function cgBjUi(){
  var b=CG.bj;if(!b)return;
  var betOn=b.ph==='bet'||b.ph==='end';
  $('cgBjBet').hidden=!betOn;$('cgBjAct').hidden=b.ph!=='player';
  var dl=$('cgDeal');if(dl){dl.disabled=!betOn||cgBetMax()<=0;dl.className='cgSpin'+(CG.bet>=cgBetMax()&&cgBetMax()>0?' allin':'');dl.innerHTML=(b.ph==='end'?'다시 DEAL':'DEAL')+' <kbd>Space</kbd>'}
  var db=$('cgDbl');if(db)db.disabled=!(b.ph==='player'&&b.p.length===2&&R.wallet>=b.base);
  var bb=CG.el.querySelectorAll('.cgBet button');for(var j=0;j<bb.length;j++)bb[j].disabled=!betOn;
  $('cgBjStake').textContent=b.ph==='bet'?'':'베팅 '+cgW(b.bet);
}
function cgCardFace(c){return '<span class="r">'+CG_RANKS[c.r]+'</span><span class="s">'+CG_SUITS[c.s]+'</span>'}
function cgCardEl(c,hidden){
  var d=document.createElement('div');d.className='cgCard deal '+(hidden?'back':((c.s===1||c.s===2)?'red':'blk'));if(!hidden)d.innerHTML=cgCardFace(c);return d;
}
function cgBjTot(){
  var b=CG.bj,p=cgHv(b.p,b.sp),dtxt;
  $('cgPT').textContent=b.sp?(p.v+(p.soft&&p.v<21?' (소프트)':'')):'';
  if(!b.sd)dtxt='';else if(b.hole){dtxt=cgHv(b.d,1).v+' + ?'}else{var d=cgHv(b.d,b.sd);dtxt=d.v+(d.soft&&d.v<21?' (소프트)':'')}
  $('cgDT').textContent=dtxt;
}
function cgBjAdd(side,hidden){
  var b=CG.bj,c,el;
  if(side==='p'){c=b.p[b.sp];b.sp++;el=cgCardEl(c,false);$('cgPC').appendChild(el)}
  else{c=b.d[b.sd];b.sd++;el=cgCardEl(c,hidden);$('cgDC').appendChild(el);if(hidden)b.hole=el}
  CGS.card();cgBjTot();return el;
}
function cgBjAct(a,v){
  var b=CG.bj;if(!b)return;
  if(a==='deal')cgBjDeal();
  else if(a==='hit')cgBjHit();else if(a==='stand')cgBjStand();else if(a==='dbl')cgBjDouble();
}
function cgBjDeal(){
  var b=CG.bj;if(b.ph!=='bet'&&b.ph!=='end')return;
  var m=cgBetMax();if(m<=0){toast('칩이 없습니다','#e0533f');return}
  var bet=cgBetFix();b.before=R.wallet;R.wallet-=bet;b.bet=bet;b.base=bet;b.credited=false;b.dplan=false;b.out=null;
  b.p=[cgDraw()];b.d=[cgDraw()];b.p.push(cgDraw());b.d.push(cgDraw());
  b.pBJ=cgHv(b.p).v===21;b.dBJ=cgHv(b.d).v===21;b.sp=0;b.sd=0;b.hole=null;b.ph='deal';
  $('cgPC').innerHTML='';$('cgDC').innerHTML='';$('cgMsg').textContent='카드를 나눕니다…';$('cgMsg').className='cgMsg cgBjMid';cgBjTot();
  CGS.chip();cgBjUi();cgBetUi();
  cgAfter(.25,function(){cgBjAdd('p')});cgAfter(.7,function(){cgBjAdd('d',false)});cgAfter(1.15,function(){cgBjAdd('p')});cgAfter(1.6,function(){cgBjAdd('d',true)});
  cgAfter(2.15,cgBjAfterDeal);
}
function cgBjAfterDeal(){
  var b=CG.bj,up=b.d[0],peek=(up.r===0||up.r>=9);
  if(peek){$('cgMsg').textContent='딜러가 홀카드를 확인합니다…';$('cgMsg').className='cgMsg cgBjMid tens';CGS.heart(1);cgAfter(.7,function(){CGS.heart(1)});cgAfter(1.5,function(){
    if(b.dBJ||b.pBJ)cgBjReveal(cgBjSettle);else cgBjPlayer()})}
  else if(b.pBJ)cgAfter(.4,function(){cgBjReveal(cgBjSettle)});
  else cgBjPlayer();
}
function cgBjPlayer(){
  var b=CG.bj;b.ph='player';var v=cgHv(b.p).v;
  $('cgMsg').textContent='내 차례 · '+v+(v>=17?' — 멈출까, 한 장 더?':'');$('cgMsg').className='cgMsg cgBjMid';cgBjUi();
}
function cgBjHit(){
  var b=CG.bj;if(b.ph!=='player')return;
  b.p.push(cgDraw());b.ph='busy';cgBjUi();cgBjAdd('p');
  var v=cgHv(b.p).v;
  if(v>21){$('cgMsg').textContent='BUST! '+v;$('cgMsg').className='cgMsg cgBjMid lose';CGS.groan();cgAfter(.9,function(){cgBjReveal(cgBjSettle)})}
  else if(v===21)cgAfter(.6,cgBjStand);
  else cgAfter(.35,function(){b.ph='player';cgBjPlayer()});
}
function cgBjDouble(){
  var b=CG.bj;if(b.ph!=='player'||b.p.length!==2||R.wallet<b.base)return;
  R.wallet-=b.base;b.bet+=b.base;b.p.push(cgDraw());b.ph='busy';CGS.chip();cgBjUi();cgBetUi();cgBjAdd('p');
  var v=cgHv(b.p).v;$('cgMsg').textContent='더블다운! '+v;$('cgMsg').className='cgMsg cgBjMid tens';
  if(v>21){CGS.groan();cgAfter(.9,function(){cgBjReveal(cgBjSettle)})}else cgAfter(.9,cgBjStand);
}
function cgBjPlan(){ /* 딜러가 뽑을 카드를 미리 뽑아 둔다 (연출은 나중에, 닫힐 때는 즉시 정산) */
  var b=CG.bj;if(b.dplan)return;b.dplan=true;
  if(cgHv(b.p).v>21||b.pBJ||b.dBJ)return;
  while(cgHv(b.d).v<17)b.d.push(cgDraw());
}
function cgBjStand(){
  var b=CG.bj;if(b.ph!=='player'&&b.ph!=='busy')return;
  b.ph='dealer';cgBjUi();cgBjPlan();
  $('cgMsg').textContent='딜러 차례…';$('cgMsg').className='cgMsg cgBjMid tens';CGS.heart(1);
  cgAfter(.6,function(){
    cgBjReveal(function(){
      var step=function(){
        if(b.sd<b.d.length){cgBjAdd('d',false);var v=cgHv(b.d).v;$('cgMsg').textContent='딜러 '+v;CGS.heart(.8);cgAfter(.95,step)}
        else cgBjSettle()
      };
      cgAfter(.4,step)
    })
  });
}
function cgBjReveal(cb){ /* 홀카드 뒤집기 */
  var b=CG.bj;if(!b.hole){cgAfter(.2,cb);return}
  var el=b.hole,c=b.d[1];b.hole=null;
  el.style.transform='rotateY(90deg)';CGS.card();
  cgAfter(.24,function(){el.className='cgCard '+((c.s===1||c.s===2)?'red':'blk');el.innerHTML=cgCardFace(c);el.style.transform='rotateY(0deg)';cgBjTot()});
  cgAfter(.85,cb);
}
function cgBjOutcome(){
  var b=CG.bj,pv=cgHv(b.p).v,dv=cgHv(b.d).v;
  if(b.pBJ&&b.dBJ)return {k:'push',m:1,t:'둘 다 블랙잭 · 무승부'};
  if(b.pBJ)return {k:'bj',m:2.5,t:'블랙잭! 3:2'};
  if(b.dBJ)return {k:'lose',m:0,t:'딜러 블랙잭'};
  if(pv>21)return {k:'lose',m:0,t:'버스트'};
  if(dv>21)return {k:'win',m:2,t:'딜러 버스트 ('+dv+')'};
  if(pv>dv)return {k:'win',m:2,t:pv+' 대 '+dv+' · 승리'};
  if(pv===dv)return {k:'push',m:1,t:pv+' 대 '+dv+' · 푸시'};
  return {k:'lose',m:0,t:pv+' 대 '+dv+' · 패배'};
}
function cgBjCredit(){
  var b=CG.bj;if(b.credited)return b.out;
  b.credited=true;cgBjPlan();b.out=cgBjOutcome();b.pay=Math.round(b.bet*b.out.m);R.wallet+=b.pay;return b.out;
}
function cgBjSettle(){
  var b=CG.bj;if(b.ph==='end')return;
  var o=cgBjCredit(),m=$('cgMsg');
  while(b.sd<b.d.length)cgBjAdd('d',false);
  b.hole=null;b.ph='end';
  var prof=b.pay-b.bet;
  m.textContent=o.t+(prof>0?' · +'+cgW(prof):prof<0?' · −'+cgW(-prof):'');m.className='cgMsg cgBjMid '+(prof>0?'win':prof<0?'lose':'');
  cgBjTot();cgBjUi();cgBetUi();
  cgResult(b.bet,b.pay,o.k==='bj'?'블랙잭':'블랙잭 승리','cgPC',b.before);
}
function cgBjFlush(){
  var b=CG.bj;
  if(b.ph==='deal'||b.ph==='player'||b.ph==='busy'||b.ph==='dealer'){
    var o=cgBjCredit(),prof=b.pay-b.bet;R.casino.spins++;R.casino.net=(R.casino.net||0)+prof;if(prof>(R.casino.best||0))R.casino.best=prof;if(prof>0)cgHeatAdd(prof);
    if(o.m!==1)toast('블랙잭 — 자리를 뜨면서 스탠드 처리: '+o.t,o.m>1?'#79b665':'#e0533f');
    b.ph='end';
  }
}
function cgBjUpdate(dt){
  var b=CG.bj;if(!b)return;
  if(b.ph==='deal'||b.ph==='dealer'||b.ph==='busy'){}
}
