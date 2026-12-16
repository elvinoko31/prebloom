(() => {
  'use strict';
  const key = 'prebloom-alpha-language';
  const languages = [
    ['zh-HK', '繁體中文（香港）'], ['zh-Hant', '繁體中文（普通話）'],
    ['en-GB', 'English (UK)'], ['en-US', 'English (US)'],
    ['fr', 'Français'], ['de', 'Deutsch'], ['es', 'Español'], ['nl', 'Nederlands']
  ];
  const columns = { 'en-US': 1, 'en-GB': 1, 'zh-Hant': 2, fr: 3, de: 4, es: 5, nl: 6 };
  const catalog = new Map(window.PREBLOOM_TRANSLATIONS.map(row => [row[0], row]));
  const reverse = new Map();
  for (const row of catalog.values()) for (const value of row) if (!reverse.has(value)) reverse.set(value, row[0]);
  let preference = 'auto';
  try { const saved = localStorage.getItem(key); if (saved === 'auto' || languages.some(([id]) => id === saved)) preference = saved; } catch {}

  function detect(values) {
    for (const value of values || []) {
      const tag = String(value).toLowerCase().replace(/_/g, '-');
      if (/^zh(?:-|$)/.test(tag) || /^yue(?:-|$)/.test(tag)) return /hk|mo|^yue/.test(tag) ? 'zh-HK' : 'zh-Hant';
      if (/^en(?:-|$)/.test(tag)) return /^en-gb(?:-|$)/.test(tag) ? 'en-GB' : 'en-US';
      for (const id of ['fr', 'de', 'es', 'nl']) if (tag === id || tag.startsWith(id + '-')) return id;
    }
    return 'en-US';
  }
  let locale = preference === 'auto' ? detect(navigator.languages?.length ? navigator.languages : [navigator.language]) : preference;
  function text(source, params = {}) {
    const row = catalog.get(source);
    let result = row ? (locale === 'zh-HK' ? row[0] : row[columns[locale]] || row[1]) : source;
    if (locale === 'en-GB') result = result.replace(/Personalization/g, 'Personalisation').replace(/personalization/g, 'personalisation').replace(/graysexual/g, 'greysexual').replace(/summarize/g, 'summarise');
    return result.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(params, name) ? String(params[name]) : match);
  }
  const patterns = [...catalog.keys()].filter(source => /\{\w+\}/.test(source)).map(source => {
    const names = [];
    const pattern = source.split(/(\{\w+\})/).map(part => {
      if (/^\{\w+\}$/.test(part)) { names.push(part.slice(1, -1)); return '(.+?)'; }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('');
    return { source, names, regex: new RegExp('^' + pattern + '$') };
  });
  function resolve(value) {
    if (catalog.has(value)) return { source: value, params: {} };
    if (reverse.has(value)) return { source: reverse.get(value), params: {} };
    for (const item of patterns) {
      const match = value.match(item.regex);
      if (match) return { source: item.source, params: Object.fromEntries(item.names.map((name, index) => [name, match[index + 1]])) };
    }
    return null;
  }
  const records = new WeakMap();
  const attributes = new WeakMap();
  const skip = '[translate="no"], [data-user-content], script, style, svg, .message.user, .language-select';
  function renderRecord(value, old) {
    const record = old && value === old.rendered ? old : resolve(value.trim());
    if (!record) return null;
    const result = text(record.source, record.params);
    const prefix = value.match(/^\s*/)[0], suffix = value.match(/\s*$/)[0];
    return { ...record, rendered: prefix + result + suffix };
  }
  function render() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.parentElement || node.parentElement.closest(skip) || !node.nodeValue.trim()) continue;
      const record = renderRecord(node.nodeValue, records.get(node));
      if (record) { records.set(node, record); if (node.nodeValue !== record.rendered) node.nodeValue = record.rendered; }
    }
    document.querySelectorAll('[placeholder], [aria-label], [alt], [title]').forEach(element => {
      // Logo alt text is interface copy; brand names and user values stay untouched.
      if (element.closest('[data-user-content], .message.user, .language-select')) return;
      const stored = attributes.get(element) || {};
      for (const name of ['placeholder', 'aria-label', 'alt', 'title']) {
        if (!element.hasAttribute(name)) continue;
        const value = element.getAttribute(name), record = renderRecord(value, stored[name]);
        if (record) { stored[name] = record; if (value !== record.rendered) element.setAttribute(name, record.rendered); }
      }
      attributes.set(element, stored);
    });
    document.title = text('PreBloom｜頂更情人 · Web App');
  }
  // Preserve stable stored values when option labels are translated.
  document.querySelectorAll('option').forEach(option => { if (!option.hasAttribute('value')) option.value = option.textContent; });
  for (const [id, selectorId] of [['welcomeModal', 'welcomeLanguage'], ['accountModal', 'accountLanguage']]) {
    const label = document.createElement('label'); label.className = 'language-setting entry-language';
    label.htmlFor = selectorId;
    const caption = document.createElement('span'); caption.textContent = '語言 / Language';
    const select = document.createElement('select'); select.id = selectorId; select.className = 'language-select';
    label.append(caption, select);
    document.querySelector(`#${id} .modal-card`).prepend(label);
  }
  function updateSelectors() {
    document.querySelectorAll('.language-select').forEach(select => {
      const options = [['auto', text('跟隨裝置語言')], ...languages];
      // Rebuild only on explicit language changes, leaving keyboard navigation intact.
      select.replaceChildren(...options.map(([value, label]) => {
        const option = document.createElement('option'); option.value = value; option.textContent = label;
        if (value !== 'auto') option.lang = value;
        return option;
      }));
      select.value = preference;
    });
    const name = languages.find(([id]) => id === locale)[1];
    document.querySelector('#languageStatus').textContent = text('目前語言：{language}', { language: name });
  }
  function apply() {
    locale = preference === 'auto' ? detect(navigator.languages?.length ? navigator.languages : [navigator.language]) : preference;
    document.documentElement.lang = locale;
    updateSelectors(); render();
    window.dispatchEvent(new CustomEvent('prebloom:languagechange', { detail: { locale } }));
  }
  document.querySelectorAll('.language-select').forEach(select => select.addEventListener('change', () => {
    preference = select.value;
    let saved = true;
    try { localStorage.setItem(key, preference); } catch { saved = false; }
    apply();
    const status = document.querySelector('#languageStatus');
    if (!saved) status.textContent = text('已套用；呢個瀏覽器暫時無法保存設定。');
  }));
  window.addEventListener('languagechange', () => { if (preference === 'auto') apply(); });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    const value = event.key === null ? 'auto' : event.newValue;
    preference = languages.some(([id]) => id === value) ? value : 'auto'; apply();
  });
  window.prebloomI18n = { t: text, detect, get locale() { return locale; }, get preference() { return preference; } };
  apply();
  // Translate only our known UI copy. No network translation and no user-text rewriting.
  const observer = new MutationObserver(mutations => {
    if (mutations.some(mutation => {
      const element = mutation.target.nodeType === 1 ? mutation.target : mutation.target.parentElement;
      return element && !element.closest(skip);
    })) render();
  });
  observer.observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'alt', 'title'] });
})();
