(() => {
  'use strict';

  const frame = document.querySelector('.hero-background');
  const hero = document.querySelector('.hero');
  const stage = document.querySelector('#hero-stage');
  const heroCopy = document.querySelector('.hero-copy');
  const overlay = document.querySelector('.hero-provider-overlay');
  const card = document.querySelector('.hero-provider-card');
  if (!frame || !hero || !stage || !heroCopy || !overlay || !card || typeof window.createOctopusModelCard !== 'function') return;

  const origin = 'https://octopusx.ai';
  const directory = `${origin}/external/modelPlaza/modelList/modelListIndex`;
  const providers = {
    openai: { name: 'OpenAI', vendor: 'OpenAI', examples: [
      ['gpt-6-astra', 'GPT-6 Astra', 'Reasoning, coding and agentic workflows.'],
      ['gpt-5.6-sol', 'GPT-5.6 Sol', 'Reasoning, coding and multimodal tasks.']
    ] },
    deepseek: { name: 'DeepSeek', vendor: 'DeepSeek', examples: [
      ['deepseek-v4-pro', 'DeepSeek V4 Pro', 'Reasoning, long context and tool use.'],
      ['deepseek-v4-flash', 'DeepSeek V4 Flash', 'A smaller model in the DeepSeek V4 family.']
    ] },
    google: { name: 'Google', vendor: 'Google', examples: [
      ['gemini-3.1-flash-image', 'Gemini 3.1 Flash Image', 'Image generation and editing.'],
      ['gemini-3.1-flash-image-preview', 'Gemini 3.1 Flash Image Preview', 'A preview model for image generation and editing.']
    ] },
    anthropic: { name: 'Anthropic', vendor: 'Anthropic', examples: [
      ['claude-fable-5-1', 'Claude Fable 5.1', 'Reasoning, coding and agentic workflows.'],
      ['claude-fable-5', 'Claude Fable 5', 'Reasoning, coding and agentic workflows.']
    ] },
    meta: { name: 'Meta', vendor: 'Meta', examples: [
      ['llama-4-scout', 'Llama 4 Scout', 'A multimodal model for text and images.', 'https://ai.meta.com/resources/models-and-libraries/llama-downloads/'],
      ['llama-4-maverick', 'Llama 4 Maverick', 'A multimodal model for text and images.', 'https://ai.meta.com/resources/models-and-libraries/llama-downloads/']
    ] },
    alibabacloud: { name: 'Alibaba Cloud', vendor: 'Alibaba', examples: [
      ['wan3.0-video', 'Wan 3.0', 'Multimodal video generation and editing.'],
      ['qwen3.8-flash', 'Qwen3.8 Flash', 'A Qwen model for text generation.', 'https://www.alibabacloud.com/help/en/model-studio/models']
    ] },
    mistral: { name: 'Mistral AI', vendor: 'Mistral', examples: [
      ['mistral-large-4', 'Mistral Large 4', 'A general-purpose multimodal model.', 'https://docs.mistral.ai/models/mistral-large-4-0'],
      ['mistral-small-4', 'Mistral Small 4', 'A multimodal model for reasoning and coding.', 'https://docs.mistral.ai/models/mistral-small-4-0-26-03']
    ] },
    bytedance: { name: 'ByteDance', vendor: 'ByteDance', examples: [
      ['seedance-2.5', 'Seedance 2.5', 'Multimodal video generation.'],
      ['seedream-4-0', 'Seedream 4.0', 'Image generation and editing.']
    ] },
    xai: { name: 'xAI', vendor: 'xAI', examples: [
      ['grok-imagine-video', 'Grok Imagine Video', 'Video generation.'],
      ['grok-4', 'Grok 4', 'A reasoning model with tool use.', 'https://x.ai/news/grok-4']
    ] },
    minimax: { name: 'MiniMax', vendor: 'MiniMax', examples: [
      ['minimax-m2.5', 'MiniMax-M2.5', 'Reasoning, coding and agentic tool use.', 'https://www.minimax.io/news/minimax-m25'],
      ['hailuo-2.3', 'Hailuo 2.3', 'A video generation model.', 'https://www.minimax.io/news/minimax-hailuo-23']
    ] }
  };
  const graph = document.querySelector('.hero-model-graph');
  const lines = graph.querySelector('.hero-model-lines');
  const nodes = graph.querySelector('.hero-model-nodes');
  const graphClose = graph.querySelector('.hero-model-graph-close');
  const content = card.querySelector('.hero-provider-content');
  const closeButton = card.querySelector('.hero-provider-close');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const svgNamespace = 'http://www.w3.org/2000/svg';
  let active = null;
  let pendingFocus = null;
  let graphProvider = null;
  let entries = [];
  let activeModel = null;
  let pinned = false;
  let hideTimer = 0;
  let focusFirstNode = false;
  let modelsRequest = null;
  let sourceDocument = null;
  let sourceButtons = [];
  let buttons = [];

  function updateSceneMask() {
    const bounds = stage.getBoundingClientRect(), heroBounds = hero.getBoundingClientRect();
    const mobile = innerWidth <= 740;
    const start = mobile ? bounds.top - heroBounds.top : bounds.left - heroBounds.left;
    const feather = (mobile ? bounds.height * .10 : bounds.width * .17);
    hero.style.setProperty('--hero-mask-start', `${Math.max(0, start)}px`);
    hero.style.setProperty('--hero-mask-feather', `${Math.max(1, feather)}px`);
  }

  function setSelection(provider) {
    buttons.forEach(button => button.setAttribute('aria-expanded', String(button.dataset.provider === provider)));
  }

  function syncOverlay(event) {
    const state = event?.detail || sourceDocument?.querySelector('.provider-marks.is-ready')?.ringState;
    const positions = state?.positions;
    if (!positions || !sourceButtons.length) return;
    const frameRect = frame.getBoundingClientRect(), heroRect = hero.getBoundingClientRect();
    buttons.forEach((button, index) => {
      button.style.setProperty('--ring-x', `${frameRect.left - heroRect.left + positions[index * 3]}px`);
      button.style.setProperty('--ring-y', `${frameRect.top - heroRect.top + positions[index * 3 + 1]}px`);
      button.style.setProperty('--depth-opacity', positions[index * 3 + 2]);
    });
    if (state.zoom > 1.005) {
      const top = Math.max(0, frameRect.top - heroRect.top), left = Math.max(0, frameRect.left - heroRect.left);
      const right = Math.max(0, heroRect.right - frameRect.right), bottom = Math.max(0, heroRect.bottom - frameRect.bottom);
      overlay.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px)`;
    } else overlay.style.removeProperty('clip-path');
    overlay.hidden = false;

    const provider = pendingFocus || active;
    const index = sourceButtons.findIndex(button => button.dataset.provider === provider);
    if (index < 0 || graphProvider !== provider) return;
    const x = frameRect.left - heroRect.left + positions[index * 3];
    const y = frameRect.top - heroRect.top + positions[index * 3 + 1];
    layoutGraph(x, y, frameRect, heroRect);
    const visible = motion.matches || state.zoom >= 1.55;
    graph.classList.toggle('is-visible', visible);
    graph.inert = !visible;
    if (visible && focusFirstNode && active && entries.length) {
      focusFirstNode = false;
      entries[0].button.focus({ preventScroll: true });
    }
    positionCard();
  }

  function attachProviders() {
    if (sourceDocument) sourceDocument.removeEventListener('octopus-provider-layout', syncOverlay);
    sourceDocument = frame.contentDocument;
    sourceButtons = sourceDocument ? [...sourceDocument.querySelectorAll('.provider-button')] : [];
    buttons = sourceButtons.map(source => {
      const button = source.cloneNode(true);
      button.className = 'hero-provider-button';
      button.removeAttribute('style');
      button.setAttribute('aria-controls', 'hero-model-graph');
      button.removeAttribute('aria-haspopup');
      button.addEventListener('click', event => open(button.dataset.provider, event.detail === 0));
      button.addEventListener('pointerenter', relayPointer, { passive: true });
      button.addEventListener('pointerleave', relayPointer, { passive: true });
      button.addEventListener('pointerdown', beginFocus, { passive: true });
      button.addEventListener('pointerup', finishFocus, { passive: true });
      button.addEventListener('pointercancel', finishFocus, { passive: true });
      return button;
    });
    overlay.replaceChildren(...buttons);
    overlay.hidden = true;
    sourceDocument?.addEventListener('octopus-provider-layout', syncOverlay);
    syncOverlay();
  }

  function relayPointer(event) {
    if (!sourceDocument || !frame.contentWindow || !event.target.closest('.hero-provider-button')) return;
    const bounds = frame.getBoundingClientRect();
    sourceDocument.dispatchEvent(new frame.contentWindow.CustomEvent('octopus-provider-pointer', { detail: {
      type: event.type, clientX: event.clientX - bounds.left, clientY: event.clientY - bounds.top,
      isPrimary: event.isPrimary, pointerType: event.pointerType
    } }));
  }

  function setCameraFocus(provider) {
    hero.classList.toggle('is-immersive', Boolean(provider));
    heroCopy.inert = Boolean(provider);
    if (!sourceDocument || !frame.contentWindow) return;
    sourceDocument.dispatchEvent(new frame.contentWindow.CustomEvent('octopus-provider-focus', { detail: { provider } }));
  }

  function beginFocus(event) {
    if (event.isPrimary === false || event.button !== 0) return;
    const button = event.currentTarget, provider = button.dataset.provider;
    if (active && active !== provider) close();
    pendingFocus = provider;
    prepareGraph(provider);
    try { button.setPointerCapture(event.pointerId); } catch {}
    setCameraFocus(provider);
  }

  function finishFocus(event) {
    const provider = event.currentTarget.dataset.provider;
    if (event.type === 'pointercancel') {
      pendingFocus = null;
      if (active) prepareGraph(active); else clearGraph();
      setCameraFocus(active);
      return;
    }
    setTimeout(() => {
      if (pendingFocus !== provider) return;
      pendingFocus = null;
      if (active) prepareGraph(active); else clearGraph();
      setCameraFocus(active);
    }, 0);
  }

  function layoutGraph(x, y, frameRect, heroRect) {
    const left = frameRect.left - heroRect.left, right = frameRect.right - heroRect.left;
    const top = frameRect.top - heroRect.top, bottom = frameRect.bottom - heroRect.top;
    const mobile = innerWidth <= 740;
    const leftSpace = x - left, rightSpace = right - x;
    const useBothSides = mobile && leftSpace >= 115 && rightSpace >= 115;
    const side = !mobile && rightSpace >= 250 ? 1 : (rightSpace >= leftSpace ? 1 : -1);
    const vertical = Math.min(mobile ? 68 : 108, Math.max(26, frameRect.height * (mobile ? .27 : .24)));
    const distance = mobile ? Math.max(38, Math.min(70, frameRect.width * .18))
      : Math.max(55, Math.min(172, (side > 0 ? rightSpace : leftSpace) - 205));
    graph.style.setProperty('--graph-top', `${Math.max(0, top)}px`);
    entries.forEach((entry, index) => {
      const direction = useBothSides ? (index % 2 ? 1 : -1) : side;
      const spread = entries.length <= 1 ? 0 : (index / (entries.length - 1) * 2 - 1);
      const dx = direction * (distance + (!mobile && index === 1 ? 30 : 0));
      const px = Math.max(left + 22, Math.min(right - 22, x + dx));
      const py = Math.max(top + 16, Math.min(bottom - 16, y + spread * vertical));
      const availableLabel = direction > 0 ? right - px - 22 : px - left - 22;
      const maxLabel = Math.max(45, Math.min(mobile ? 120 : 220, availableLabel));
      entry.button.dataset.side = direction > 0 ? 'right' : 'left';
      entry.button.style.left = `${px + (direction > 0 ? -4 : 4)}px`;
      entry.button.style.top = `${py}px`;
      entry.button.style.setProperty('--node-label-max', `${maxLabel}px`);
      const vx = px - x, vy = py - y, length = Math.hypot(vx, vy) || 1;
      const sx = x + vx / length * 21, sy = y + vy / length * 21;
      entry.path.setAttribute('d', `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${(sx + vx * .52).toFixed(1)} ${(sy + vy * .13).toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}`);
    });
  }

  function positionCard() {
    if (card.hidden || !activeModel) return;
    const entry = entries.find(item => item.key === activeModel);
    if (!entry || !entry.button.isConnected) { hideModel(); return; }
    const rect = entry.button.getBoundingClientRect(), margin = 12, gap = 10;
    const preferredSide = entry.button.dataset.side;
    const peers = entries.filter(item => item.button.dataset.side === preferredSide).map(item => item.button.getBoundingClientRect());
    const edge = preferredSide === 'right' ? Math.max(...peers.map(item => item.right)) : Math.min(...peers.map(item => item.left));
    const preferredSpace = preferredSide === 'right' ? innerWidth - edge - margin - gap : edge - margin - gap;
    const usePreferredSide = innerWidth > 740 && preferredSpace >= 260;
    card.style.width = usePreferredSide ? `${Math.min(350, preferredSpace)}px` : '';
    const width = card.offsetWidth, height = card.offsetHeight;
    let left, top;
    if (usePreferredSide && preferredSide === 'right') {
      left = edge + gap; top = rect.top + rect.height / 2 - height / 2;
    } else if (usePreferredSide && preferredSide === 'left') {
      left = edge - width - gap; top = rect.top + rect.height / 2 - height / 2;
    } else if (innerWidth - rect.right - margin >= width + gap) {
      left = rect.right + gap; top = rect.top + rect.height / 2 - height / 2;
    } else if (rect.left - margin >= width + gap) {
      left = rect.left - width - gap; top = rect.top + rect.height / 2 - height / 2;
    } else {
      left = rect.left + rect.width / 2 - width / 2;
      const below = innerHeight - rect.bottom - margin;
      const above = rect.top - margin;
      const hub = overlay.querySelector(`.hero-provider-button[data-provider="${graphProvider}"]`)?.getBoundingClientRect();
      const hubY = hub ? hub.top + hub.height / 2 : -1;
      const belowTop = rect.bottom + gap, aboveTop = rect.top - height - gap;
      const belowCoversHub = hubY >= belowTop && hubY <= belowTop + height;
      const aboveCoversHub = hubY >= aboveTop && hubY <= aboveTop + height;
      if (belowCoversHub && above >= height + gap) top = aboveTop;
      else if (aboveCoversHub && below >= height + gap) top = belowTop;
      else top = below >= height + gap || below > above ? belowTop : aboveTop;
    }
    card.style.left = `${Math.max(margin, Math.min(innerWidth - width - margin, left))}px`;
    card.style.top = `${Math.max(margin, Math.min(innerHeight - height - margin, top))}px`;
  }

  function hideModel() {
    clearTimeout(hideTimer);
    hideTimer = 0;
    activeModel = null;
    pinned = false;
    card.hidden = true;
    entries.forEach(entry => entry.button.setAttribute('aria-expanded', 'false'));
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      const current = entries.find(entry => entry.key === activeModel)?.button;
      if (!pinned && !card.matches(':hover') && !current?.matches(':hover') &&
          !card.contains(document.activeElement) && current !== document.activeElement) hideModel();
    }, 420);
  }

  function showModel(entry, pin = false) {
    if (graph.inert || graph.hidden) return;
    clearTimeout(hideTimer);
    pinned = pin;
    if (activeModel !== entry.key || card.hidden) {
      const item = providers[graphProvider];
      const icon = overlay.querySelector(`.hero-provider-button[data-provider="${graphProvider}"] svg`);
      const modelCard = window.createOctopusModelCard(entry.model, { vendorLabel: item.name, icon, ...entry.options });
      content.replaceChildren(modelCard);
      card.setAttribute('aria-label', `${entry.label} model information`);
      card.hidden = false;
      activeModel = entry.key;
      entries.forEach(item => item.button.setAttribute('aria-expanded', String(item.key === entry.key)));
    }
    positionCard();
  }

  function clearGraph() {
    hideModel();
    graphProvider = null;
    focusFirstNode = false;
    graph.hidden = true;
    graph.inert = true;
    graph.classList.remove('is-visible');
    nodes.replaceChildren();
    lines.replaceChildren();
    entries = [];
    setSelection(null);
  }

  function close(restoreFocus = false) {
    const previous = active || pendingFocus;
    if (!previous) return;
    active = null;
    pendingFocus = null;
    clearGraph();
    setCameraFocus(null);
    if (restoreFocus) overlay.querySelector(`.hero-provider-button[data-provider="${previous}"]`)?.focus({ preventScroll: true });
  }

  function chooseModels(provider, models) {
    const item = providers[provider], seen = new Set();
    const matching = models.filter(model => {
      if (model.id == null || String(model.vendor || '').toLowerCase() !== item.vendor.toLowerCase() || seen.has(model.id)) return false;
      seen.add(model.id);
      return true;
    }).slice(0, 3);
    const names = new Set(matching.flatMap(model => [model.name, model.display_name]).filter(Boolean).map(name => String(name).toLowerCase()));
    const examples = matching.length >= 2 ? [] : item.examples.filter(([key, name]) => !names.has(key.toLowerCase()) && !names.has(name.toLowerCase())).slice(0, 2 - matching.length);
    return [
      ...matching.map(model => ({ key: `${provider}:${String(model.name || model.id).toLowerCase()}`, label: model.display_name || model.name || 'Model', model, options: {} })),
      ...examples.map(([key, name, summary, source]) => ({ key: `${provider}:${key.toLowerCase()}`, label: name,
        model: { vendor: item.vendor, display_name: name, summary },
        options: { example: true, href: source || directory, exampleSource: Boolean(source) } }))
    ];
  }

  function renderModels(provider, models) {
    const data = chooseModels(provider, models);
    const previousKey = activeModel;
    const previousPinned = pinned;
    const previouslyFocused = entries.some(entry => entry.button === document.activeElement);
    hideModel();
    nodes.replaceChildren();
    lines.replaceChildren();
    entries = data.map(model => {
      const path = document.createElementNS(svgNamespace, 'path');
      path.setAttribute('class', 'hero-model-line');
      lines.append(path);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hero-model-node';
      button.dataset.modelKey = model.key;
      button.title = model.label;
      button.setAttribute('aria-label', `View ${model.label} model information`);
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', 'hero-model-card');
      button.setAttribute('aria-expanded', 'false');
      const dot = document.createElement('span');
      dot.className = 'hero-model-node-dot';
      dot.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.className = 'hero-model-node-label';
      label.textContent = model.label;
      button.append(dot, label);
      const entry = { ...model, button, path };
      button.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') showModel(entry); });
      button.addEventListener('pointerleave', event => { if (event.pointerType !== 'touch') scheduleHide(); });
      button.addEventListener('focus', () => showModel(entry));
      button.addEventListener('blur', scheduleHide);
      button.addEventListener('click', event => { event.stopPropagation(); showModel(entry, true); });
      nodes.append(button);
      return entry;
    });
    syncOverlay();
    const previous = entries.find(entry => entry.key === previousKey);
    if (previous && previousKey) {
      if (previouslyFocused) previous.button.focus({ preventScroll: true });
      showModel(previous, previousPinned);
    } else if (previouslyFocused && entries.length) {
      if (graph.inert) focusFirstNode = true;
      else entries[0].button.focus({ preventScroll: true });
    }
  }

  function getModels() {
    if (!modelsRequest) {
      modelsRequest = fetch(`${origin}/app/public/pricing/models`, {
        credentials: 'omit', signal: AbortSignal.timeout(12000)
      }).then(response => {
        if (!response.ok) throw new Error('Model list unavailable');
        return response.json();
      }).then(data => {
        if (data.code !== 0 || !Array.isArray(data.data?.items)) throw new Error('Invalid model list');
        return data.data.items;
      }).catch(() => {
        modelsRequest = null;
        return [];
      });
    }
    return modelsRequest;
  }

  function prepareGraph(provider) {
    if (!providers[provider] || graphProvider === provider) return;
    hideModel();
    graphProvider = provider;
    graph.hidden = false;
    graph.inert = true;
    graph.classList.remove('is-visible');
    graph.setAttribute('aria-label', `${providers[provider].name} models`);
    setSelection(provider);
    renderModels(provider, []);
    getModels().then(models => {
      if (graphProvider !== provider || (active !== provider && pendingFocus !== provider)) return;
      renderModels(provider, models);
    });
  }

  function open(provider, fromKeyboard = false) {
    if (!providers[provider]) return;
    pendingFocus = null;
    if (active === provider) { close(true); return; }
    active = provider;
    prepareGraph(provider);
    focusFirstNode = fromKeyboard;
    setCameraFocus(provider);
    syncOverlay();
  }

  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || (location.origin !== 'null' && event.origin !== location.origin)) return;
    if (event.data?.type === 'octopus-provider-close') close();
  });
  frame.addEventListener('load', attachProviders);
  if (frame.contentDocument?.readyState === 'complete') attachProviders();
  updateSceneMask();
  new ResizeObserver(updateSceneMask).observe(stage);
  ['pointermove', 'pointerdown', 'pointerup', 'pointercancel'].forEach(type => overlay.addEventListener(type, relayPointer, { passive: true }));
  graphClose.addEventListener('click', () => close(true));
  closeButton.addEventListener('click', hideModel);
  card.addEventListener('pointerenter', () => clearTimeout(hideTimer));
  card.addEventListener('pointerleave', event => { if (event.pointerType !== 'touch') scheduleHide(); });
  card.addEventListener('focusout', scheduleHide);
  document.addEventListener('pointerdown', event => {
    if ((active || pendingFocus) && !card.contains(event.target) && !graph.contains(event.target) && !event.target.closest('.hero-provider-button')) close();
  });
  document.addEventListener('keydown', event => {
    if ((active || pendingFocus) && event.key === 'Escape') { event.preventDefault(); close(true); }
  });
  window.addEventListener('scroll', () => {
    const bounds = frame.getBoundingClientRect();
    if ((active || pendingFocus) && (bounds.bottom <= 0 || bounds.top >= innerHeight)) close();
    else positionCard();
  }, { passive: true });
  window.addEventListener('resize', () => { updateSceneMask(); syncOverlay(); positionCard(); }, { passive: true });
})();
