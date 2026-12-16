/* yer.event cookie choice.
   Google Analytics loads only after the visitor taps "Accept"; "No thanks"
   means it is never loaded. The choice is kept in this browser
   (localStorage "yerevent_consent"), and "Cookie settings" in the footer
   (ykConsentReset) asks again and clears the analytics cookies. */
(function () {
  var KEY = 'yerevent_consent', GA = 'G-C998B8RD5Z';
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function load() {
    if (window._ykGa) return;
    window._ykGa = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
    document.head.appendChild(s);
    window.gtag('js', new Date());
    window.gtag('config', GA);
  }
  function clearGaCookies() {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!/^_ga/.test(n)) return;
      document.cookie = n + '=; Max-Age=0; path=/';
      document.cookie = n + '=; Max-Age=0; path=/; domain=.' + host;
    });
  }
  function bar() {
    if (document.getElementById('ykConsent')) return;
    var d = document.createElement('div');
    d.id = 'ykConsent';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Cookie choice');
    d.innerHTML = '<p>May we count your visit with Google Analytics? It uses cookies and helps us see which events people find useful. <a href="/privacy/">Privacy &amp; cookies</a></p>' +
      '<div><button type="button" data-v="no">No thanks</button><button type="button" data-v="yes" class="yes">Accept</button></div>';
    d.addEventListener('click', function (e) {
      var v = e.target && e.target.getAttribute && e.target.getAttribute('data-v');
      if (!v) return;
      set(v);
      d.remove();
      if (v === 'yes') load(); else clearGaCookies();
    });
    document.body.appendChild(d);
  }
  window.ykConsentReset = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    clearGaCookies();
    bar();
  };
  var st = document.createElement('style');
  st.textContent = '#ykConsent{position:fixed;left:12px;right:12px;bottom:12px;z-index:5000;max-width:600px;margin:0 auto;background:#1f0d15;border:1px solid rgba(252,204,132,.3);border-radius:14px;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.5);font-family:Outfit,system-ui,sans-serif;color:#fdf5ec;display:flex;gap:12px;align-items:center;flex-wrap:wrap}' +
    '#ykConsent p{flex:1 1 260px;margin:0;font-size:.86rem;line-height:1.5}#ykConsent a{color:#fccc84}#ykConsent div{display:flex;gap:8px}' +
    '#ykConsent button{font:600 .86rem Outfit,system-ui,sans-serif;padding:9px 18px;border-radius:100px;border:1px solid rgba(252,204,132,.45);background:transparent;color:#fccc84;cursor:pointer}' +
    '#ykConsent button.yes{background:#c9526c;border-color:#c9526c;color:#fff}#ykConsent button:focus-visible{outline:2px solid #fccc84;outline-offset:2px}';
  (document.head || document.documentElement).appendChild(st);
  var v = get();
  if (v === 'yes') load();
  else if (!v) { if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar); }
})();
