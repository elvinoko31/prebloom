(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PreBloomChat = factory().ChatTimeline;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const REPLY_DELAY = 2000;
  const CHARACTER_DELAY = 30;
  function dayKey(date, timeZone) {
    const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone }).formatToParts(date);
    const part = name => parts.find(item => item.type === name).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  }
  function dateLabel(date, locale, timeZone) {
    return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric', timeZone }).format(date);
  }
  function timeLabel(date, locale, timeZone) {
    return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(date);
  }
  function characters(text, locale) {
    return typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(text), item => item.segment)
      : Array.from(text);
  }

  class ChatTimeline {
    constructor(options) {
      this.document = options.document;
      this.container = options.container;
      this.announcer = options.announcer;
      this.t = options.t || (value => value);
      this.locale = options.locale || (() => 'zh-HK');
      this.now = options.now || (() => new Date());
      this.clock = options.clock || { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: id => clearTimeout(id) };
      this.reducedMotion = options.reducedMotion || (() => false);
      this.timeZone = options.timeZone;
      this.sessions = new Map();
      this.active = null;
      this.elements = new Map();
      this.nextId = 0;
    }
    element(tag, className, text) {
      const element = this.document.createElement(tag);
      if (className) element.className = className;
      if (text !== undefined) element.textContent = text;
      return element;
    }
    message(kind, text, streaming = false, sender = null) {
      return { id: ++this.nextId, kind, text, timestamp: this.now(), streaming, sender };
    }
    open(role, greetings, figure = {}) {
      const identity = {
        name: figure.name || role,
        icon: figure.icon || '✦',
        kind: ['lover', 'friend', 'mentor'].includes(figure.kind) ? figure.kind : 'custom'
      };
      if (!this.sessions.has(role)) this.sessions.set(role, {
        messages: greetings.map(text => this.message('ai', this.t(text), false, identity)),
        figure: identity, queue: [], processing: false, waiting: false, timer: null
      });
      this.active = role;
      this.render(true);
    }
    hide() { this.active = null; this.elements.clear(); }
    nearBottom() {
      return this.container.scrollHeight - this.container.scrollTop - this.container.clientHeight < 90;
    }
    scrollBottom() { this.container.scrollTop = this.container.scrollHeight; }
    companionRow(bubble, sender) {
      const row = this.element('div', 'message-row ai');
      row.dataset.avatarKind = sender.kind;
      const avatar = this.element('span', 'message-avatar', sender.icon);
      avatar.setAttribute('aria-hidden', 'true');
      avatar.setAttribute('translate', 'no');
      row.appendChild(avatar); row.appendChild(bubble);
      return row;
    }
    senderLabel(sender) {
      const label = this.element('div', 'message-sender', sender.name);
      label.setAttribute('translate', 'no');
      label.setAttribute('data-user-content', '');
      return label;
    }
    render(forceBottom = false) {
      const session = this.sessions.get(this.active);
      if (!session) return;
      const follow = forceBottom || this.nearBottom(), previousScroll = this.container.scrollTop;
      const fragment = this.document.createDocumentFragment();
      this.elements.clear();
      let previousDay = null;
      for (const message of session.messages) {
        const key = dayKey(message.timestamp, this.timeZone);
        if (key !== previousDay) {
          const divider = this.element('div', 'chat-day-divider');
          const date = this.element('time', 'chat-date-chip', dateLabel(message.timestamp, this.locale(), this.timeZone));
          date.setAttribute('datetime', key); date.setAttribute('translate', 'no');
          divider.appendChild(date); fragment.appendChild(divider); previousDay = key;
        }
        const bubble = this.element('article', `message ${message.kind}`);
        bubble.dataset.messageId = String(message.id);
        bubble.setAttribute('aria-busy', String(message.streaming));
        const body = this.element('div', 'message-text', message.text);
        body.setAttribute('translate', 'no'); body.setAttribute('data-user-content', '');
        const time = this.element('time', 'message-time', timeLabel(message.timestamp, this.locale(), this.timeZone));
        time.setAttribute('datetime', message.timestamp.toISOString());
        time.setAttribute('translate', 'no');
        time.title = dateLabel(message.timestamp, this.locale(), this.timeZone) + ' ' + timeLabel(message.timestamp, this.locale(), this.timeZone);
        if (message.kind === 'ai') bubble.appendChild(this.senderLabel(message.sender));
        bubble.appendChild(body); bubble.appendChild(time);
        fragment.appendChild(message.kind === 'ai' ? this.companionRow(bubble, message.sender) : bubble);
        this.elements.set(message.id, { bubble, body });
      }
      if (session.waiting || session.queue.length) {
        const typing = this.element('div', 'message ai typing-indicator');
        typing.setAttribute('role', 'status');
        typing.setAttribute('aria-label', this.t('AI 正在準備回覆…'));
        const dots = this.element('span', 'typing-dots'); dots.setAttribute('aria-hidden', 'true');
        for (let index = 0; index < 3; index++) dots.appendChild(this.element('span', 'typing-dot'));
        typing.appendChild(this.senderLabel(session.figure));
        typing.appendChild(dots); fragment.appendChild(this.companionRow(typing, session.figure));
      }
      this.container.replaceChildren(fragment);
      this.container.setAttribute('aria-label', this.t('對話記錄'));
      if (follow) this.scrollBottom(); else this.container.scrollTop = previousScroll;
    }
    send(role, text, replySource) {
      const session = this.sessions.get(role);
      if (!session || !text.trim()) return;
      session.messages.push(this.message('user', text));
      session.queue.push(replySource);
      this.process(role, session);
      if (role === this.active) this.render(true);
    }
    process(role, session) {
      if (session.processing || !session.queue.length) return;
      session.processing = true;
      session.waiting = true;
      const source = session.queue.shift();
      session.timer = this.clock.setTimeout(() => {
        session.waiting = false;
        const fullText = this.t(source);
        const message = this.message('ai', '', true, session.figure);
        session.messages.push(message);
        if (role === this.active) this.render();
        const pieces = characters(fullText, this.locale());
        let index = 0;
        const finish = () => {
          message.streaming = false;
          session.processing = false;
          session.timer = null;
          if (role === this.active) {
            const element = this.elements.get(message.id);
            if (element) { element.body.textContent = message.text; element.bubble.setAttribute('aria-busy', 'false'); }
            // Screen readers hear the completed reply once, not every character.
            this.announcer.textContent = message.text;
          }
          this.process(role, session);
          if (role === this.active) this.render();
        };
        const reveal = () => {
          if (this.reducedMotion()) {
            message.text = fullText;
            finish();
            return;
          }
          if (index >= pieces.length) { finish(); return; }
          const next = pieces[index++];
          message.text += next;
          if (role === this.active) {
            const follow = this.nearBottom(), element = this.elements.get(message.id);
            if (element) element.body.appendChild(this.element('span', 'message-character', next));
            if (follow) this.scrollBottom();
          }
          session.timer = this.clock.setTimeout(reveal, CHARACTER_DELAY);
        };
        reveal();
      }, REPLY_DELAY);
    }
    refreshLabels() { if (this.active !== null) this.render(); }
    dispose() {
      for (const session of this.sessions.values()) if (session.timer !== null) this.clock.clearTimeout(session.timer);
      this.sessions.clear(); this.hide();
    }
  }
  return { ChatTimeline, dayKey, dateLabel, timeLabel, characters, REPLY_DELAY, CHARACTER_DELAY };
});
