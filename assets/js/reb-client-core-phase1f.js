/* REB_MOBILE_PHASE1F_SHARED_CLIENT_CORE_20260917 */
(function (window) {
  'use strict';
  if (window.REBClientCore && window.REBClientCore.version === '20260917-phase1f') return;

  var DEFAULT_API = 'https://admin.reachempirebot.com';
  var KEYS = Object.freeze({
    token: 'REB_CLIENT_TOKEN',
    user: 'REB_CLIENT_USER',
    status: 'REB_CLIENT_LAST_STATUS',
    pending: 'REB_CLIENT_PENDING_SIGNUP',
    apiBase: 'REB_API_BASE',
    machine: 'REB_MACHINE_ID'
  });

  function safeStorage() {
    try { return window.localStorage; } catch (_e) { return null; }
  }
  function get(key) {
    var s=safeStorage();
    if(!s) return '';
    try { return s.getItem(key) || ''; } catch(_e) { return ''; }
  }
  function set(key,value) {
    var s=safeStorage();
    if(!s) return;
    try { s.setItem(key,value); } catch(_e) {}
  }
  function remove(key) {
    var s=safeStorage();
    if(!s) return;
    try { s.removeItem(key); } catch(_e) {}
  }
  function jsonGet(key,fallback) {
    try { return JSON.parse(get(key) || '') || fallback; } catch(_e) { return fallback; }
  }
  function cleanToken(value) {
    var t=String(value == null ? '' : value).trim();
    var n=t.toLowerCase();
    if(!t || n==='null' || n==='undefined' || n==='false') return '';
    return t;
  }
  function isPendingToken(value) {
    return /^pending-/i.test(cleanToken(value));
  }
  function rawToken() { return cleanToken(get(KEYS.token)); }
  function liveToken() {
    var t=rawToken();
    return t && !isPendingToken(t) ? t : '';
  }
  function pendingToken() {
    var t=rawToken();
    return isPendingToken(t) ? t : '';
  }
  function hasLiveSession() { return Boolean(liveToken()); }
  function hasPendingSession() {
    return Boolean(pendingToken() || (!rawToken() && String((jsonGet(KEYS.pending,{})||{}).status||'').toLowerCase()==='pending'));
  }
  // Navigation only: use the same receipt as Dashboard, never as a live bearer.
  function pendingNavigationIdentity() {
    if (liveToken()) return null;
    var r=jsonGet('REB_SIGNUP_DISPLAY_V32',{}), p=jsonGet(KEYS.pending,{});
    var validReceipt=/^\d+$/.test(String(r.request_id||'')) && Number(r.created_at)>0 && typeof r.username==='string' && r.username.trim();
    var id=String(validReceipt?r.request_id:(p.request_id||p.signup_request_id||''));
    var name=String(validReceipt?r.username:(p.username||'')).trim();
    if (!/^\d+$/.test(id)||!name) return null;
    if (pendingToken() && pendingToken().toLowerCase()!==('pending-'+id).toLowerCase()) return null;
    if (validReceipt || (hasPendingSession() && String(p.status||'').toLowerCase()==='pending')) return {username:name,request_id:id};
    return null;
  }
  function user() { return jsonGet(KEYS.user,{}); }
  function pendingUser() { return jsonGet(KEYS.pending,{}); }
  function lastStatus() { return jsonGet(KEYS.status,{}); }
  function displayName() {
    var d=user()||{}, p=d.profile||{};
    return String(p.name || p.username || d.name || d.username || 'Account').trim() || 'Account';
  }
  function isLocalHost() {
    return /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(String(window.location.hostname||''));
  }
  function normalizeBase(v) { return String(v||'').trim().replace(/\/+$/,''); }
  function apiBase() {
    var base='';
    if(isLocalHost()) {
      try {
        var param=new URLSearchParams(window.location.search).get('api');
        if(param && /^https?:\/\//i.test(param)) { set(KEYS.apiBase,param); base=param; }
        else base=get(KEYS.apiBase);
      } catch(_e) { base=get(KEYS.apiBase); }
    } else {
      // Production must never accept a query/localStorage API override.
      remove(KEYS.apiBase);
    }
    base=normalizeBase(base || DEFAULT_API);
    if(!/^https?:\/\//i.test(base)) base=DEFAULT_API;
    return base;
  }
  function machineId() {
    var id=String(get(KEYS.machine)||'').trim();
    if(id) return id;
    try { id='WEB-'+(window.crypto&&crypto.randomUUID?crypto.randomUUID():(Date.now()+'-'+Math.random().toString(16).slice(2))); }
    catch(_e) { id='WEB-'+Date.now()+'-'+Math.random().toString(16).slice(2); }
    set(KEYS.machine,id);
    return id;
  }
  function emit(name,detail) {
    try { window.dispatchEvent(new CustomEvent(name,{detail:detail||{}})); } catch(_e) {}
  }
  function saveSession(tokenValue,userValue,statusValue) {
    var t=cleanToken(tokenValue);
    if(!t || isPendingToken(t)) throw new Error('A live session token is required.');
    set(KEYS.token,t);
    if(userValue) set(KEYS.user,JSON.stringify(userValue));
    if(statusValue) set(KEYS.status,JSON.stringify(statusValue));
    // A successful real login/approval must not remain blocked by stale pending signup state.
    remove(KEYS.pending); remove('REB_SIGNUP_DISPLAY_V32');
    try { window.sessionStorage.removeItem('REB_SIGNUP_RECEIPT_V30'); window.sessionStorage.removeItem('REB_APPROVAL_LOGIN_V38'); } catch(_e) {}
    emit('reb:auth-changed',{state:'authenticated'});
  }
  function savePendingSession(tokenValue,pendingValue,userValue,statusValue) {
    var t=cleanToken(tokenValue);
    if(!isPendingToken(t)) t='PENDING-'+(t || Date.now());
    set(KEYS.token,t);
    if(pendingValue) set(KEYS.pending,JSON.stringify(pendingValue));
    if(userValue) set(KEYS.user,JSON.stringify(userValue));
    if(statusValue) set(KEYS.status,JSON.stringify(statusValue));
    emit('reb:auth-changed',{state:'pending'});
  }
  function clearSession(options) {
    options=options||{};
    remove(KEYS.token);
    remove(KEYS.user);
    remove(KEYS.status);
    if(!options.keepPending) {
      remove(KEYS.pending); remove('REB_SIGNUP_DISPLAY_V32');
      try { window.sessionStorage.removeItem('REB_SIGNUP_RECEIPT_V30'); window.sessionStorage.removeItem('REB_APPROVAL_LOGIN_V38'); } catch(_e) {}
    }
    emit('reb:auth-changed',{state:'logged_out'});
  }
  function authHeaders(extra,options) {
    var h={};
    Object.keys(extra||{}).forEach(function(k){h[k]=extra[k];});
    if(!h.Accept) h.Accept='application/json';
    options=options||{};
    var t=options.allowPending ? rawToken() : liveToken();
    if(t) {
      h.Authorization='Bearer '+t;
      if(!h['X-Mobile-Token']) h['X-Mobile-Token']=t;
    }
    return h;
  }
  function cacheBustUrl(url) {
    try {
      var u=new URL(url,window.location.href);
      u.searchParams.set('_rebts',String(Date.now()));
      return u.href;
    } catch(_e) {
      return url + (String(url).indexOf('?')>=0?'&':'?') + '_rebts=' + Date.now();
    }
  }
  function extractToken(data,response) {
    var header='';
    try { header=response && (response.headers.get('X-Mobile-Token') || response.headers.get('Authorization')) || ''; } catch(_e) {}
    if(header) return cleanToken(String(header).replace(/^Bearer\s+/i,''));
    var seen=[];
    function scan(value,depth) {
      if(!value || typeof value!=='object' || depth>5 || seen.indexOf(value)>=0) return '';
      seen.push(value);
      var keys=Object.keys(value), i, child, found;
      for(i=0;i<keys.length;i++) {
        child=value[keys[i]];
        if(/^(token|mobile_token|access_token|session_token|auth_token)$/i.test(keys[i]) && typeof child==='string' && child.trim()) return cleanToken(child);
      }
      for(i=0;i<keys.length;i++) { found=scan(value[keys[i]],depth+1); if(found) return found; }
      return '';
    }
    return scan(data,0);
  }
  async function request(path,options) {
    options=options||{};
    var method=String(options.method||'GET').toUpperCase();
    var absolute=/^https?:\/\//i.test(String(path||''));
    var url=absolute?String(path):apiBase()+String(path||'');
    var cacheBust=options.cacheBust;
    if(cacheBust===undefined) cacheBust=false; // no-store already guarantees fresh API reads; avoid unique URL per poll
    if(cacheBust) url=cacheBustUrl(url);

    var headers=authHeaders(options.headers||{}, {allowPending:!!options.allowPending});
    var init={method:method,headers:headers,mode:options.mode||'cors',cache:'no-store'};
    if(options.signal) init.signal=options.signal;
    if(options.body!==undefined) init.body=options.body;
    if(options.json!==undefined) {
      headers['Content-Type']=headers['Content-Type']||'application/json';
      init.body=JSON.stringify(options.json);
    }

    var controller=null, timer=null;
    if(!init.signal && options.timeoutMs && window.AbortController) {
      controller=new AbortController();init.signal=controller.signal;
      timer=setTimeout(function(){controller.abort();},Math.max(1000,Number(options.timeoutMs)||15000));
    }
    try {
      var response=await window.fetch(url,init);
      var text='';
      try { text=await response.text(); } catch(_e) {}
      var data={};
      if(text) { try { data=JSON.parse(text); } catch(_e) { data={message:text.slice(0,300)}; } }
      if(response.status===401 && liveToken()) emit('reb:auth-invalid',{path:path,status:401});
      return {response:response,data:data,text:text,url:url};
    } finally { if(timer) clearTimeout(timer); }
  }
  // A single page may mount feed, notifications and floating chat together.
  // Coalesce simultaneous identical GETs, without caching resolved results.
  // Never combine mutations, explicit abort signals, or cache-busted calls.
  var rebPendingReads=Object.create(null);
  async function json(path,options) {
    options=options||{};
    var method=String(options.method||'GET').toUpperCase();
    var canShare=method==='GET' && !options.signal && !options.cacheBust &&
      options.body===undefined && options.json===undefined;
    // Include authorization identity and API base: no data leaks across users.
    var key=canShare?JSON.stringify([apiBase(),liveToken(),!!options.allowPending,String(path),
      options.headers||{},options.timeoutMs||0]):'';
    if(canShare && rebPendingReads[key]) return rebPendingReads[key];
    var run=(async function(){
      var result=await request(path,options);
      if(!result.response.ok || (result.data && result.data.ok===false)) {
        var e=new Error((result.data&&(result.data.message||result.data.error))||('Request failed ('+result.response.status+')'));
        e.status=result.response.status;e.data=result.data;throw e;
      }
      return result.data||{};
    })();
    if(canShare) {
      rebPendingReads[key]=run;
      // Remove even on HTTP/network failure. Subsequent reads retry normally.
      run.then(function(){if(rebPendingReads[key]===run)delete rebPendingReads[key];},
        function(){if(rebPendingReads[key]===run)delete rebPendingReads[key];});
    }
    return run;
  }

  // Repair invalid/stale auth state once, before page-specific scripts read it.
  var initialRaw=rawToken();
  if(!initialRaw) remove(KEYS.token);
  if(initialRaw && !isPendingToken(initialRaw)) remove(KEYS.pending);

  var core={
    version:'20260917-phase1f', pendingRevision:'V4.4', DEFAULT_API:DEFAULT_API, KEYS:KEYS,
    apiBase:apiBase, rawToken:rawToken, liveToken:liveToken, pendingToken:pendingToken,
    isPendingToken:isPendingToken, hasLiveSession:hasLiveSession, hasPendingSession:hasPendingSession,
    pendingNavigationIdentity:pendingNavigationIdentity, user:user, pendingUser:pendingUser, lastStatus:lastStatus, displayName:displayName,
    machineId:machineId, authHeaders:authHeaders, saveSession:saveSession,
    savePendingSession:savePendingSession, clearSession:clearSession,
    extractToken:extractToken, request:request, json:json, emit:emit
  };
  window.REBClientCore=core;
  window.REB_API_BASE=apiBase();
})(window);

;
/* REB GLOBAL PENDING SESSION V4.2 BEGIN */
(function () {
  'use strict';
  if (window.__rebPendingSessionV42) return;
  window.__rebPendingSessionV42 = true;
  const KEY = 'REB_SIGNUP_DISPLAY_V32';
  const NOTICE = 'REB_APPROVAL_NOTICE_V42';
  const API = 'https://admin.reachempirebot.com';
  const dashboard = /^\/dashboard(?:\/index\.html|\/?)$/.test(location.pathname);
  const authPage = /^\/(?:login|signup)(?:\/|\.html|$)/.test(location.pathname);
  const fields = ['REB_CLIENT_TOKEN','REB_CLIENT_USER','REB_CLIENT_LAST_STATUS','REB_CLIENT_PENDING_SIGNUP'];
  let busy = false, timer, observed = '';
  function receipt() {
    try {
      const r = JSON.parse(localStorage.getItem(KEY) || 'null');
      return r && typeof r.username === 'string' && r.username.trim() && /^\d+$/.test(String(r.request_id || '')) && /^[A-Za-z0-9_-]{64}$/.test(r.pending_token || '') ? r : null;
    } catch (_) { return null; }
  }
  function core() { return window.REBClientCore; }
  function realToken() {
    try { const t = String(localStorage.getItem(fields[0]) || ''); if (t && !/^PENDING-/i.test(t)) return t; } catch (_) {}
    try { const t = String(core()?.liveToken?.() || ''); if (t && !/^PENDING-/i.test(t)) return t; } catch (_) {}
    return '';
  }
  function current(r) { const x = receipt(); return x && x.pending_token === r.pending_token && String(x.request_id) === String(r.request_id) && !realToken(); }
  function clearReceipt() {
    localStorage.removeItem(KEY);
    ['REB_APPROVAL_LOGIN_V38','REB_SIGNUP_RECEIPT_V30'].forEach(k => sessionStorage.removeItem(k));
  }
  function exit(r, rejected) {
    if (!current(r)) return;
    clearReceipt();
    try { core()?.clearSession?.(); } catch (_) {}
    fields.forEach(k => localStorage.removeItem(k));
    location.replace('/login/' + (rejected ? '?signup=rejected' : ''));
  }
  function style() {
    if (document.getElementById('reb-pending-global-style-v42')) return;
    const el = document.createElement('style'); el.id = 'reb-pending-global-style-v42';
    el.textContent = '.reb-pending-global-v42{display:inline-flex!important;align-items:center;gap:10px;white-space:nowrap;font-size:13px;font-weight:600;line-height:1.3}.reb-pending-global-v42 a,.reb-pending-global-v42 button{border:1px solid #a27618;border-radius:7px;background:#181b18;color:#fff;padding:7px 12px;font:inherit;text-decoration:none;cursor:pointer}.reb-pending-global-v42 button{background:#321919;border-color:#8b3b3b}.reb-pending-global-host-v42>a[href*="/signup"],.reb-pending-global-host-v42>a[href*="/login"],.reb-pending-global-host-v42 .reb-session-account:not(.reb-pending-global-v42 a),.reb-pending-global-host-v42 .reb-session-logout:not(.reb-pending-global-v42 button){display:none!important}.reb-v62-auth.reb-pending-global-host-v42>*:not(.reb-pending-global-v42){display:none!important}.reb-pending-global-notice-v42{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:2147483646;background:#171b18;color:#fff;border:1px solid #e5b440;border-radius:12px;padding:16px 22px;max-width:calc(100vw - 32px);width:420px;box-shadow:0 8px 30px #0005;text-align:center;font:14px/1.5 system-ui}.reb-pending-global-notice-v42 strong{display:block;color:#e5b440;font-size:18px;margin-bottom:5px}';
    document.head.appendChild(el);
  }
  function render() {
    if (!document.body || authPage || dashboard) return;
    const r = core()?.pendingNavigationIdentity?.(); const pending = !!r;
    if (!pending) {
      document.querySelectorAll('.reb-pending-global-v42').forEach(e => e.remove());
      document.querySelectorAll('.reb-pending-global-host-v42').forEach(e => e.classList.remove('reb-pending-global-host-v42'));
      return;
    }
    style();
    const hosts = document.querySelectorAll('.reb-top .reb-login, .reb-top .reb-actions, .main-header .header-top .option-block');
    // Prefer the desktop safe header; other header families are fallbacks.
    const primary = document.querySelector('.reb-v62-auth, .reb-v35-auth');
    const targets = Array.from(hosts).filter(e => !e.closest('.reb-v62-auth,.reb-v35-auth') && !e.querySelector('.reb-v62-auth,.reb-v35-auth')); 
    for (const host of targets) {
      if (!host.matches('.reb-v62-auth') && !host.querySelector('a[href*="/signup"],a[href*="/login"],.reb-session-account,.reb-session-logout,.reb-pending-global-v42')) continue;
      if (host.closest('.reb-pending-global-host-v42') && !host.classList.contains('reb-pending-global-host-v42')) continue;
      host.classList.add('reb-pending-global-host-v42');
      let box = host.querySelector(':scope > .reb-pending-global-v42');
      if (!box) {
        box = document.createElement('span'); box.className = 'reb-pending-global-v42';
        const a = document.createElement('a'); a.href = '/dashboard/'; a.title = 'Pending Approval — Trading Dashboard';
        const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Log Out';
        b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (core()?.pendingNavigationIdentity?.()) { core().clearSession(); location.replace('/login/'); } });
        box.append(a,b); host.appendChild(box);
      }
      if (box.firstElementChild.textContent !== r.username) box.firstElementChild.textContent = r.username;
    }
  }
  function showNotice() {
    if (!document.body || !sessionStorage.getItem(NOTICE)) return;
    sessionStorage.removeItem(NOTICE); style();
    const el = document.createElement('div'); el.className = 'reb-pending-global-notice-v42'; el.setAttribute('role','status');
    const title = document.createElement('strong'); title.textContent = 'Account Approved';
    const body = document.createElement('span'); body.textContent = 'Your REB account has been approved. Your session has been updated automatically.';
    el.append(title, body); document.body.appendChild(el); setTimeout(() => el.remove(), 4000);
  }
  async function poll() {
    if (busy || dashboard || authPage || document.visibilityState === 'hidden') return;
    const r = receipt(); if (!r || !current(r) || !core()?.saveSession) return;
    busy = true;
    try {
      const res = await fetch(API+'/api/website-signup/session', {method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+r.pending_token,Accept:'application/json'},...(typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function" ? {signal:AbortSignal.timeout(12000)} : {})});
      const info = await res.json();
      if (!res.ok || !info.ok || !current(r) || String(info.request_id) !== String(r.request_id) || String(info.username||'').toLowerCase() !== r.username.toLowerCase()) return;
      if (info.status === 'rejected') { exit(r,true); return; }
      if (info.status !== 'approved' || !info.token || /^PENDING-/i.test(info.token)) return;
      const token = String(info.token);
      const meRes = await fetch(API+'/api/mobile/me?_rebts='+Date.now(), {cache:'no-store',headers:{Authorization:'Bearer '+token,'X-Mobile-Token':token,Accept:'application/json'},...(typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function" ? {signal:AbortSignal.timeout(12000)} : {})});
      const me = await meRes.json(); const status = me.status || me;
      if (!meRes.ok || me.ok === false || !status.user || String(status.user.username||'').toLowerCase() !== r.username.toLowerCase() || !current(r)) return;
      const profile = {...status.user}; delete profile.password; delete profile.password_plain;
      core().saveSession(token,{username:r.username,name:profile.name||r.username,login_at:new Date().toISOString(),profile,status},status);
      if (realToken() !== token) return;
      localStorage.removeItem('REB_CLIENT_PENDING_SIGNUP'); clearReceipt();
      sessionStorage.setItem(NOTICE,'1'); location.reload();
    } catch (_) { /* Offline or transient API error: retain pending receipt. */ }
    finally { busy = false; }
  }
  function refresh() { render(); poll(); }
  function start() {
    showNotice(); refresh();
    // Existing header scripts may rebuild their auth markup after DOM ready.
    const mo = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(render,80); });
    mo.observe(document.body,{childList:true,subtree:true});
    setInterval(refresh,15000);
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('pageshow',refresh); window.addEventListener('focus',refresh);
    window.addEventListener('storage', e => { if (e.key === KEY || fields.includes(e.key)) { render(); if (!dashboard && !authPage && realToken() && observed) { observed=''; location.reload(); } else poll(); } });
    observed = receipt()?.pending_token || '';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true}); else start();
})();
/* REB GLOBAL PENDING SESSION V4.2 END */

