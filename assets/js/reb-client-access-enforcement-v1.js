/* REB access UI component. Integration candidate, not a standalone security guard. */
(function(){'use strict';
const labels={ict_signal:'ICT Signal',ea_control:'EA Control'};
let dialog;
function show(feature,state,options={}){
 const name=labels[feature]; if(!name)throw new Error('Unknown feature');
 if(dialog&&dialog.open)dialog.close(); if(dialog)dialog.remove();
 dialog=document.createElement('dialog');dialog.className='reb-access-dialog';dialog.setAttribute('aria-labelledby','reb-access-title');
 const login=state==='login', unavailable=state==='unavailable';
 const title=login?'Login Required':unavailable?'Service Unavailable':'Access Required';
 const message=login?'Please log in to your REB account to access '+name+'.':unavailable?'We could not verify your access. Please try again.':'You have not been granted access to '+name+' yet.';
 dialog.innerHTML='<div class="reb-access-head"><span>REB ACCOUNT SECURITY</span><button type="button" class="reb-access-close" aria-label="Close">×</button></div><div class="reb-access-symbol" aria-hidden="true"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg></div><h2 id="reb-access-title"></h2><div class="reb-access-feature"></div><p class="reb-access-message"></p><p class="reb-access-detail"></p><div class="reb-access-actions"><button type="button" class="reb-access-primary"></button><button type="button" class="reb-access-secondary"></button></div>';
 const q=s=>dialog.querySelector(s);q('h2').textContent=title;q('.reb-access-feature').textContent=name;q('.reb-access-message').textContent=message;q('.reb-access-detail').textContent=state==='permission'?'Please contact REB Support to request access.':'';q('.reb-access-primary').textContent=login?'Log In':unavailable?'Try Again':'Contact Support';q('.reb-access-secondary').textContent=options.close?'Back to Dashboard':'Close';
 q('.reb-access-close').onclick=q('.reb-access-secondary').onclick=()=>{dialog.close();if(options.close)options.close();};dialog.addEventListener('cancel',e=>{e.preventDefault();dialog.close();if(options.close)options.close();});q('.reb-access-primary').onclick=()=>{const cb=login?options.login:unavailable?options.retry:options.support;if(typeof cb==='function'){dialog.close();cb(state==='permission'?{feature:feature,message:'Hello REB Support! I would like to request access to '+name+'.'}:undefined);}};
 document.body.append(dialog);dialog.showModal();
}
window.REBAccessPopup={show};
})();

(function(){'use strict';
if(window.REBFeatureAccess)return;
var labels={ict_signal:'ICT Signal',ea_control:'EA Control'};
function feature(path){try{var u=new URL(path,location.origin);if(u.origin!==location.origin)return '';return /^\/dashboard\/ict-signal(?:\/|$)/.test(u.pathname)?'ict_signal':/^\/dashboard\/ea-control(?:\/|$)/.test(u.pathname)?'ea_control':'';}catch(e){return '';}}
function stored(k){try{return localStorage.getItem(k)||'';}catch(e){return '';}}
function token(){try{var c=window.REBClientCore;return String((c&&c.liveToken&&c.liveToken())||stored('REB_CLIENT_TOKEN')).trim();}catch(e){return stored('REB_CLIENT_TOKEN').trim();}}
function pending(){try{var t=token();if(/^pending-/i.test(t))return true;if(t)return false;var receipt=JSON.parse(sessionStorage.getItem('REB_SIGNUP_RECEIPT_V30')||'null');if(!receipt){var fallback=JSON.parse(localStorage.getItem('REB_SIGNUP_DISPLAY_V32')||'null');if(fallback&&Date.now()-fallback.created_at>=0&&Date.now()-fallback.created_at<1800000)receipt=fallback;}return !!(receipt&&typeof receipt.username==='string'&&receipt.created_at>0&&Date.now()-receipt.created_at<86400000)||document.documentElement.getAttribute('data-reb-session')==='pending';}catch(e){return /^pending-/i.test(token());}}
async function check(f){var t=token();if(!t||/^pending-/i.test(t))return pending()?'permission':'login';var c=new AbortController(),timer=setTimeout(()=>c.abort(),9000);try{var r=await fetch('https://admin.reachempirebot.com/api/client-access/me?_rebts='+Date.now(),{headers:{Accept:'application/json',Authorization:'Bearer '+t,'X-Mobile-Token':t},cache:'no-store',signal:c.signal});if(t!==token())return 'unavailable';if(r.status===401)return 'login';if(r.status===403)return 'permission';if(!r.ok)return 'unavailable';var d=await r.json();if(d.ok!==true||!d.features||typeof d.features[f]!=='boolean')return 'unavailable';return d.features[f]?'allowed':'permission';}catch(e){return 'unavailable';}finally{clearTimeout(timer);}}
var here=feature(location.href),busy=false,grantedToken='';
function ready(){return document.body?Promise.resolve():new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));}
function back(){location.assign('/dashboard/');}
// Open the actual unified Floating Chat support conversation; never navigate to the blank legacy page.
var supportOpening=false;
async function support(f){
 if(supportOpening)return;
 supportOpening=true;
 try{
  var c=window.REBClientCore;
  if(c&&c.hasLiveSession&&!c.hasLiveSession()){
   window.alert('Customer Support chat is available after your account is approved.');return;
  }
  for(var attempt=0;attempt<40;attempt++){
   var panel=document.querySelector('.reb-hc-social-mini-panel');
   var launcher=document.querySelector('.reb-hc-social-mini-launcher');
   if(panel&&launcher){
    if(!panel.classList.contains('open'))launcher.click();
    var thread=panel.querySelector('.reb-hc-mini-thread-view');
    var title=panel.querySelector('.reb-hc-mini-thread-title strong');
    if(thread&&!thread.hidden){
     if(title&&title.textContent.trim()==='REB Customer Support')return;
     var backButton=panel.querySelector('[data-mini-back]');if(backButton)backButton.click();
    }
    var search=panel.querySelector('.reb-hc-mini-search input');
    if(search&&search.value){search.value='';search.dispatchEvent(new Event('input',{bubbles:true}));}
    var rows=panel.querySelectorAll('.reb-hc-mini-conv');
    for(var i=0;i<rows.length;i++){
     var name=rows[i].querySelector('.reb-hc-mini-conv-copy strong');
     if(name&&name.textContent.trim()==='REB Customer Support'&&rows[i].querySelector('.reb-hc-mini-avatar.support')){rows[i].click();return;}
    }
   }
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  window.alert('Customer Support chat is not ready. Please try again using the floating chat button.');
 }finally{supportOpening=false;}
}
async function show(f,s,retry){await ready();window.REBAccessPopup.show(f,s,{login:()=>location.assign('/login/'),retry:retry,support:()=>support(f),close:here?back:undefined});}
async function enter(f){var s=await check(f);if(s==='allowed'){grantedToken=token();document.documentElement.removeAttribute('data-reb-feature-locked');return true;}await show(f,s,()=>location.reload());return false;}
window.REBFeatureAccess={check,enter};
if(here)document.documentElement.setAttribute('data-reb-feature-locked','');
var style=document.createElement('style');style.textContent=".reb-access-dialog{box-sizing:border-box;width:min(440px,calc(100% - 32px));max-height:calc(100dvh - 32px);overflow:auto;margin:auto;padding:24px;background:#141816;color:#fff;border:1px solid #80652f;border-radius:23px;box-shadow:0 28px 90px #0009;font:15px/1.55 system-ui,sans-serif;text-align:center}.reb-access-dialog::backdrop{background:#030504aa;backdrop-filter:blur(5px)}.reb-access-dialog *{box-sizing:border-box}.reb-access-head{display:flex;justify-content:space-between;align-items:center;color:#e9b448;font-size:11px;letter-spacing:1.1px;font-weight:750;text-align:left}.reb-access-dialog button{font:inherit;cursor:pointer}.reb-access-close{border:0;background:#ffffff10;color:#ddd;border-radius:50%;width:36px;height:36px;font-size:24px!important}.reb-access-symbol{display:grid;place-items:center;width:64px;height:64px;margin:12px auto;background:#30281a;color:#f5b026;border-radius:19px}.reb-access-dialog h2{color:#fff;font-size:25px;line-height:1.2;margin:14px 0 5px}.reb-access-feature{color:#f5b026;font-weight:700}.reb-access-message{margin:15px 0 6px;color:#d5d8d7}.reb-access-detail{color:#a5aca9;margin:0 0 18px;font-size:13px}.reb-access-detail:empty{display:none}.reb-access-primary,.reb-access-secondary{width:100%;min-height:47px;border-radius:11px;margin-top:11px;font-weight:700!important}.reb-access-primary{background:#f5b026;border:1px solid #f5b026;color:#101010}.reb-access-secondary{background:transparent;border:1px solid #454b48;color:#fff}@media(max-width:400px){.reb-access-dialog{padding:18px}.reb-access-dialog h2{font-size:22px}}\n\nhtml[data-reb-feature-locked] .app-shell,html[data-reb-feature-locked] .reb-clean-footer,html[data-reb-feature-locked] #authOverlay,html[data-reb-feature-locked] .reb-vps-modal-backdrop{display:none!important} .reb-access-copy{position:fixed;bottom:calc(88px + env(safe-area-inset-bottom));left:12px;z-index:2147483646;display:flex;gap:6px;padding:8px;background:#141816;border:1px solid #80652f;border-radius:12px}.reb-access-copy button{background:#f5b026;color:#111;border:0;border-radius:7px;padding:8px;font-weight:700}";document.head.append(style);
// Intercept only protected links; leave all other navigation unchanged.
window.addEventListener('click',async function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var f=feature(a.href);if(!f)return;e.preventDefault();e.stopImmediatePropagation();if(busy)return;busy=true;try{var s=await check(f);if(s==='allowed')location.assign(a.href);else await show(f,s,()=>a.click());}finally{busy=false;}},true);
// On direct pages, re-check when returning from background or auth changes.
if(here){var recheck=async()=>{if(document.documentElement.hasAttribute('data-reb-feature-locked'))return;if(grantedToken!==token()){location.reload();return;}var s=await check(here);if(s!=='allowed'){document.documentElement.setAttribute('data-reb-feature-locked','');await show(here,s,()=>location.reload());}};window.addEventListener('reb:auth-changed',recheck);window.addEventListener('pageshow',e=>{if(e.persisted)recheck();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)recheck();});}
})();

/* REB D20F Client Access Control - full website enforcement */
(function(){'use strict';
var CORE=window.REBClientCore, ACCESS=null;
var RULES={
 dashboard:['/dashboard/','/dashboard.html'], ict_signal:['/dashboard/ict-signal/'], ea_control:['/dashboard/ea-control/'],
 social:['/social/'], trading:[], downloads:['/download/','/download.html'], ea_market:['/markets/','/markets.html'], trade_account:['/create-trade-account/','/create-trade-account.html']
};
function norm(p){p=String(p||'/').split('?')[0];if(!p.endsWith('/')&&!/\.[a-z0-9]+$/i.test(p))p+='/';return p;}
function pathFeature(){var p=norm(location.pathname);if(p.indexOf('/dashboard/ict-signal/')===0)return'ict_signal';if(p.indexOf('/dashboard/ea-control/')===0)return'ea_control';if(p.indexOf('/social/')===0)return'social';if(p.indexOf('/download/')===0||p==='/download.html')return'downloads';if(p.indexOf('/markets/')===0||p==='/markets.html')return'ea_market';if(p.indexOf('/create-trade-account/')===0||p==='/create-trade-account.html')return'trade_account';if(p==='/dashboard/'||p==='/dashboard/index.html'||p==='/dashboard.html')return'dashboard';return'';}
function matchesHref(h,key){try{var p=norm(new URL(h,location.origin).pathname);return (RULES[key]||[]).some(function(x){return p.indexOf(x)===0;});}catch(e){return false;}}
function blockedPage(key){document.documentElement.style.visibility='hidden';location.replace('/?access_blocked='+encodeURIComponent(key));}
function hideLinks(key){document.querySelectorAll('a[href]').forEach(function(a){if(matchesHref(a.getAttribute('href'),key)){var li=a.closest('li');(li||a).style.display='none';}});}
function apply(){if(!ACCESS)return;Object.keys(ACCESS).forEach(function(k){if(ACCESS[k]===false&&k!=='ict_signal'&&k!=='ea_control')hideLinks(k);});
 // Trading Dashboard is a protected capability inside Client Dashboard, not a separate URL.
 if(ACCESS.trading===false){['webEaTrading','webStartTrading','webStopTrading','webEaCloseBuy','webEaCloseSell','webEaCloseAll'].forEach(function(id){var e=document.getElementById(id);if(e){e.disabled=true;e.style.display='none';}});document.querySelectorAll('a,button').forEach(function(e){if(/trading dashboard|start auto trading|stop auto trading|close buy|close sell|close all/i.test(e.textContent||'')){var box=e.closest('[data-trading-control],li,.reb-card,.reb-panel')||e;e.style.display='none';}});}
 var f=pathFeature();if(f&&f!=='ict_signal'&&f!=='ea_control'&&ACCESS[f]===false)blockedPage(f);
}
async function load(){CORE=window.REBClientCore||CORE;var token='';try{token=String(localStorage.getItem('REB_CLIENT_TOKEN')||'').trim();}catch(e){}if(!token||/^pending-/i.test(token))return;try{var d;if(CORE&&CORE.json){d=await CORE.json('/api/client-access/me',{timeoutMs:9000,cacheBust:true});}else{var base='https://admin.reachempirebot.com';try{var b=localStorage.getItem('REB_API_BASE');if(/^(localhost|127\.0\.0\.1)$/i.test(location.hostname)&&/^https?:\/\//i.test(b||''))base=String(b).replace(/\/+$/,'');}catch(e){}var r=await fetch(base+'/api/client-access/me?_rebts='+Date.now(),{headers:{Accept:'application/json',Authorization:'Bearer '+token,'X-Mobile-Token':token},cache:'no-store',mode:'cors'});d=await r.json();if(!r.ok||d.ok===false)throw new Error(d.message||d.error||'Access check failed');}ACCESS=d.features||{};window.REBClientAccess=ACCESS;apply();}catch(e){/* fail open only when service is unreachable; backend still enforces protected APIs */}}
function boot(){load();window.addEventListener('reb:auth-changed',load);window.addEventListener('pageshow',function(){if(ACCESS)apply();else load();});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

(function(){var style=document.createElement("style");style.id="reb-access-compact-v29";style.textContent="/* V2.9: compact shared security dialog; matches dashboard guest card */\nhtml body dialog.reb-access-dialog{box-sizing:border-box!important;width:min(400px,calc(100% - 32px))!important;max-width:400px!important;max-height:calc(100vh - 32px)!important;max-height:calc(100dvh - 32px)!important;padding:15px 16px 17px!important;border-radius:14px!important;background:#111614!important;border:1px solid #725a30!important;font:13px/1.5 Ubuntu,Arial,sans-serif!important;text-align:center!important}\nhtml body dialog.reb-access-dialog .reb-access-head{font-size:9px!important;line-height:1.2!important;letter-spacing:1px!important}\nhtml body dialog.reb-access-dialog .reb-access-close{width:28px!important;height:28px!important;min-height:0!important;padding:0!important;font-size:19px!important;line-height:1!important}\nhtml body dialog.reb-access-dialog .reb-access-symbol{width:46px!important;height:46px!important;border-radius:13px!important;margin:2px auto 10px!important}\nhtml body dialog.reb-access-dialog .reb-access-symbol svg{width:23px!important;height:23px!important}\nhtml body dialog.reb-access-dialog h2{font-size:20px!important;line-height:1.25!important;margin:0 0 4px!important;font-weight:700!important;letter-spacing:0!important}\nhtml body dialog.reb-access-dialog .reb-access-feature{font-size:12px!important;line-height:1.3!important;font-weight:700!important}\nhtml body dialog.reb-access-dialog .reb-access-message{font-size:12px!important;line-height:1.5!important;margin:10px auto 0!important;max-width:330px!important;overflow-wrap:break-word!important}\nhtml body dialog.reb-access-dialog .reb-access-detail{font-size:11px!important;line-height:1.4!important;margin:5px auto 0!important}\nhtml body dialog.reb-access-dialog .reb-access-actions{display:flex!important;justify-content:center!important;align-items:stretch!important;flex-wrap:wrap!important;gap:7px!important;margin:13px 0 0!important}\nhtml body dialog.reb-access-dialog .reb-access-actions button{display:inline-flex!important;align-items:center!important;justify-content:center!important;width:auto!important;min-width:78px!important;max-width:100%!important;min-height:40px!important;height:auto!important;margin:0!important;padding:9px 16px!important;font-size:13px!important;line-height:1.2!important;border-radius:9px!important;font-weight:700!important}\n@media(max-width:767px){html body dialog.reb-access-dialog{width:calc(100% - 20px)!important;max-width:520px!important;padding:12px 15px 17px!important}html body dialog.reb-access-dialog h2{font-size:19px!important}}\n";document.head.append(style);})();
