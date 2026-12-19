/* v304: 브라우저 알림 — 사이트 탭이 백그라운드(다른 탭·최소화)일 때만 표시. 사이트를 닫으면 오지 않는다 */
(function(){
  var reg=null;
  function sup(){return 'Notification' in window}
  if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
    try{navigator.serviceWorker.register('sw.js').then(function(r){reg=r}).catch(function(){})}catch(e){}
  }
  function show(title,body,tag){
    var o={body:String(body||'').slice(0,120),tag:tag||'xz',renotify:true};
    try{
      if(reg&&reg.showNotification){reg.showNotification(title,o);return}
      new Notification(title,o);
    }catch(e){try{new Notification(title,o)}catch(e2){}}
  }
  function push(kind,title,body,tag){
    try{
      if(!sup()||Notification.permission!=='granted')return;
      var s=window.SET&&SET.ntf;if(!s||!s.on||!s[kind])return;
      if(!document.hidden)return;
      show(title,body,tag||kind);
    }catch(e){}
  }
  function enable(cb){
    if(!sup()){cb(false,'unsupported');return}
    if(Notification.permission==='granted'){cb(true);return}
    if(Notification.permission==='denied'){cb(false,'denied');return}
    var done=function(p){cb(p==='granted',p==='granted'?'':'denied')};
    try{var r=Notification.requestPermission(done);if(r&&r.then)r.then(done)}catch(e){cb(false,'unsupported')}
  }
  function status(){
    if(!sup())return '이 브라우저는 알림을 지원하지 않습니다 (아이폰은 홈 화면에 추가한 앱에서만 가능)';
    if(Notification.permission==='denied')return '브라우저에서 알림이 차단되어 있습니다 · 주소창의 사이트 설정에서 허용으로 바꿔 주세요';
    return '사이트 탭이 백그라운드일 때만 표시 · 사이트를 닫으면 오지 않습니다';
  }
  window.XZN={push:push,enable:enable,status:status,supported:sup};
})();
