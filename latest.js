// Pabhassara Lab — keep download buttons always on latest release
// Each button: <a data-latest="owner/repo" href="...fallback...">Tải bản 1.25.0 ↓</a>
// Fetches https://api.github.com/repos/{repo}/releases/latest (stable only) and updates text/href.
// Falls back silently to hardcoded href if API fails / rate-limited.
document.addEventListener('DOMContentLoaded', () => {
  const els = document.querySelectorAll('[data-latest]');
  if (!els.length) return;

  // One fetch per repo (deduplicate)
  const repos = [...new Set([...els].map(el => el.dataset.latest).filter(Boolean))];
  const cache = new Map();

  const fetchLatest = async (repo) => {
    if (cache.has(repo)) return cache.get(repo);
    const url = `https://api.github.com/repos/${repo}/releases/latest`;
    try {
      const res = await fetch(url, { headers: { 'Accept': 'application/vnd.github+json' } });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      const tag = (data.tag_name || '').trim();
      // GitHub API returns tag like "1.41.0" or "v0.10.6" — keep as is for URL
      const version = tag.replace(/^v/, '');
      const href = `https://github.com/${repo}/releases/tag/${encodeURIComponent(tag)}`;
      const isNew = (() => {
        if (!data.published_at) return false;
        const days = (Date.now() - new Date(data.published_at).getTime()) / 86400000;
        return days <= 30;
      })();
      const info = { tag, version, href, published_at: data.published_at, isNew };
      cache.set(repo, info);
      return info;
    } catch (e) {
      cache.set(repo, null);
      return null;
    }
  };

  repos.forEach(async (repo) => {
    const info = await fetchLatest(repo);
    if (!info) return;
    els.forEach(el => {
      if (el.dataset.latest !== repo) return;
      // Update href
      el.href = info.href;
      // Update text: keep prefix language-aware, replace version part
      // el.textContent like "Tải bản 1.25.0 ↓" or "Download v1.25.0 ↓"
      const arrow = el.textContent.includes('↓') ? ' ↓' : '';
      const isEn = document.documentElement.lang === 'en' || /-en\.html$/.test(location.pathname);
      const prefix = isEn ? (el.textContent.includes('Download') ? 'Download ' : 'Download ') : 'Tải bản ';
      // Keep original v prefix style if it had 'v'
      const hadV = /v\d/.test(el.textContent);
      const displayTag = hadV && !info.tag.startsWith('v') ? 'v' + info.tag : info.tag;
      // For version without v already like "1.41.0", show as "1.41.0" ; for v0.10.6 show "v0.10.6"
      el.textContent = prefix + displayTag + arrow;

      // Add/update "Mới" / "New" badge next to button if recent (only once per button)
      if (info.isNew && !el.nextElementSibling?.classList?.contains('latest-badge')) {
        const badge = document.createElement('span');
        badge.className = 'badge latest-badge';
        badge.style.cssText = 'margin-left:8px;background:var(--saffron);color:#fff;border-color:var(--saffron);';
        badge.textContent = isEn ? 'New' : 'Mới';
        badge.title = new Date(info.published_at).toLocaleDateString(isEn ? 'en-GB' : 'vi-VN');
        el.insertAdjacentElement('afterend', badge);
      }
      // Update subtle helper text nearby if present (step 1 instructions)
      // Look for sibling step that contains same repo link
      document.querySelectorAll(`a[href*="github.com/${repo}/releases/tag/"]`).forEach(a => {
        // Only update those not already handled (the data-latest ones already done) but the in-page step links share href
        if (a.dataset.latest) return;
        a.href = info.href;
      });
    });
  });
});
