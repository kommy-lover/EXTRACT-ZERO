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
function cgRlTotal(){var t=0,b=CG.rl;for(var k in b.bets)t+=b.bets[k];return t}
function cgRlHtml(){
  return '<div class="cgRl"><div class="cgWheelBox"><div class="cgWheelW"><canvas id="cgWheel" width="340" height="340"></canvas><div class="cgRes" id="cgRes" hidden></div></div>'+
    '<div class="cgHist" id="cgHist"></div><div class="cgMsg" id="cgMsg">칩을 올려 베팅하세요</div></div>'+
    '<div class="cgBoardBox"><div class="cgBoard" id="cgBoard"></div><div class="cgChipRow" id="cgChipRow"></div>'+
    '<div class="cgRlBtn"><span class="cgTot">베팅 합계 <b id="cgRlTot">₩0</b></span>'+
    '<button type="button" id="cgSpin" class="cgSpin sm" data-a="spin">SPIN <kbd>Space</kbd></button>'+
    '<button type="button" data-a="undo">되돌리기 <kbd>Z</kbd></button><button type="button" data-a="clear">비우기 <kbd>X</kbd></button>'+
    '<button type="button" data-a="rebet">같은 베팅 <kbd>V</kbd></button><button type="button" data-a="x2">×2 <kbd>D</kbd></button></div>'+
    '<div class="cgRlNote">숫자 36배 · 12개 묶음/세로줄 3배 · 홀짝·색·1-18·19-36 2배 · 0 이 나오면 바깥 베팅은 모두 집니다 · 칸 우클릭으로 칩 빼기 · 숫자키 1-6 칩 선택</div></div></div>';
}
function cgRlInit(){
  var cv=$('cgWheel'),C=R.casino;if(!C.hist)C.hist=[];
  CG.rl={cv:cv,cx:cv.getContext('2d'),ph:'bet',bets:{},log:[],last:null,chip:1,wa:Math.random()*TAU,omega:.4,T:7,t:0,res:0,ri:0,relF:0,K:0,rel:0,br:100,stake:0,pay:0,before:0,pk:-1,tk:0,rollT:0,hb:0,hasBall:false,launched:false,big:false,hit:null,lt:0,q:1};
  cgRlSize();cgRlRender();cgRlHist();
}
function cgRlSize(){var b=CG.rl;if(!b)return;var q=CG.q2;b.cv.width=Math.round(340*q);b.cv.height=Math.round(340*q);b.q=q;cgWheelDraw()}
function cgRlCell(k,lab,cls,r,c,rs,cs){
  var b=CG.rl,a=b.bets[k]||0,hit=b.hit&&b.hit[k]?' hit':'',chip='';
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
function cgRlUi(){
  var b=CG.rl;if(!b)return;
  var t=cgRlTotal();$('cgRlTot').textContent=cgW(t);
  var sp=$('cgSpin');sp.disabled=CG.busy||t<=0;sp.className='cgSpin sm'+(t>0&&t>=(R.wallet+t)*.5?' allin':'');
  var bs=CG.el.querySelectorAll('.cgRlBtn button, .cgChipB'),i,lock=CG.busy;
  for(i=0;i<bs.length;i++){var a=bs[i].getAttribute('data-a');if(a==='spin')continue;if(a==='chip'){bs[i].disabled=lock||(CG_CHIPS[+bs[i].getAttribute('data-v')]>R.wallet&&b.chip!==+bs[i].getAttribute('data-v'));continue}bs[i].disabled=lock}
}
function cgRlHist(){
  var H=R.casino.hist,h='',i;for(i=Math.max(0,H.length-12);i<H.length;i++)h+='<span class="'+cgRlCol(H[i])+'">'+H[i]+'</span>';
  $('cgHist').innerHTML=h||'<small>기록 없음</small>';
}
function cgRlNew(){var b=CG.rl;if(b.ph==='done'){b.bets={};b.log=[];b.hit=null;b.ph='bet';var r=$('cgRes');r.hidden=true;$('cgMsg').textContent='칩을 올려 베팅하세요';$('cgMsg').className='cgMsg'}}
function cgRlAct(a,v){
  var b=CG.rl;if(!b)return;
  if(CG.busy&&a!=='spin')return;
  switch(a){
    case 'chip':b.chip=+v;CGS.click();cgRlRender();break;
    case 'bet':cgRlPlace(v);break;
    case 'undo':cgRlNew();if(b.ph==='bet'&&b.log.length){var l=b.log.pop();b.bets[l.k]-=l.a;if(b.bets[l.k]<=0)delete b.bets[l.k];R.wallet+=l.a;CGS.chip();cgRlRender();cgBetUi()}break;
    case 'clear':cgRlNew();if(b.ph==='bet'&&b.log.length){R.wallet+=cgRlTotal();b.bets={};b.log=[];CGS.chip();cgRlRender();cgBetUi()}break;
    case 'rebet':cgRlNew();if(b.ph!=='bet'||!b.last)break;
      var tt=0,k;for(k in b.last)tt+=b.last[k];
      if(tt>R.wallet){toast('칩이 부족합니다','#e0533f');break}
      for(k in b.last){b.bets[k]=(b.bets[k]||0)+b.last[k];b.log.push({k:k,a:b.last[k]})}R.wallet-=tt;CGS.chip();cgRlRender();cgBetUi();break;
    case 'x2':cgRlNew();if(b.ph!=='bet')break;
      var t2=cgRlTotal();if(t2<=0)break;if(t2>R.wallet){toast('칩이 부족합니다','#e0533f');break}
      Object.keys(b.bets).forEach(function(kk){var a2=b.bets[kk];b.bets[kk]+=a2;b.log.push({k:kk,a:a2})});R.wallet-=t2;CGS.chip();cgRlRender();cgBetUi();break;
    case 'spin':cgRlSpin();break;
  }
}
function cgRlPlace(k){
  var b=CG.rl;cgRlNew();if(b.ph!=='bet'||CG.busy)return;
  var amt=Math.min(CG_CHIPS[b.chip],Math.floor(R.wallet));if(amt<=0){toast('칩이 부족합니다','#e0533f');return}
  b.bets[k]=(b.bets[k]||0)+amt;R.wallet-=amt;b.log.push({k:k,a:amt});CGS.chip();cgRlRender();cgBetUi();
}
function cgRlRemove(k){
  var b=CG.rl;if(!b||b.ph!=='bet'||CG.busy)return;
  for(var i=b.log.length-1;i>=0;i--)if(b.log[i].k===k){var l=b.log.splice(i,1)[0];b.bets[k]-=l.a;if(b.bets[k]<=0)delete b.bets[k];R.wallet+=l.a;CGS.chip();cgRlRender();cgBetUi();return}
}
function cgRlSpin(){
  var b=CG.rl;if(CG.busy||b.ph!=='bet')return;
  var tot=cgRlTotal();if(tot<=0){toast('먼저 칩을 올려 주세요','#e8a33a');return}
  var n=Math.floor(Math.random()*37),idx=CG_WHEEL.indexOf(n),step=TAU/37;
  b.res=n;b.ri=idx;b.stake=tot;b.before=R.wallet+tot;b.pay=cgRlPay(b.bets,n);b.last={};for(var k in b.bets)b.last[k]=b.bets[k];
  b.relF=idx*step;b.K=TAU*6.2;b.big=tot>=b.before*.25;b.T=6.4+Math.min(2.6,tot/b.before*3);
  b.t=-.9;b.omega=5;b.ph='spin';b.hasBall=false;b.launched=false;b.pk=-1;b.hb=0;b.hit=null;
  CG.busy=true;$('cgRes').hidden=true;$('cgMsg').textContent='베팅 마감!';$('cgMsg').className='cgMsg tens';
  CGS.bell();cgNoise(.35,.14,600,0,'lowpass');cgRlRender();cgRlUi();
}
function cgRlUpdate(dt){
  var b=CG.rl,step=TAU/37;
  if(b.ph==='spin'){
    b.t+=dt;
    if(b.t<0){b.wa+=b.omega*dt}
    else{
      if(!b.launched){b.launched=true;b.hasBall=true;cgNoise(.3,.2,900);cgTone(500,.22,.08,'triangle',0,900);$('cgMsg').textContent='공이 돈다…'}
      var u=Math.min(1,b.t/b.T);
      b.omega=.55+4.45*Math.pow(1-u,2);b.wa+=b.omega*dt;
      b.rel=b.relF+b.K*Math.pow(1-u,2.6);
      var v=Math.max(0,Math.min(1,(u-.5)/.38));
      b.br=140-40*(1-Math.pow(1-v,2.2))+((v>0&&v<1)?Math.pow(1-v,1.3)*Math.abs(Math.sin(v*Math.PI*5.5))*14:0);
      var pk=Math.floor(b.rel/step+.5);
      if(pk!==b.pk){b.pk=pk;if(u>.45&&CG.t>b.tk){b.tk=CG.t+.035;CGS.tick(380+700*Math.pow(1-u,.7))}}
      if(u<.55&&CG.t>b.rollT){b.rollT=CG.t+.11;cgNoise(.1,.05,500+Math.random()*300,0,'lowpass')}
      if(b.big&&u>.6){b.hb-=dt;if(b.hb<=0){b.hb=.62-.3*u;CGS.heart(.8+u*.4)}}
      if(u>.8&&u<1){var tp=(u-.8)/.2;$('cgMsg').textContent=tp>.55?'…!':'점점 느려진다…'}
      if(u>=1){b.ph='land';b.lt=0;b.rel=b.relF;b.br=100;CGS.stop();cgTone(240,.12,.12,'square');cgNoise(.08,.2,1500);cgShake()}
    }
  }else if(b.ph==='land'){
    b.lt+=dt;b.omega+=(.35-b.omega)*Math.min(1,dt*1.2);b.wa+=b.omega*dt;
    if(b.lt>.2&&$('cgRes').hidden){var r=$('cgRes'),c=cgRlCol(b.res);r.hidden=false;r.className='cgRes '+c;r.textContent=b.res;$('cgMsg').textContent=b.res+' '+(c==='r'?'RED':c==='b'?'BLACK':'GREEN')}
    if(b.lt>=1.1)cgRlSettle();
  }else{b.omega+=(.35-b.omega)*Math.min(1,dt);b.wa+=b.omega*dt;if(b.hasBall){b.rel=b.relF;b.br=100}}
  cgWheelDraw();
}
function cgRlSettle(){
  var b=CG.rl,n=b.res;
  b.ph='done';CG.busy=false;R.wallet+=b.pay;
  var H=R.casino.hist;H.push(n);if(H.length>40)H.shift();cgRlHist();
  b.hit={};for(var k in b.bets)if(cgRlMul(k,n)>0)b.hit[k]=1;
  b.hit['n'+n]=b.hit['n'+n]||0;
  cgRlRender();
  var cell=CG.el.querySelector('[data-k="n'+n+'"]');if(cell)cell.classList.add('hit');
  var msg=$('cgMsg');
  if(b.pay>b.stake){msg.textContent=n+' 당첨! +'+cgW(b.pay-b.stake);msg.className='cgMsg win'}
  else if(b.pay>0){msg.textContent=n+' · 본전 근처 '+cgW(b.pay);msg.className='cgMsg'}
  else{msg.textContent=n+' · 전부 잃었습니다 −'+cgW(b.stake);msg.className='cgMsg lose'}
  var near=b.pay<=0&&Object.keys(b.bets).some(function(kk){if(kk.charAt(0)!=='n')return false;var d=Math.abs(CG_WHEEL.indexOf(+kk.slice(1))-b.ri);return d===1||d===36});
  if(near){msg.textContent+=' · 바로 옆 칸이었다!';CGS.groan()}
  cgResult(b.stake,b.pay,n+(cgRlCol(n)==='r'?' RED':cgRlCol(n)==='b'?' BLACK':' ZERO'),'cgWheel',b.before);
  cgRlUi();cgBetUi();
}
function cgRlFlush(){
  var b=CG.rl;
  if(b.ph==='bet'){var t=cgRlTotal();if(t>0){R.wallet+=t;b.bets={};b.log=[]}}
  else if(b.ph==='spin'||b.ph==='land'){R.wallet+=b.pay;R.casino.hist.push(b.res);b.ph='done';CG.busy=false;R.casino.spins++;R.casino.net=(R.casino.net||0)+b.pay-b.stake;if(b.pay-b.stake>(R.casino.best||0))R.casino.best=b.pay-b.stake;if(b.pay>b.stake)cgHeatAdd(b.pay-b.stake)}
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
    if((b.ph==='land'||b.ph==='done')&&i===b.ri&&b.hasBall){cx.fillStyle='rgba(255,226,120,'+(.25+.4*pulse)+')';cx.fill();cx.strokeStyle='rgba(255,230,120,'+(.6+.4*pulse)+')';cx.lineWidth=2.5;cx.stroke()}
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
