(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  document.documentElement.classList.add('motion-ready');
  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const element = entry.target;
      if (entry.isIntersecting) {
        element.classList.add('reveal-visible');
      } else if (entry.boundingClientRect.top >= window.innerHeight * .9) {
        // Reset only when the element moves back below the trigger line.
        element.classList.remove('reveal-visible');
      }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });

  const observe = (element, index = 0) => {
    if (!(element instanceof HTMLElement) || element.dataset.revealObserved) return;
    element.dataset.revealObserved = 'true';
    element.style.setProperty('--reveal-delay', `${Math.min(index % 3, 2) * 100}ms`);
    const bounds = element.getBoundingClientRect();
    element.classList.add('reveal-item');
    // Do not hide content that was already visible or passed on page load.
    if (bounds.top < window.innerHeight * .9) element.classList.add('reveal-visible');
    observer.observe(element);
  };

  const elements = document.querySelectorAll('.content-section:not(#models) .section-heading, .category-grid > a, .featured-heading, .split-panel, .start-grid > *, .start-docs, .why-grid > *, .faq > h2, .faq-list, .footer-inner > *, .footer-base');
  elements.forEach(element => observe(element, Array.prototype.indexOf.call(element.parentElement.children, element)));

  // Cards can arrive after the page has already rendered.
  document.querySelectorAll('#featured-models, #article-grid').forEach(container => {
    const observeChildren = () => [...container.children].forEach((element, index) => observe(element, index));
    observeChildren();
    new MutationObserver(observeChildren).observe(container, { childList: true });
  });

  motion.addEventListener('change', event => {
    if (!event.matches) return;
    observer.disconnect();
    document.documentElement.classList.remove('motion-ready');
    document.querySelectorAll('.reveal-item').forEach(element => {
      element.classList.remove('reveal-item', 'reveal-visible');
      element.style.removeProperty('--reveal-delay');
    });
  });
})();
