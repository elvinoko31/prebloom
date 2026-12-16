(() => {
  const themeKey = 'prebloom-alpha-theme';
  const textKey = 'prebloom-alpha-text';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const sizes = ['small', 'medium', 'large', 'extra-large'];
  let preference = null;
  let text = { size: 'medium', bold: false };

  function readText(value) {
    try {
      const saved = JSON.parse(value || '{}');
      return { size: sizes.includes(saved?.size) ? saved.size : 'medium', bold: saved?.bold === true };
    } catch { return { size: 'medium', bold: false }; }
  }

  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'dark' || saved === 'light') preference = saved;
    text = readText(localStorage.getItem(textKey));
  } catch {
    // Theme switching remains available when browser storage is restricted.
  }

  function applyText() {
    document.documentElement.dataset.fontSize = text.size;
    document.documentElement.dataset.bold = String(text.bold);
    document.querySelectorAll('[data-font-size]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.fontSize === text.size));
    });
    const button = document.querySelector('#boldTextToggle');
    if (button) {
      button.setAttribute('aria-pressed', String(text.bold));
      button.textContent = text.bold ? '粗體文字：開' : '粗體文字：關';
    }
  }

  function saveText() {
    let saved = true;
    try { localStorage.setItem(textKey, JSON.stringify(text)); } catch { saved = false; }
    applyText();
    document.querySelector('#appearanceStatus').textContent = saved ? '已保存閱讀偏好。' : '已套用；呢個瀏覽器暫時無法保存設定。';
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
  applyText();
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme();
    applyText();
    document.querySelector('#themeToggle').addEventListener('click', () => {
      preference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(themeKey, preference);
      } catch {
        // Keep the chosen theme active for the current page.
      }
      applyTheme();
    });
    document.querySelectorAll('[data-font-size]').forEach(button => {
      button.addEventListener('click', () => { text.size = button.dataset.fontSize; saveText(); });
    });
    document.querySelector('#boldTextToggle').addEventListener('click', () => { text.bold = !text.bold; saveText(); });
  });
  systemTheme.addEventListener('change', () => {
    if (preference === null) applyTheme();
  });
  window.addEventListener('storage', event => {
    if (event.key === themeKey || event.key === null) {
      preference = event.newValue === 'dark' || event.newValue === 'light' ? event.newValue : null;
      applyTheme();
    }
    if (event.key === textKey || event.key === null) {
      text = readText(event.newValue);
      applyText();
    }
  });
})();
