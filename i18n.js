// Pabhassara Lab — i18n helper: auto-detect + remember preference
// - If user clicks EN/VI, save to localStorage
// - On first visit to index (no preference), redirect en browsers to index-en.html
(function () {
  const KEY = 'pabhassara-lang';
  const isEnPage = /-en\.html$/.test(location.pathname);
  const last = location.pathname.split('/').pop() || '';
  const isIndex = last === '' || last === 'index.html' || last === 'index-en.html';

  // Save preference when user clicks EN/VI
  document.addEventListener('click', function (e) {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (href === 'index-en.html' || href.endsWith('-en.html')) {
      try { localStorage.setItem(KEY, 'en'); } catch (_) {}
    } else if (href === 'index.html' || /^[^\/]+\.html$/.test(href) && !href.includes('-en')) {
      // Any VI detail page from EN page counts as preference VI
      if (isEnPage) {
        try { localStorage.setItem(KEY, 'vi'); } catch (_) {}
      }
    }
  });

  // Auto-redirect only on index (not deep detail pages) and only once
  try {
    const pref = localStorage.getItem(KEY);
    if (pref) return; // user already chose
    if (!isIndex) return;
    if (isEnPage) return; // already on EN
    const lang = (navigator.language || navigator.userLanguage || 'vi').toLowerCase();
    if (lang.startsWith('en')) {
      // Don't redirect crawlers
      if (/bot|crawl|spider/i.test(navigator.userAgent)) return;
      const enPath = location.pathname.replace(/index\.html$|\/$/, 'index-en.html');
      // If we are at root without file, go to index-en.html
      const target = enPath.includes('index-en.html') ? enPath : location.pathname + 'index-en.html';
      // Use replace to not pollute history, but only if file exists check not possible statically — just redirect
      // To avoid flash, do it quickly
      location.replace(target);
    }
  } catch (_) {}
})();
