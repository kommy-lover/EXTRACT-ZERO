'use strict';
/* ============ v362 카지노 본격 도박 — 공통 틀 · 소리 · 이펙트 · 슬롯머신 ============
   머신(E)에 앉으면 전체 화면 도박 UI(#cg)가 열린다. 게임 시간은 계속 흐르고, 피격·경계 전환·총성이 나면 자리에서 쫓겨난다.
   베팅한 칩은 R.wallet 에서 바로 빠지고, 이긴 돈은 연출이 끝난 뒤 들어온다. 도중에 쫓겨나도 이미 정해진 결과는 즉시 정산된다.
   룰렛·블랙잭은 game-11.js. 주목도(heat): 큰돈을 따면 오르고 100% 가 되면 카지노 경비가 적대로 돌아선다 (CG_HEAT_ON 으로 끌 수 있음). */
var CG_MIN=5000,CG_STEPS=[5000,10000,20000,50000,100000,200000,500000,1000000,2000000,5000000];
var CG_HEAT_ON=true,CG_HEAT_K=1/10000,CG_HEAT_DECAY=1.2; /* 순이익 ₩1,000,000 = 주목도 100% · 초당 1.2% 식음 */
var CG={open:false,kind:'',c:null,t:0,last:0,raf:0,q:[],busy:false,shown:0,hp0:0,hot0:false,alertAt:0,bet:CG_MIN,fx:[],rays:null,rain:null,el:null,fit:1,fxw:800,fxh:600,dpr:1,q2:1,cn:0,sl:null,rl:null,bj:null,hv:0};

/* ---------- 소리 (설정의 효과음 on/off·볼륨을 따른다) ---------- */
function cgA(){return (SET.snd.all&&SET.snd.fx)?actx():null}
function cgTone(f,len,vol,type,delay,f2){
  var a=cgA();if(!a)return;vol*=SET.snd.fv/100;if(vol<.002)return;
  try{var t=a.currentTime+(delay||0),o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+len);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+len);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+len+.03)}catch(e){}
}
function cgNoise(len,vol,freq,delay,type){
  var a=cgA();if(!a||!noiseBuf)return;vol*=SET.snd.fv/100;if(vol<.002)return;
  try{var t=a.currentTime+(delay||0),s=a.createBufferSource();s.buffer=noiseBuf;var f=a.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=1.1;var g=a.createGain();
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0005,t+len);s.connect(f);f.connect(g);g.connect(a.destination);s.start(t);s.stop(t+Math.min(len,.38)+.03)}catch(e){}
}
var CGS={
  chip:function(){cgNoise(.05,.2,3400);cgTone(980,.05,.05,'triangle')},
  card:function(){cgNoise(.1,.22,2600,0,'highpass')},
  tick:function(f){cgTone(f||1700,.025,.05,'square')},
  stop:function(){cgTone(160,.15,.18,'sine',0,60);cgNoise(.05,.2,900)},
  lever:function(){cgTone(260,.3,.1,'sawtooth',0,700);cgNoise(.22,.14,1200,.02)},
  coin:function(d){d=d||0;cgTone(1568,.09,.06,'triangle',d);cgTone(2349,.14,.05,'triangle',d+.05)},
  heart:function(v){v=v||1;cgTone(62,.17,.55*v,'sine',0,40);cgTone(54,.13,.4*v,'sine',.17,36)},
  bell:function(){cgTone(1760,.8,.07,'sine');cgTone(2637,.6,.045,'sine')},
  click:function(){cgTone(2400,.03,.04,'square');cgNoise(.03,.1,2000)},
  lose:function(){cgTone(260,.55,.12,'sawtooth',0,90);cgTone(196,.65,.1,'sawtooth',.14,70);cgNoise(.4,.1,320,0,'lowpass')},
  groan:function(){cgTone(330,.5,.08,'triangle',0,150)},
  win:function(tier){
    var seq=[523,659,784,1047,1319,1568,2093,1568,2093,2637,3136,2637,3136,4186],cnt=tier>=4?14:tier===3?10:tier===2?6:3,sp=tier>=4?.07:.09,i;
    for(i=0;i<cnt;i++)cgTone(seq[i],.2,.07,'square',i*sp);
    if(tier>=2)for(i=0;i<tier*5;i++)CGS.coin(.15+i*.06);
    if(tier>=4){cgTone(130,1.4,.12,'sawtooth',0,260);cgTone(98,1.6,.1,'sawtooth',0,196)}
  }
};

/* ---------- 작은 도구 ---------- */
function cgW(n){return '₩'+fmt(n)}
function cgK(n){return n>=1e6?(Math.round(n/1e5)/10)+'M':n>=1e3?(Math.round(n/100)/10)+'K':String(n)}
function cgAfter(sec,fn){CG.q.push({at:CG.t+sec,fn:fn})}
function cgPosOf(id){var e=$(id),s=CG.el.getBoundingClientRect(),r=e?e.getBoundingClientRect():null;return r?{x:r.left-s.left+r.width/2,y:r.top-s.top+r.height/2}:{x:s.width/2,y:s.height/2}}
function cgBanner(txt,sub,tier){var b=$('cgBanner');b.className='';b.innerHTML='<b>'+txt+'</b>'+(sub?'<small>'+sub+'</small>':'');void b.offsetWidth;b.className='on t'+tier}
function cgFlash(col){var f=$('cgFlash');f.style.background=col;f.className='';void f.offsetWidth;f.className='on'}
function cgShake(){var f=$('cgIn');f.classList.remove('shk');void f.offsetWidth;f.classList.add('shk')}
function cgFloat(txt,p,cls){var d=document.createElement('div');d.className='cgFl '+(cls||'');d.textContent=txt;d.style.left=p.x+'px';d.style.top=p.y+'px';CG.el.appendChild(d);setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d)},1900)}

/* v366: 배너·번쩍임 요소는 창을 닫아도 남아 있어서, 다시 열면(display 가 켜지면) 직전 애니메이션이 처음부터 재생된다 → 열 때 지운다 */
function cgFxReset(){
  var b=$('cgBanner');b.className='';b.innerHTML='';$('cgFlash').className='';$('cgIn').classList.remove('shk');$('cgFit').classList.remove('dip');
  var a=CG.el.querySelectorAll('.cgFl');for(var i=0;i<a.length;i++)a[i].parentNode.removeChild(a[i]);
}

/* ---------- 이펙트 캔버스 (코인 · 반짝임 · 후광) ---------- */
function cgCoin(x,y,vx,vy){CG.fx.push({k:'c',x:x,y:y,vx:vx,vy:vy,r:Math.random()*6.28,vr:rnd(-12,12),life:rnd(1.5,2.8),t:0,s:rnd(7,13)})}
function cgBurst(x,y,n,pow){for(var i=0;i<n;i++){var a=-Math.PI/2+rnd(-1.2,1.2),sp=rnd(.35,1)*pow;cgCoin(x,y,Math.cos(a)*sp,Math.sin(a)*sp)}
  for(i=0;i<n/2;i++){var b=rnd(0,TAU),s2=rnd(60,300);CG.fx.push({k:'s',x:x,y:y,vx:Math.cos(b)*s2,vy:Math.sin(b)*s2,r:0,vr:0,life:rnd(.4,1),t:0,s:rnd(3,7)})}}
function cgRain(n,sec){CG.rain={left:n,rate:n/sec,acc:0}}
function cgFxStep(dt){
  var f=CG.fx,i,p,cx=CG.fxx,d=CG.dpr;if(!cx)return;
  if(CG.rain&&CG.rain.left>0){var nn=CG.rain.rate*dt+CG.rain.acc;CG.rain.acc=nn%1;nn=Math.floor(nn);for(i=0;i<nn&&CG.rain.left>0;i++){CG.rain.left--;cgCoin(rnd(0,CG.fxw),rnd(-90,-10),rnd(-80,80),rnd(60,260))}}
  for(i=f.length-1;i>=0;i--){p=f[i];p.t+=dt;if(p.t>p.life||p.y>CG.fxh+80){f.splice(i,1);continue}
    p.vy+=(p.k==='s'?260:1500)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;
    if(p.k==='c'&&p.y>CG.fxh-10&&p.vy>0){p.vy*=-.32;p.vx*=.7;p.y=CG.fxh-10}}
  cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,CG.fxw,CG.fxh);
  if(CG.rays){var ry=CG.rays;ry.t+=dt;var ra=Math.min(1,ry.t*3)*Math.max(0,1-ry.t/ry.dur);
    if(ra<=0)CG.rays=null;else{cx.save();cx.translate(CG.fxw/2,CG.fxh*.46);cx.rotate(ry.t*.5);cx.globalAlpha=ra*.5;
      var R0=Math.hypot(CG.fxw,CG.fxh),gr=cx.createRadialGradient(0,0,10,0,0,R0*.6);gr.addColorStop(0,'rgba(255,230,140,.95)');gr.addColorStop(1,'rgba(255,200,60,0)');cx.fillStyle=gr;
      for(i=0;i<14;i++){cx.rotate(TAU/14);cx.beginPath();cx.moveTo(0,0);cx.lineTo(R0,-R0*.075);cx.lineTo(R0,R0*.075);cx.closePath();cx.fill()}cx.restore()}}
  for(i=0;i<f.length;i++){p=f[i];cx.globalAlpha=Math.min(1,(p.life-p.t)*3);
    if(p.k==='c'){var sx=Math.abs(Math.cos(p.r))*.88+.12;cx.save();cx.translate(p.x,p.y);cx.scale(sx,1);
      cx.fillStyle='#f0c040';cx.beginPath();cx.arc(0,0,p.s,0,TAU);cx.fill();cx.strokeStyle='#a77b10';cx.lineWidth=1.4;cx.stroke();
      cx.fillStyle='#ffe58a';cx.beginPath();cx.arc(-p.s*.2,-p.s*.2,p.s*.45,0,TAU);cx.fill();cx.restore()}
    else{cx.globalCompositeOperation='lighter';cx.fillStyle='#ffe9a0';var z=p.s*(1-p.t/p.life);cx.fillRect(p.x-z/2,p.y-z/2,z,z);cx.globalCompositeOperation='source-over'}}
  cx.globalAlpha=1;
}

/* ---------- 열기 · 닫기 · 감시 ---------- */
function cgBuild(){
  if(CG.el)return;
  var d=document.createElement('div');d.id='cg';d.hidden=true;
  d.innerHTML='<div id="cgFit"><div id="cgIn"><div id="cgTop"><b id="cgTitle"></b><span class="cgBox">칩 <b id="cgChips">₩0</b></span>'+
    '<span class="cgBox" title="큰돈을 따면 오릅니다. 100% 가 되면 경비가 적대로 돌아섭니다">주목도 <i class="cgBar"><u id="cgHeatB"></u></i></span>'+
    '<span class="cgBox" id="cgSt"></span><span class="cgBox">남은 시간 <b id="cgTm"></b></span>'+
    '<button type="button" id="cgLv" data-a="leave">일어나기 <kbd>Esc</kbd></button></div>'+
    '<div id="cgBody"></div><div id="cgFoot">시간은 계속 흐릅니다 · 총성이 울리거나 피격되면 자리에서 쫓겨납니다 · 큰돈을 따면 경비가 주목합니다</div></div></div>'+
    '<canvas id="cgFx"></canvas><div id="cgBanner"></div><div id="cgFlash"></div>';
  $('stage').appendChild(d);CG.el=d;CG.fxx=$('cgFx').getContext('2d');
  d.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b||b.disabled)return;cgAct(b.getAttribute('data-a'),b.getAttribute('data-v'))});
  d.addEventListener('contextmenu',function(e){e.preventDefault();var b=e.target.closest('[data-k]');if(b&&CG.kind==='rl')cgRlRemove(b.getAttribute('data-k'))});
  ['touchstart','touchmove','touchend','pointerdown','pointermove','pointerup','mousedown'].forEach(function(ev){d.addEventListener(ev,function(e){e.stopPropagation()})});
  window.addEventListener('resize',cgFitUpdate);
  window.addEventListener('keydown',cgKey,true);
}
function cgFitUpdate(){
  if(!CG.el||CG.el.hidden)return;
  var st=$('stage'),w=st.clientWidth||innerWidth,h=st.clientHeight||innerHeight,k=Math.min(w/1000,h/620,1.4),c=$('cgFx'),d=Math.min(2,window.devicePixelRatio||1);
  CG.fit=k;$('cgFit').style.transform='scale('+k+')';
  CG.fxw=w;CG.fxh=h;CG.dpr=d;c.width=Math.round(w*d);c.height=Math.round(h*d);c.style.width=w+'px';c.style.height=h+'px';
  CG.q2=Math.min(3,d*k);
  if(CG.kind==='sl')cgSlSize();else if(CG.kind==='rl')cgRlSize();
}
function cgOpen(c){
  if(CG.open||c.broke||!R||!R.casino||state!=='raid'||paused||P.downed)return;
  if(R.wallet<=0&&!(c.rl&&casRlStake()>0)){toast('칩이 없습니다 · 지참금을 챙겨 오거나 제한구역 금고에서 현금을 구하세요','#e0533f');c.cd=1.5;return}
  cgBuild();
  CG.open=true;CG.c=c;CG.kind=c.bj?'bj':c.rl?'rl':'sl';CG.busy=false;CG.q=[];CG.fx=[];CG.rain=null;CG.rays=null;CG.alertAt=0;
  CG.w0=R.wallet; /* v369: 앉아 있는 동안 잃은 돈을 기기별로 누적 */
  CG.hp0=P.hp;CG.hot0=!!R.casino.hot;CG.shown=R.wallet;CG.cn=0;CG.t=0;CG.last=performance.now();
  for(var k in keys)keys[k]=false;mouse.down=false;mouse.r=false;mouse.press=false;
  if(TI.on){TI.moveId=null;TI.aimId=null;TI.mx=0;TI.my=0;TI.fire=false;TI.sprint=false}
  var T=$('cgTitle'),B=$('cgBody');
  if(CG.kind==='sl'){T.textContent='LUCKY 777 슬롯머신';B.innerHTML=cgSlHtml()}
  else if(CG.kind==='rl'){T.textContent='유러피언 룰렛 · 37칸';B.innerHTML=cgRlHtml()}
  else{T.textContent='블랙잭 · 딜러는 17에서 멈춤';B.innerHTML=cgBjHtml()}
  $('cg').classList.remove('broke');cgFxReset();
  CG.el.hidden=false;cgFitUpdate();
  if(CG.kind==='sl')cgSlInit();else if(CG.kind==='rl')cgRlInit();else cgBjInit();
  cgBetUi();CGS.bell();
  CG.raf=requestAnimationFrame(cgLoop);
}
function cgFlush(){ /* 이미 정해진 결과는 닫을 때 즉시 정산 */
  if(!R||!R.casino)return;
  if(CG.kind==='sl'&&CG.sl)cgSlFlush();else if(CG.kind==='bj'&&CG.bj)cgBjFlush();
}
function cgClose(why){
  if(!CG.open)return;
  try{cgFlush()}catch(e){}
  CG.open=false;CG.q=[];cancelAnimationFrame(CG.raf);CG.el.hidden=true;$('cgBody').innerHTML='';CG.sl=CG.rl=CG.bj=null;
  var c=CG.c;CG.c=null;if(c){c.cd=.4;if(R&&R.casino&&!c.rl)c.lost=(c.lost||0)+(CG.w0-R.wallet)}
  if(R&&R.casino&&R.casino.heat>=100&&!R.casino.hot&&CG_HEAT_ON)casHot('거액 당첨 — 경비가 눈치챘습니다',false);
  if(why)toast(why,'#e0533f');
}
function cgGuard(){
  var C=R&&R.casino;
  if(!R||state!=='raid'||!C||!P||P.downed||paused){cgClose(null);return}
  if(P.hp>CG.hp0)CG.hp0=P.hp;
  if(P.hp<CG.hp0-.5){cgClose('피격! 자리에서 일어납니다');return}
  if(C.hot&&!CG.hot0){cgClose('경계 상태! 자리에서 일어납니다');return}
  if(CG.alertAt&&CG.t>=CG.alertAt){CG.alertAt=0;casHot('거액 당첨 — 경비가 눈치챘습니다',false)}
}
function cgLoop(ts){
  if(!CG.open)return;
  CG.raf=requestAnimationFrame(cgLoop);
  var dt=Math.min(.05,Math.max(0,(ts-CG.last)/1000));CG.last=ts;CG.t+=dt;
  try{
    cgGuard();if(!CG.open)return;
    for(var i=0;i<CG.q.length;){if(CG.q[i].at<=CG.t){var qq=CG.q.splice(i,1)[0];qq.fn();if(!CG.open)return}else i++}
    if(CG.kind==='sl')cgSlUpdate(dt);else if(CG.kind==='rl')cgRlUpdate(dt);else cgBjUpdate(dt);
    cgFxStep(dt);cgTopUpdate(dt);
  }catch(e){window.__xzErr&&window.__xzErr('카지노',e)}
}
function cgTopUpdate(dt){
  var C=R.casino,tgt=Math.max(0,R.wallet);
  if(Math.abs(tgt-CG.shown)<1)CG.shown=tgt;
  else{var st=(tgt-CG.shown)*Math.min(1,dt*(tgt>CG.shown?5:9));CG.shown+=st;if(st>0&&CG.t>CG.cn){CG.cn=CG.t+.07;cgTone(1900+Math.random()*500,.04,.035,'triangle')}}
  var tx=cgW(Math.round(CG.shown));if(CG.shTx!==tx){CG.shTx=tx;$('cgChips').textContent=tx}
  var h=Math.min(100,C.heat||0),hb=$('cgHeatB');hb.style.width=h+'%';hb.className=h>=80?'hi':h>=50?'mid':'';
  var s=C.hot?'경계 중':'평온',sc=$('cgSt');if(sc.textContent!==s){sc.textContent=s;sc.className='cgBox '+(C.hot?'hot':'calm')}
  var t=Math.max(0,R.time),m=Math.floor(t/60),ss=Math.floor(t%60),tm=(m<10?'0':'')+m+':'+(ss<10?'0':'')+ss,te=$('cgTm');if(te.textContent!==tm){te.textContent=tm;te.className=t<180?'low':''}
  if(CG.hv>=0){}
}
function cgHeatAdd(p){
  if(!CG_HEAT_ON||p<=0)return;
  var C=R.casino,o=C.heat||0,n=Math.min(100,o+p*CG_HEAT_K);C.heat=n;
  if(o<60&&n>=60){toast('경비가 당신을 지켜보고 있습니다 · 주목도 '+Math.round(n)+'%','#e8a33a');cgTone(220,.5,.1,'sawtooth',0,180)}
  if(n>=100&&!C.hot){if(CG.open){if(!CG.alertAt)CG.alertAt=CG.t+3.6}else casHot('거액 당첨 — 경비가 눈치챘습니다',false)}
}
/* 한 판 정산: 통계 · 이펙트 · 주목도 (stake=걸린 돈, payout=돌려받는 총액, before=판 시작 때 칩) */
function cgResult(stake,payout,label,elId,before){
  var C=R.casino,profit=payout-stake,m=stake>0?payout/stake:0,all=stake>=before*.95&&before>0,big=stake>=before*.25&&stake>=CG_MIN*2;
  C.spins++;C.net=(C.net||0)+profit;if(profit>(C.best||0))C.best=profit;
  var p=cgPosOf(elId||'cgChips'),tier=0;
  if(profit>0){
    tier=m>=40?4:m>=10?3:m>=3?2:1;
    if(profit>=3e6)tier=Math.max(tier,4);else if(profit>=1e6)tier=Math.max(tier,3);
    if(all||(big&&m>=2))tier=Math.max(tier,3);
    cgWinFx(tier,profit,payout,p,all,label);cgHeatAdd(profit);
  }else if(profit<0)cgLoseFx(-profit,stake,before,p);
  else{cgFloat('본전',p,'push');CGS.click()}
  if(R.wallet<=0&&CG.open&&!casRlStake()){cgAfter(1.2,function(){$('cg').classList.add('broke');cgBanner('파산','칩을 모두 잃었습니다',0);CGS.lose()});cgAfter(4.2,function(){cgClose('칩을 모두 잃었습니다')})}
  return tier;
}
function cgWinFx(tier,profit,payout,p,all,label){
  var names=['','WIN','NICE WIN!','BIG WIN!!','JACKPOT!!!'];
  CGS.win(tier);
  cgBurst(p.x,p.y,[0,12,36,90,160][tier],[0,420,620,820,980][tier]);
  cgFloat('+'+cgW(profit),p,'win t'+tier);
  if(tier>=2)cgBanner(all?'ALL-IN 성공!':names[tier],(label?label+' · ':'')+'+'+cgW(profit),tier);
  if(tier>=3){cgRain(tier===3?70:170,tier===3?2.2:5.5);cgFlash('rgba(255,214,90,.5)');cgShake()}
  if(tier>=4){CG.rays={t:0,dur:6.5};cgAfter(.45,function(){cgFlash('rgba(255,240,170,.55)');cgShake()});cgAfter(.95,function(){cgFlash('rgba(255,200,70,.5)')})}
  var cab=$('cgCab');if(cab){cab.classList.add('win');cgAfter(tier>=3?5:2.4,function(){var c2=$('cgCab');if(c2)c2.classList.remove('win')})}
  cgWorldFx(tier,profit);
}
function cgLoseFx(loss,stake,before,p){
  var heavy=stake>=before*.5&&stake>=CG_MIN*3,all=stake>=before*.95;
  CGS.lose();cgFloat('−'+cgW(loss),p,'lose');
  if(heavy){cgFlash('rgba(190,20,20,.5)');cgShake();cgBanner(all?'전액 상실':'큰 손실','−'+cgW(loss),0);var f=$('cgFit');f.classList.add('dip');cgAfter(1.4,function(){f.classList.remove('dip')})}
}
function cgWorldFx(tier,profit){ /* 맵 위의 머신에서도 코인이 터진다 */
  var c=CG.c;if(!c||tier<=0)return;
  var n=[0,6,16,40,90][tier],i;
  for(i=0;i<n;i++){var a=rnd(0,TAU),s=rnd(40,230);parts.push({x:c.x,y:c.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,life:rnd(.5,1.3),col:Math.random()<.6?'#f0c040':'#fff3b0'})}
  c.glow=[0,1.5,3,6,10][tier];addFloater(c.x,c.y-26,'+₩'+fmt(profit),'#f0c040');
  if(tier>=3)shake=Math.max(shake,tier*1.4);
}

/* ---------- 입력 (열려 있는 동안 게임 키 입력을 전부 가로챈다) ---------- */
function cgKey(e){
  if(!CG.open)return;
  var k=e.code;
  if(/^F\d+$/.test(k)||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(k==='Escape'){if(!e.repeat)cgAct('leave');return}
  if(k==='ArrowUp'||k==='ArrowRight'||k==='Equal'||k==='NumpadAdd'){cgAct('bp');return}
  if(k==='ArrowDown'||k==='ArrowLeft'||k==='Minus'||k==='NumpadSubtract'){cgAct('bm');return}
  if(e.repeat)return;
  if(CG.kind==='sl'){
    if(k==='Space'||k==='Enter')cgAct('spin');else if(k==='KeyR')cgAct('ddR');else if(k==='KeyB')cgAct('ddB');else if(k==='KeyC')cgAct('collect')}
  else if(CG.kind==='rl'){
    if(k==='KeyZ'||k==='Backspace')cgAct('undo');else if(k==='KeyX')cgAct('clear');else if(k==='KeyV')cgAct('rebet');else if(k==='KeyD')cgAct('x2');
    else if(/^Digit[1-6]$/.test(k))cgAct('chip',String(+k.slice(5)-1))}
  else{
    if(k==='Space'||k==='Enter')cgAct('deal');else if(k==='KeyH')cgAct('hit');else if(k==='KeyS')cgAct('stand');else if(k==='KeyD')cgAct('dbl')}
}
function cgAct(a,v){
  if(!CG.open)return;
  switch(a){
    case 'leave':cgClose(null);return;
    case 'bm':case 'bp':case 'bq':if(cgBetLocked())return;cgBetMove(a,v);return;
  }
  if(CG.kind==='sl')cgSlAct(a,v);else if(CG.kind==='rl')cgRlAct(a,v);else cgBjAct(a,v);
}

/* ---------- 베팅 (슬롯 · 블랙잭 공용) ---------- */
function cgBetMax(){return Math.max(0,Math.floor(R.wallet))}
function cgBetFix(){var m=cgBetMax();if(m<=0)CG.bet=0;else if(m<CG_MIN)CG.bet=m;else CG.bet=Math.max(CG_MIN,Math.min(Math.floor(CG.bet/1000)*1000||CG_MIN,m));return CG.bet}
function cgBetLocked(){return CG.kind==='rl'||CG.busy||(CG.kind==='bj'&&CG.bj&&CG.bj.ph!=='bet'&&CG.bj.ph!=='end')}
function cgBetMove(a,v){
  var m=cgBetMax(),b=cgBetFix(),i,nb=b;if(m<=0)return;
  if(a==='bp'){nb=m;for(i=0;i<CG_STEPS.length;i++)if(CG_STEPS[i]>b){nb=Math.min(CG_STEPS[i],m);break}}
  else if(a==='bm'){nb=Math.min(CG_MIN,m);for(i=CG_STEPS.length-1;i>=0;i--)if(CG_STEPS[i]<b){nb=CG_STEPS[i];break}}
  else{var f=v==='min'?0:v==='q'?.25:v==='h'?.5:1;nb=f>=1?m:Math.max(Math.min(CG_MIN,m),Math.min(m,Math.round(m*f/1000)*1000))}
  CG.bet=nb;CGS.chip();cgBetUi();
}
function cgBetUi(){
  var e=$('cgBetV');if(!e)return;
  var m=cgBetMax(),b=cgBetFix(),pct=m>0?Math.round(b/m*100):0;
  e.textContent=cgW(b);e.className=b>=m&&m>0?'allin':b>=m*.5?'big':'';
  var s=$('cgBetS');if(s)s.textContent=m>0?(b>=m?'ALL-IN · 칩 전부를 겁니다':'칩의 '+pct+'%'):'칩 없음';
  if(CG.kind==='sl')cgSlUi();else if(CG.kind==='bj')cgBjUi();
}
function cgBetHtml(){
  return '<div class="cgBet"><div class="cgBetT">베팅 <small>↑↓ 로 조절</small></div><div class="cgBetRow"><button type="button" data-a="bm">−</button><b id="cgBetV"></b><button type="button" data-a="bp">+</button></div>'+
    '<div class="cgBetQ"><button type="button" data-a="bq" data-v="min">최소</button><button type="button" data-a="bq" data-v="q">¼</button><button type="button" data-a="bq" data-v="h">½</button><button type="button" data-a="bq" data-v="all" class="allinb">ALL-IN</button></div><div class="cgBetS" id="cgBetS"></div></div>';
}

/* ============ 슬롯머신 ============ */
var CG_PAY3=[8,10,16,35,70,180],CG_PAYC2=2,CG_PAYC1=1; /* 3개 일치 배당 (체리·레몬·종·BAR·다이아·777) · 체리 2개 · 첫 릴 체리  → 환수율 약 94% */
var CG_SYMN=['체리','레몬','골든벨','BAR','다이아','777'];
var CG_STRIP=(function(){var base=[0,0,0,0,0,1,1,1,1,1,2,2,2,2,2,3,3,3,3,4,4,4,5,5],ks=[5,7,11],o=[];for(var r=0;r<3;r++){var a=[];for(var i=0;i<24;i++)a.push(base[(i*ks[r])%24]);o.push(a)}return o})();
function cgSlPay(ids){
  var a=ids[0],b=ids[1],c=ids[2];
  if(a===b&&b===c)return {mul:CG_PAY3[a],name:a===5?'777 잭팟':CG_SYMN[a]+' 트리플',hl:[1,1,1],tri:true};
  if(a===0&&b===0)return {mul:CG_PAYC2,name:'체리 더블',hl:[1,1,0]};
  if(a===0)return {mul:CG_PAYC1,name:'체리 본전',hl:[1,0,0]};
  return {mul:0,name:'꽝',hl:[0,0,0]};
}
function cgSym(cx,id,x,y,s,al){
  cx.save();cx.translate(x,y);var k=s/80;cx.scale(k,k);if(al!=null)cx.globalAlpha=al;var g;
  if(id===0){
    cx.strokeStyle='#2e7d32';cx.lineWidth=4;cx.beginPath();cx.moveTo(-14,12);cx.quadraticCurveTo(-8,-22,10,-32);cx.moveTo(16,16);cx.quadraticCurveTo(14,-14,10,-32);cx.stroke();
    cx.fillStyle='#43a047';cx.beginPath();cx.ellipse(18,-32,12,6,-.4,0,TAU);cx.fill();
    [[-18,18],[18,20]].forEach(function(p){g=cx.createRadialGradient(p[0]-5,p[1]-6,2,p[0],p[1],17);g.addColorStop(0,'#ff8a80');g.addColorStop(.35,'#e53935');g.addColorStop(1,'#8e0e12');cx.fillStyle=g;cx.beginPath();cx.arc(p[0],p[1],16,0,TAU);cx.fill()});
  }else if(id===1){
    g=cx.createRadialGradient(-8,-8,4,0,0,38);g.addColorStop(0,'#fff59d');g.addColorStop(.6,'#fdd835');g.addColorStop(1,'#b88a00');cx.fillStyle=g;
    cx.beginPath();cx.moveTo(-36,0);cx.quadraticCurveTo(-24,-30,0,-28);cx.quadraticCurveTo(24,-30,36,0);cx.quadraticCurveTo(24,30,0,28);cx.quadraticCurveTo(-24,30,-36,0);cx.fill();
    cx.fillStyle='#43a047';cx.beginPath();cx.ellipse(30,-14,10,5,-.6,0,TAU);cx.fill();
  }else if(id===2){
    g=cx.createLinearGradient(-26,-30,26,30);g.addColorStop(0,'#fff1a8');g.addColorStop(.5,'#f0b429');g.addColorStop(1,'#a56a00');cx.fillStyle=g;
    cx.beginPath();cx.moveTo(-24,22);cx.quadraticCurveTo(-27,-24,0,-26);cx.quadraticCurveTo(27,-24,24,22);cx.lineTo(34,29);cx.lineTo(-34,29);cx.closePath();cx.fill();
    cx.beginPath();cx.arc(0,-31,5,0,TAU);cx.fill();cx.fillStyle='#8a5a00';cx.beginPath();cx.arc(0,35,6,0,TAU);cx.fill();
  }else if(id===3){
    cx.fillStyle='#14110f';cx.strokeStyle='#e8c14a';cx.lineWidth=4;cx.beginPath();if(cx.roundRect)cx.roundRect(-38,-20,76,40,6);else cx.rect(-38,-20,76,40);cx.fill();cx.stroke();
    cx.fillStyle='#fff';cx.font='900 30px Arial,sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('BAR',0,2);
  }else if(id===4){
    g=cx.createLinearGradient(-34,-30,34,34);g.addColorStop(0,'#b9f3ff');g.addColorStop(.5,'#29b6f6');g.addColorStop(1,'#01579b');cx.fillStyle=g;
    cx.beginPath();cx.moveTo(-34,-8);cx.lineTo(-18,-30);cx.lineTo(18,-30);cx.lineTo(34,-8);cx.lineTo(0,34);cx.closePath();cx.fill();
    cx.strokeStyle='rgba(255,255,255,.75)';cx.lineWidth=2;cx.beginPath();cx.moveTo(-34,-8);cx.lineTo(34,-8);cx.moveTo(-18,-30);cx.lineTo(-8,-8);cx.lineTo(0,34);cx.moveTo(18,-30);cx.lineTo(8,-8);cx.lineTo(0,34);cx.moveTo(-8,-8);cx.lineTo(0,-30);cx.lineTo(8,-8);cx.stroke();
  }else{
    cx.font='900 italic 84px Georgia,serif';cx.textAlign='center';cx.textBaseline='middle';cx.shadowColor='#ff1744';cx.shadowBlur=14;cx.lineWidth=6;cx.strokeStyle='#ffd54f';cx.strokeText('7',0,4);
    cx.shadowBlur=0;g=cx.createLinearGradient(0,-34,0,38);g.addColorStop(0,'#ff8a80');g.addColorStop(.5,'#e53935');g.addColorStop(1,'#8e0000');cx.fillStyle=g;cx.fillText('7',0,4);
  }
  cx.restore();
}
function cgSlHtml(){
  var bulbs='',i;for(i=0;i<16;i++)bulbs+='<i style="animation-delay:'+((i%8)*.11)+'s"></i>';
  return '<div class="cgSl"><div class="cgCab" id="cgCab"><div class="cgMarq">'+bulbs+'</div><div class="cgLogo">LUCKY <span>777</span></div>'+
    '<div class="cgReelBox"><canvas id="cgReels" width="480" height="330"></canvas></div><div class="cgMsg" id="cgMsg">베팅하고 SPIN!</div><div class="cgMarq">'+bulbs+'</div></div>'+
    '<div class="cgSide"><canvas id="cgPayC" width="260" height="200"></canvas>'+cgBetHtml()+
    '<button type="button" class="cgSpin" id="cgSpin" data-a="spin">SPIN <kbd>Space</kbd></button>'+
    '<div class="cgDD" id="cgDD" hidden><div class="cgDDt">더블업 <small id="cgDDn"></small></div><div class="cgDDrow"><div class="cgDDc" id="cgDDc">?</div><div class="cgDDv">받을 돈 <b id="cgDDp"></b><span id="cgDDh"></span></div></div>'+
    '<div class="cgDDb"><button type="button" class="ddr" data-a="ddR">RED <kbd>R</kbd></button><button type="button" class="ddk" data-a="ddB">BLACK <kbd>B</kbd></button><button type="button" class="ddc" data-a="collect">받기 <kbd>C</kbd></button></div></div></div></div>';
}
function cgSlInit(){
  var cv=$('cgReels');
  CG.sl={cv:cv,cx:cv.getContext('2d'),ph:'idle',t:0,reels:[],stops:[0,0,0],ids:[0,0,0],at:[0,0,0],res:null,tens:0,bet:0,before:0,pend:0,dd:0,ddRes:null,ddT:0,ddHist:[],hb:0,hl:null,hlT:0,tk:0,st:0,big:false};
  for(var i=0;i<3;i++)CG.sl.reels.push({pos:Math.floor(Math.random()*24)+24,vel:0,vmax:22,st:'idle',p0:0,tgt:0,dur:1,tt:0,lf:0,bn:9,go:0});
  CG.sl.reels.forEach(function(r){r.lf=Math.floor(r.pos)});
  var pc=$('cgPayC').getContext('2d');pc.clearRect(0,0,260,200);pc.textBaseline='middle';
  var order=[5,4,3,2,1,0];
  order.forEach(function(id,j){var y=18+j*27;for(var n=0;n<3;n++)cgSym(pc,id,28+n*30,y,26);pc.fillStyle=id===5?'#ffd54f':'#f2ead3';pc.font='700 16px sans-serif';pc.textAlign='left';pc.fillText('× '+CG_PAY3[id],128,y);
    pc.fillStyle='#8e8a7a';pc.font='11px sans-serif';pc.fillText(CG_SYMN[id],190,y)});
  pc.fillStyle='#b9b09a';pc.font='11px sans-serif';pc.fillText('체리 2개 ×'+CG_PAYC2+' · 첫 릴 체리 ×'+CG_PAYC1+' (본전) · 당첨 후 더블업 가능',4,186);
  cgSlSize();cgSlUi();cgSlDraw();
}
function cgSlSize(){var s=CG.sl;if(!s)return;var q=CG.q2;s.cv.width=Math.round(480*q);s.cv.height=Math.round(330*q);s.q=q;cgSlDraw()}
function cgSlUi(){
  var s=CG.sl;if(!s)return;
  var sp=$('cgSpin');if(sp){sp.disabled=CG.busy||cgBetMax()<=0;sp.className='cgSpin'+(CG.bet>=cgBetMax()&&cgBetMax()>0?' allin':'')}
  var dd=$('cgDD');if(dd){var show=s.pend>0&&s.ph==='done'&&s.res&&s.res.mul>1;dd.hidden=!show;var pc=$('cgPayC');if(pc)pc.style.display=show?'none':''; /* v376: 더블업 중에는 배당표를 숨겨야 색 버튼이 화면 안에 들어온다 */if(show){$('cgDDp').textContent=cgW(s.pend);$('cgDDn').textContent='('+s.dd+'/5회)';$('cgDDh').textContent=s.dd<5?' → 맞히면 '+cgW(s.pend*2):'';
    var bs=dd.querySelectorAll('button');for(var i=0;i<bs.length;i++)bs[i].disabled=CG.busy||(s.dd>=5&&bs[i].className!=='ddc')}}
  var bb=CG.el.querySelectorAll('.cgBet button');for(var j=0;j<bb.length;j++)bb[j].disabled=CG.busy;
}
function cgSlAct(a,v){
  var s=CG.sl;if(!s)return;
  if(a==='spin')cgSlSpin();
  else if(a==='collect'){if(!CG.busy&&s.pend>0)cgSlCollect(true)}
  else if(a==='ddR')cgSlDd('r');else if(a==='ddB')cgSlDd('b');
}
function cgSlSpin(){
  var s=CG.sl;if(CG.busy)return;
  if(s.pend>0)cgSlCollect(false);
  var m=cgBetMax();if(m<=0){toast('칩이 없습니다','#e0533f');return}
  var bet=cgBetFix(),before=R.wallet;R.wallet-=bet;s.bet=bet;s.before=before;
  s.stops=[Math.floor(Math.random()*24),Math.floor(Math.random()*24),Math.floor(Math.random()*24)];
  s.ids=s.stops.map(function(p,i){return CG_STRIP[i][p]});s.res=cgSlPay(s.ids);
  var ratio=bet/Math.max(1,before),ex=ratio>=.5?.6:ratio>=.25?.3:0;s.big=ratio>=.5;
  s.at=[1.0+ex,1.65+ex*1.5,2.3+ex*2];s.ph='spin';s.t=0;s.tens=0;s.hb=0;s.hl=null;s.tk=0;s.st=0;s.pend=0;s.dd=0;
  s.reels.forEach(function(r){r.st='spin';r.vel=0;r.vmax=22;r.go=0});
  CG.busy=true;$('cgMsg').textContent='스핀 중…';$('cgMsg').className='cgMsg';$('cgCab').classList.toggle('allin',s.big);
  CGS.lever();cgSlUi();cgBetUi();
}
function cgSlBrake(i){
  var s=CG.sl,r=s.reels[i],want=(i===2&&s.tens>0)?1.5+.6*s.tens:.7+i*.12,v=Math.max(6,r.vel),dist=v*want/2,base=Math.ceil(r.pos+dist),stop=s.stops[i];
  var tgt=base+((stop-(base%24)+24)%24);
  r.p0=r.pos;r.tgt=tgt;r.vel=v;r.dur=2*(tgt-r.pos)/v;r.tt=0;r.st='brake';
}
function cgSlUpdate(dt){
  var s=CG.sl,i,r;
  if(s.ph==='spin'||s.ph==='settle'){
    s.t+=dt;
    for(i=0;i<3;i++){r=s.reels[i];
      if(r.st==='spin'){
        if(r.vel>r.vmax)r.vel=Math.max(r.vmax,r.vel-40*dt);else r.vel=Math.min(r.vmax,r.vel+r.vmax*dt*4.5);
        r.pos+=r.vel*dt;
        if(s.ph==='spin'&&!r.go&&s.t>=s.at[i]&&(i<2||s.reels[1].st==='stopped')){r.go=1;cgSlBrake(i)}
      }else if(r.st==='brake'){
        r.tt+=dt;var u=Math.min(1,r.tt/r.dur);r.pos=r.p0+(r.tgt-r.p0)*(1-(1-u)*(1-u));
        if(u>=1){r.st='stopped';r.pos=r.tgt;r.bn=0;cgSlStopped(i)}
      }else if(r.st==='stopped')r.bn+=dt;
      var fl=Math.floor(r.pos);if(fl!==r.lf){r.lf=fl;if(r.st!=='stopped'&&CG.t>s.tk){s.tk=CG.t+(r.st==='brake'?0:.045);CGS.tick(r.st==='brake'?1000+r.vel*45:1500+i*160)}}
    }
    /* 기대감: 앞 두 릴이 같으면 마지막 릴이 느리게 기어간다 */
    if(s.tens>0&&s.reels[2].st!=='stopped'){
      var gap=s.tens===3?.34:s.tens===2?.46:.6;s.hb-=dt;if(s.hb<=0){s.hb=gap;CGS.heart(.7+s.tens*.25)}
    }
    if(s.ph==='settle'){s.st-=dt;if(s.st<=0){s.ph='done';cgSlResolve()}}
  }else{for(i=0;i<3;i++){r=s.reels[i];if(r.st==='stopped')r.bn+=dt}}
  if(s.hl)s.hlT+=dt;
  if(s.dd>=0&&s.ddRes&&s.ddT>=0){cgSlDdAnim(dt)}
  cgSlDraw();
}
function cgSlStopped(i){
  var s=CG.sl;CGS.stop();
  if(i===1){
    var a=s.ids[0],b=s.ids[1];
    if(a===b){s.tens=CG_PAY3[a]>=70?3:CG_PAY3[a]>=16?2:1}
    else if(a===0&&b===0)s.tens=1;
    if(s.tens>0){
      var r3=s.reels[2];r3.vmax=8.5;s.at[2]=s.t+.45+s.tens*.4;$('cgCab').classList.add('tens');
      $('cgMsg').textContent=s.tens>=3?'제발…!!':s.tens===2?'두 개 일치… 마지막!':'한 칸 남았다…';$('cgMsg').className='cgMsg tens';
      CGS.heart(1);
    }else s.at[2]=Math.max(s.at[2],s.t+.35);
  }
  if(i===2){s.ph='settle';s.st=s.tens>0?.75:.4;$('cgCab').classList.remove('tens')}
}
function cgSlResolve(){
  var s=CG.sl,res=s.res,bet=s.bet,win=Math.round(bet*res.mul),msg=$('cgMsg');
  CG.busy=false;
  if(res.mul<=0){
    msg.textContent=s.tens>0?'아깝다! 한 칸 차이…':'꽝 −'+cgW(bet);msg.className='cgMsg lose';
    if(s.tens>0)CGS.groan();
    cgResult(bet,0,'','cgReels',s.before);
  }else if(res.mul<=1){
    R.wallet+=win;msg.textContent=res.name+' · '+cgW(win)+' 환급';msg.className='cgMsg';CGS.click();cgResult(bet,win,res.name,'cgReels',s.before);
  }else{
    s.pend=win;s.hl=res.hl;s.hlT=0;msg.textContent=res.name+' ×'+res.mul+' · '+cgW(win)+'!';msg.className='cgMsg win';
    cgResult(bet,win,res.name,'cgReels',s.before);
  }
  cgSlUi();cgBetUi();
}
function cgSlCollect(fx){
  var s=CG.sl;if(!s||s.pend<=0)return;
  var p=s.pend;R.wallet+=p;s.pend=0;s.hl=null;
  if(fx){cgBurst(cgPosOf('cgChips').x,cgPosOf('cgChips').y+20,14,380);CGS.coin(0);CGS.coin(.08);$('cgMsg').textContent=cgW(p)+' 받았습니다';$('cgMsg').className='cgMsg'}
  cgSlUi();cgBetUi();
}
function cgSlFlush(){var s=CG.sl;if(s.pend>0)cgSlCollect(false);s.ddRes=null}
/* 더블업: 색을 맞히면 두 배, 틀리면 전부 잃는다 (적중 49%) */
function cgSlDd(col){
  var s=CG.sl;if(CG.busy||s.pend<=0||s.dd>=5||s.ph!=='done')return;
  CG.busy=true;s.ddPick=col;s.ddRes=Math.random()<.49?col:(col==='r'?'b':'r');s.ddT=0;s.ddDur=1.9;
  s.ddN=14+(s.ddRes==='r'?0:1);$('cgDDc').className='cgDDc spin';$('cgMsg').textContent='더블업… '+(col==='r'?'RED':'BLACK')+' 에 걸었다!';$('cgMsg').className='cgMsg tens';
  cgSlUi();CGS.heart(1);
}
function cgSlDdAnim(dt){
  var s=CG.sl,el=$('cgDDc');s.ddT+=dt;
  var u=Math.min(1,s.ddT/s.ddDur),ph=s.ddN*(1-Math.pow(1-u,2.3)),col=(Math.floor(ph)%2===0)?'r':'b';
  if(el.getAttribute('data-c')!==col){el.setAttribute('data-c',col);el.className='cgDDc spin '+(col==='r'?'red':'blk');el.textContent=col==='r'?(Math.random()<.5?'♥':'♦'):(Math.random()<.5?'♠':'♣');CGS.tick(900+u*500)}
  if(u>=1){
    var res=s.ddRes;s.ddRes=null;CG.busy=false;el.className='cgDDc '+(res==='r'?'red':'blk');el.setAttribute('data-c',res);
    var win=res===s.ddPick;s.ddHist.push(res);
    if(win){
      s.pend*=2;s.dd++;$('cgMsg').textContent='적중! '+cgW(s.pend);$('cgMsg').className='cgMsg win';
      var p=cgPosOf('cgDDc');cgBurst(p.x,p.y,24+s.dd*8,560);CGS.win(2);cgFloat('×2',p,'win t2');cgFlash('rgba(255,214,90,.35)');
      if(s.dd>=5){cgAfter(.8,function(){if(CG.sl)cgSlCollect(true)})}
    }else{
      var lost=s.pend;s.pend=0;$('cgMsg').textContent='빗나감… −'+cgW(lost);$('cgMsg').className='cgMsg lose';
      CGS.lose();cgFlash('rgba(190,20,20,.45)');cgShake();cgFloat('−'+cgW(lost),cgPosOf('cgDDc'),'lose');s.hl=null;
      if(R.wallet<=0){cgAfter(1.2,function(){$('cg').classList.add('broke');cgBanner('파산','칩을 모두 잃었습니다',0)});cgAfter(4.2,function(){cgClose('칩을 모두 잃었습니다')})}
    }
    cgSlUi();cgBetUi();
  }
}
function cgSlDraw(){
  var s=CG.sl;if(!s)return;
  var cx=s.cx,q=s.q||1,i,m,j,r;
  cx.setTransform(q,0,0,q,0,0);cx.clearRect(0,0,480,330);
  for(i=0;i<3;i++){
    r=s.reels[i];var x0=i*160+5,W=150,pos=r.pos+(r.st==='stopped'?-Math.sin(r.bn*20)*Math.exp(-r.bn*8)*.09:0);
    cx.save();cx.beginPath();cx.rect(x0,0,W,330);cx.clip();
    var g=cx.createLinearGradient(x0,0,x0+W,0);g.addColorStop(0,'#cfc6b0');g.addColorStop(.18,'#f7f1df');g.addColorStop(.82,'#f7f1df');g.addColorStop(1,'#cfc6b0');cx.fillStyle=g;cx.fillRect(x0,0,W,330);
    var fast=r.st==='spin'&&r.vel>10,fl=Math.floor(pos);
    for(m=fl-2;m<=fl+3;m++){
      var y=165+(pos-m)*110,id=CG_STRIP[i][((m%24)+24)%24];if(y<-60||y>390)continue;
      if(fast){var sm=(r.vel/22)*16;for(j=-1;j<=1;j++)cgSym(cx,id,x0+W/2,y+j*sm,84,j===0?.55:.3)}
      else cgSym(cx,id,x0+W/2,y,84);
    }
    var vg=cx.createLinearGradient(0,0,0,330);vg.addColorStop(0,'rgba(20,10,30,.78)');vg.addColorStop(.28,'rgba(20,10,30,0)');vg.addColorStop(.72,'rgba(20,10,30,0)');vg.addColorStop(1,'rgba(20,10,30,.78)');cx.fillStyle=vg;cx.fillRect(x0,0,W,330);
    if(s.hl&&s.hl[i]){var pl=.5+.5*Math.sin(s.hlT*12);cx.fillStyle='rgba(255,220,90,'+(.18+.22*pl)+')';cx.fillRect(x0,110,W,110);cx.strokeStyle='rgba(255,230,120,'+(.6+.4*pl)+')';cx.lineWidth=4;cx.strokeRect(x0+2,112,W-4,106)}
    if(i===2&&s.tens>0&&r.st!=='stopped'){var tp=.5+.5*Math.sin(CG.t*(6+s.tens*3));cx.strokeStyle='rgba(255,60,50,'+(.35+.55*tp)+')';cx.lineWidth=6;cx.strokeRect(x0+3,3,W-6,324)}
    cx.restore();
  }
  cx.strokeStyle='rgba(255,215,80,.9)';cx.lineWidth=3;cx.beginPath();cx.moveTo(0,165);cx.lineTo(480,165);cx.stroke();
  cx.fillStyle='#ffd54f';cx.beginPath();cx.moveTo(0,153);cx.lineTo(12,165);cx.lineTo(0,177);cx.fill();cx.beginPath();cx.moveTo(480,153);cx.lineTo(468,165);cx.lineTo(480,177);cx.fill();
}
