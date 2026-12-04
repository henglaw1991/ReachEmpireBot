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
    const r = receipt(); const pending = r && !realToken();
    if (!pending) {
      document.querySelectorAll('.reb-pending-global-v42').forEach(e => e.remove());
      document.querySelectorAll('.reb-pending-global-host-v42').forEach(e => e.classList.remove('reb-pending-global-host-v42'));
      return;
    }
    style();
    const hosts = document.querySelectorAll('.reb-v62-auth, .reb-top .reb-login, .reb-top .reb-actions, .main-header .header-top .option-block');
    // Prefer the desktop safe header; other header families are fallbacks.
    const primary = document.querySelector('.reb-v62-auth');
    const targets = primary ? [primary, ...Array.from(hosts).filter(e => e !== primary && !primary.contains(e) && !e.contains(primary))] : Array.from(hosts);
    for (const host of targets) {
      if (!host.matches('.reb-v62-auth') && !host.querySelector('a[href*="/signup"],a[href*="/login"],.reb-session-account,.reb-session-logout,.reb-pending-global-v42')) continue;
      if (host.closest('.reb-pending-global-host-v42') && !host.classList.contains('reb-pending-global-host-v42')) continue;
      host.classList.add('reb-pending-global-host-v42');
      let box = host.querySelector(':scope > .reb-pending-global-v42');
      if (!box) {
        box = document.createElement('span'); box.className = 'reb-pending-global-v42';
        const a = document.createElement('a'); a.href = '/dashboard/'; a.title = 'Pending Approval — Trading Dashboard';
        const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Log Out';
        b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const x = receipt(); if (x) exit(x, false); });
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
      const res = await fetch(API+'/api/website-signup/session', {method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+r.pending_token,Accept:'application/json'},signal:AbortSignal.timeout(12000)});
      const info = await res.json();
      if (!res.ok || !info.ok || !current(r) || String(info.request_id) !== String(r.request_id) || String(info.username||'').toLowerCase() !== r.username.toLowerCase()) return;
      if (info.status === 'rejected') { exit(r,true); return; }
      if (info.status !== 'approved' || !info.token || /^PENDING-/i.test(info.token)) return;
      const token = String(info.token);
      const meRes = await fetch(API+'/api/mobile/me?_rebts='+Date.now(), {cache:'no-store',headers:{Authorization:'Bearer '+token,'X-Mobile-Token':token,Accept:'application/json'},signal:AbortSignal.timeout(12000)});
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
