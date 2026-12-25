(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const text = (value) => typeof value === 'string' ? value.trim() : '';
  const normalize = (value) => value.normalize('NFKC').toLowerCase();
  const storageKey = 'interview-experience.flashcards.mastered.v1';
  const seen = new Set();
  const cards = [];

  function safeSource(value) {
    try {
      const url = new URL(value);
      return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password
        ? url.href : '';
    } catch {
      return '';
    }
  }

  for (const entry of Array.isArray(window.FLASHCARDS) ? window.FLASHCARDS : []) {
    if (!entry || typeof entry !== 'object') continue;
    const id = text(entry.id);
    const question = text(entry.question);
    if (!id || !question || seen.has(id)) continue;
    seen.add(id);
    const topic = text(entry.topic) || '未分类';
    const answer = text(entry.answer);
    const followup = text(entry.followup);
    const sourceTitle = text(entry.sourceTitle);
    cards.push({
      id, topic, question, answer, followup, sourceTitle,
      sourceUrl: safeSource(text(entry.sourceUrl)),
      searchable: normalize([topic, question, answer, followup, sourceTitle].join('\n')),
    });
  }

  const ui = {
    layout: byId('study-layout'), search: byId('card-search'), topics: byId('topic-filters'),
    matches: byId('match-count'), progress: byId('mastery-progress'),
    progressCount: byId('progress-count'), storageNote: byId('storage-note'),
    card: byId('flashcard'), topic: byId('card-topic'), position: byId('card-position'),
    question: byId('card-question'), reveal: byId('reveal-answer'), revealLabel: byId('reveal-label'),
    mastered: byId('toggle-mastered'), answerPanel: byId('answer-panel'), answer: byId('card-answer'),
    followupPanel: byId('followup-panel'), followup: byId('card-followup'),
    sourceRow: byId('source-row'), source: byId('card-source'), sourceTitle: byId('source-title'),
    navigation: byId('card-navigation'), previous: byId('previous-card'), next: byId('next-card'),
    empty: byId('empty-state'), emptyTitle: byId('empty-title'), emptyDetail: byId('empty-detail'),
    reset: byId('reset-filters'), resources: byId('empty-resources'), status: byId('study-status'),
  };

  let storage = null;
  let mastered = new Set();
  let selectedTopic = null;
  let query = '';
  let matches = [];
  let index = 0;
  let revealed = false;
  let composing = false;
  const topicButtons = new Map();

  function showStorageFallback() {
    storage = null;
    ui.storageNote.textContent = '无法使用本地存储；进度只保留到当前页面关闭或刷新。';
  }

  try {
    storage = window.localStorage;
    const saved = storage.getItem(storageKey);
    if (saved !== null) {
      try {
        const ids = JSON.parse(saved);
        if (Array.isArray(ids)) mastered = new Set(ids.filter((id) => typeof id === 'string'));
      } catch {
        // A malformed prior save should not prevent future saves.
      }
    }
  } catch {
    showStorageFallback();
  }

  function updateProgress() {
    const count = cards.reduce((total, card) => total + Number(mastered.has(card.id)), 0);
    ui.progress.max = cards.length || 1;
    ui.progress.value = count;
    ui.progressCount.textContent = `${count} / ${cards.length}`;
  }

  function renderReveal() {
    ui.reveal.setAttribute('aria-expanded', String(revealed));
    ui.revealLabel.textContent = revealed ? '收起答案' : '查看答案';
    ui.answerPanel.hidden = !revealed;
  }

  function renderCard() {
    const card = matches[index];
    ui.card.hidden = !card;
    ui.navigation.hidden = !card;
    ui.empty.hidden = Boolean(card);
    ui.matches.textContent = `${matches.length} 张闪卡`;
    for (const [topic, button] of topicButtons) {
      button.setAttribute('aria-pressed', String(topic === selectedTopic));
    }

    if (!card) {
      const hasCards = cards.length > 0;
      ui.emptyTitle.textContent = hasCards ? '没有匹配的闪卡' : '闪卡暂未上线';
      ui.emptyDetail.textContent = hasCards
        ? '试试更短的关键词，或切换到其他主题。'
        : '目前还没有可练习的闪卡，可以先查看备考资料。';
      ui.reset.hidden = !hasCards;
      ui.resources.hidden = hasCards;
      ui.status.textContent = ui.emptyTitle.textContent;
      return;
    }

    ui.topic.textContent = card.topic;
    ui.position.textContent = `第 ${index + 1} / ${matches.length} 张`;
    ui.question.textContent = card.question;
    ui.answer.textContent = card.answer || '暂无参考答案。';
    ui.followup.textContent = card.followup;
    ui.followupPanel.hidden = !card.followup;
    ui.mastered.setAttribute('aria-pressed', String(mastered.has(card.id)));
    renderReveal();

    ui.sourceRow.hidden = !card.sourceTitle && !card.sourceUrl;
    ui.source.hidden = !card.sourceUrl;
    ui.sourceTitle.hidden = Boolean(card.sourceUrl) || !card.sourceTitle;
    if (card.sourceUrl) {
      const label = card.sourceTitle || new URL(card.sourceUrl).hostname;
      ui.source.href = card.sourceUrl;
      ui.source.textContent = label;
      ui.source.setAttribute('aria-label', `${label}（在新标签页打开）`);
    } else {
      ui.source.removeAttribute('href');
      ui.source.removeAttribute('aria-label');
      ui.source.textContent = '';
    }
    ui.sourceTitle.textContent = card.sourceTitle;

    // Keep the navigation buttons focusable at the ends so focus doesn't disappear.
    ui.previous.setAttribute('aria-disabled', String(index === 0));
    ui.next.setAttribute('aria-disabled', String(index === matches.length - 1));
    ui.status.textContent = `${ui.position.textContent}，${card.topic}：${card.question}`;
  }

  function applyFilters() {
    const words = query ? query.split(/\s+/u) : [];
    matches = cards.filter((card) => (selectedTopic === null || card.topic === selectedTopic)
      && words.every((word) => card.searchable.includes(word)));
    index = 0;
    revealed = false;
    renderCard();
  }

  function move(step) {
    const target = index + step;
    if (target < 0 || target >= matches.length) return;
    index = target;
    revealed = false;
    renderCard();
  }

  function toggleReveal() {
    if (!matches[index]) return;
    revealed = !revealed;
    renderReveal();
    ui.status.textContent = revealed ? '已展开参考答案。' : '已收起参考答案。';
  }

  const topics = [...new Set(cards.map((card) => card.topic))];
  const initialTopic = new URLSearchParams(window.location.search).get('topic');
  if (topics.includes(initialTopic)) selectedTopic = initialTopic;
  topics.sort((a, b) => a.localeCompare(b, 'zh-CN'));
  for (const topic of [null, ...topics]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = topic === null ? '全部主题' : topic;
    button.addEventListener('click', () => {
      if (selectedTopic !== topic) {
        selectedTopic = topic;
        applyFilters();
      }
    });
    ui.topics.append(button);
    topicButtons.set(topic, button);
  }

  function updateSearch() {
    const nextQuery = normalize(ui.search.value.trim());
    if (query !== nextQuery) {
      query = nextQuery;
      applyFilters();
    }
  }

  ui.search.addEventListener('compositionstart', () => { composing = true; });
  ui.search.addEventListener('compositionend', () => { composing = false; updateSearch(); });
  ui.search.addEventListener('input', (event) => { if (!composing && !event.isComposing) updateSearch(); });
  ui.reset.addEventListener('click', () => {
    ui.search.value = '';
    query = '';
    selectedTopic = null;
    ui.search.focus();
    applyFilters();
  });
  ui.previous.addEventListener('click', () => move(-1));
  ui.next.addEventListener('click', () => move(1));
  ui.reveal.addEventListener('click', toggleReveal);
  ui.mastered.addEventListener('click', () => {
    const card = matches[index];
    if (!card) return;
    if (mastered.has(card.id)) mastered.delete(card.id);
    else mastered.add(card.id);
    ui.mastered.setAttribute('aria-pressed', String(mastered.has(card.id)));
    updateProgress();
    if (storage) {
      try {
        storage.setItem(storageKey, JSON.stringify([...mastered]));
      } catch {
        showStorageFallback();
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.isComposing || composing || event.repeat
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !matches[index]) return;
    const target = event.target;
    if (target instanceof Element && (target.isContentEditable
      || target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'))) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      // A keyboard shortcut can hide the answer or source focused on the old card.
      const oldFocus = document.activeElement;
      const step = event.key === 'ArrowLeft' ? -1 : 1;
      if (index + step >= 0 && index + step < matches.length
        && (ui.answerPanel.contains(oldFocus) || ui.source === oldFocus)) ui.reveal.focus();
      move(step);
    } else if (event.key === ' ' && !(target instanceof Element
      && target.closest('button, a[href], summary, [role="button"]'))) {
      event.preventDefault();
      toggleReveal();
    }
  });

  if (!cards.length) {
    ui.search.disabled = true;
    topicButtons.get(null).disabled = true;
  }
  updateProgress();
  ui.layout.hidden = false;
  applyFilters();
})();
