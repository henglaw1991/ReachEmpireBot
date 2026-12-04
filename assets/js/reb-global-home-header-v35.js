(function(){
'use strict';
if(window.__REB_GLOBAL_HOME_HEADER_V36__)return;window.__REB_GLOBAL_HOME_HEADER_V36__=true;
function esc(s){return String(s||'').replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function route(){var p=location.pathname.replace(/\/+$/,'')||'/';if(p==='/download')return'download';if(p==='/markets')return'markets';if(p==='/create-trade-account')return'trade';if(p==='/contact')return'contact';if(p==='/about')return'about';if(/^\/(forex-trading|crypto-trading|metal-trading)$/.test(p))return'home';return p==='/'?'home':''}
var links=[['social','/social/','fa-globe','Social'],['home','/','fa-home','Home'],['download','/download/','fa-download','Download'],['markets','/markets/','fa-shopping-cart','EA Bot Market'],['trade','/create-trade-account/','fa-chart-line','Trade Account'],['contact','/contact/','fa-headset','Contact Us'],['about','/about/','fa-users','About Us']];
function nav(){var r=route();return links.map(function(x){return'<a'+(x[0]===r?' class="'+(x[0]==='social'?'reb-web-social-link ':'')+'active" aria-current="page"':(x[0]==='social'?' class="reb-web-social-link"':''))+' href="'+x[1]+'"><i class="fas '+x[2]+'" aria-hidden="true"></i><span>'+x[3]+'</span></a>'}).join('')}
function markup(){return'<div class="reb-v35-top"><div class="reb-v35-top-inner"><a class="reb-v35-phone" href="tel:+85593525363"><svg class="reb-v35-phone-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-9 9v5a3 3 0 0 0 3 3h3v-8H5a7 7 0 0 1 14 0h-4v8h2a2 2 0 0 1-2 2h-3v2h3a4 4 0 0 0 4-4 3 3 0 0 0 2-3v-5a9 9 0 0 0-9-9z"/></svg><span>+855 93 525 363</span></a><div class="reb-v35-auth" aria-live="polite"></div></div></div><header class="reb-web-menu"><div class="reb-web-menu-inner"><a class="reb-web-brand" href="/"><img alt="ReachEmpireBot" src="/assets/images/logo.png"></a><nav aria-label="Primary navigation" class="reb-web-nav">'+nav()+'</nav></div></header>'}
function pendingFallback(){
 if(window.__REB_DESKTOP_AUTH_V79__)return;
 var c=window.REBClientCore,p=c&&c.pendingNavigationIdentity&&c.pendingNavigationIdentity();
 var a=document.querySelector('#reb-global-home-header-v35 .reb-v35-auth');if(!a)return;
 var old=a.querySelector('[data-reb-pending-fallback]');
 if(!p){if(old)old.remove();return;}
 if(old&&old.dataset.username===p.username)return;
 if(old)old.remove();
 var box=document.createElement('span');box.dataset.rebPendingFallback='1';box.dataset.username=p.username;
 var link=document.createElement('a');link.href='/dashboard/';link.className='reb-session-account';link.textContent=p.username;
 var exit=document.createElement('a');exit.href='/login/';exit.className='reb-session-logout';exit.textContent='Log Out';exit.addEventListener('click',function(e){e.preventDefault();c.clearSession();location.replace('/login/');});
 box.append(link,exit);a.appendChild(box);
}
function mount(){if(location.pathname==='/'||document.body.classList.contains('reb-home'))return;if(matchMedia('(max-width:767px)').matches)return;var root=document.getElementById('reb-global-home-header-v35');if(!root){root=document.createElement('div');root.id='reb-global-home-header-v35';document.body.insertBefore(root,document.body.firstChild)}root.innerHTML=markup();try{window.dispatchEvent(new CustomEvent('reb:header-mounted'));}catch(_e){}pendingFallback();}
window.addEventListener('reb:auth-changed',pendingFallback);window.addEventListener('pageshow',pendingFallback);window.addEventListener('storage',pendingFallback);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
