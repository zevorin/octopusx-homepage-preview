// A lightweight, local adaptation of the Scrambled Text interaction in React Bits.
(() => {
  const preference = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  if (!preference.matches) return;
  document.querySelectorAll('[data-scramble-heading]').forEach(heading => {

  const original = heading.textContent;
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  const characters = [];
  original.split(/(\s+)/).forEach(word => {
    if (/^\s+$/.test(word)) {
      visual.append(document.createTextNode(word));
      return;
    }
    const group = document.createElement('span');
    group.className = 'scramble-word';
    for (const letter of word) {
      const character = document.createElement('span');
      character.className = 'scramble-character';
      const sizer = document.createElement('span');
      sizer.className = 'scramble-sizer';
      sizer.textContent = letter;
      const glyph = document.createElement('span');
      glyph.className = 'scramble-glyph';
      glyph.textContent = letter;
      character.append(sizer, glyph);
      group.append(character);
      characters.push({character, glyph, letter, until: 0});
    }
    visual.append(group);
  });
  heading.setAttribute('aria-label', original);
  heading.replaceChildren(visual);

  let timer = 0;
  let frame = 0;
  let pointer = null;
  const symbols = '.:';
  const reset = () => {
    clearInterval(timer);
    timer = 0;
    characters.forEach(item => {
      item.until = 0;
      item.glyph.textContent = item.letter;
      item.glyph.classList.remove('is-scrambled');
    });
  };
  const tick = () => {
    const now = performance.now();
    let active = false;
    characters.forEach(item => {
      if (item.until <= now) {
        if (item.glyph.classList.contains('is-scrambled')) {
          item.glyph.textContent = item.letter;
          item.glyph.classList.remove('is-scrambled');
        }
        return;
      }
      active = true;
      item.glyph.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      item.glyph.classList.add('is-scrambled');
    });
    if (!active) reset();
  };
  heading.addEventListener('pointermove', event => {
    if (!preference.matches || event.pointerType === 'touch') return;
    pointer = {x: event.clientX, y: event.clientY};
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const now = performance.now();
      characters.forEach(item => {
        const rect = item.character.getBoundingClientRect();
        const dx = pointer.x - (rect.left + rect.width / 2);
        const dy = pointer.y - (rect.top + rect.height / 2);
        if (dx * dx + dy * dy < 30 * 30) item.until = now + 400;
      });
      if (!timer && characters.some(item => item.until > now)) {
        tick();
        timer = setInterval(tick, 70);
      }
    });
  }, {passive: true});
  preference.addEventListener('change', event => {
    if (!event.matches) reset();
  });
  });
})();
