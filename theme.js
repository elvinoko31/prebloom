(() => {
  const themeKey = 'prebloom-alpha-theme';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = null;

  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'dark' || saved === 'light') preference = saved;
  } catch {
    // Theme switching remains available when browser storage is restricted.
  }

  function applyTheme() {
    const dark = preference === 'dark' || (preference === null && systemTheme.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const button = document.querySelector('#themeToggle');
    if (button) {
      button.setAttribute('aria-pressed', String(dark));
      button.textContent = dark ? '黑夜模式：開' : '黑夜模式：關';
      button.title = dark ? '切換至淺色模式' : '切換至黑夜模式';
    }
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = dark ? '#141b22' : '#fffaf3';
  }

  applyTheme();
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme();
    document.querySelector('#themeToggle').addEventListener('click', () => {
      preference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(themeKey, preference);
      } catch {
        // Keep the chosen theme active for the current page.
      }
      applyTheme();
    });
  });
  systemTheme.addEventListener('change', () => {
    if (preference === null) applyTheme();
  });
  window.addEventListener('storage', event => {
    if (event.key === themeKey || event.key === null) {
      preference = event.newValue === 'dark' || event.newValue === 'light' ? event.newValue : null;
      applyTheme();
    }
  });
})();
