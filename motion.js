(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  document.documentElement.classList.add('motion-ready');
  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      observer.unobserve(element);
      element.classList.add('is-revealing');
      element.addEventListener('animationend', () => {
        element.classList.remove('reveal-pending', 'is-revealing');
        element.style.removeProperty('--reveal-delay');
      }, { once: true });
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });

  const observe = (element, index = 0) => {
    if (!(element instanceof HTMLElement) || element.dataset.revealObserved) return;
    element.dataset.revealObserved = 'true';
    const bounds = element.getBoundingClientRect();
    // Content already in view or above it remains visible immediately.
    if (bounds.top < window.innerHeight && bounds.bottom > 0 || bounds.bottom <= 0) return;
    element.style.setProperty('--reveal-delay', `${Math.min(index % 3, 2) * 70}ms`);
    element.classList.add('reveal-pending');
    observer.observe(element);
  };

  const elements = document.querySelectorAll('.content-section .section-heading, .category-grid > a, .featured-heading, .split-panel, .start-grid > *, .start-docs, .why-grid > *, .faq > h2, .faq-list, .footer-inner > *, .footer-base');
  elements.forEach((element, index) => observe(element, index));

  // Model and article cards arrive asynchronously after the initial page render.
  document.querySelectorAll('#featured-models, #article-grid').forEach(container => {
    const observeChildren = () => [...container.children].forEach((element, index) => observe(element, index));
    observeChildren();
    new MutationObserver(observeChildren).observe(container, { childList: true });
  });

  motion.addEventListener('change', event => {
    if (!event.matches) return;
    observer.disconnect();
    document.documentElement.classList.remove('motion-ready');
    document.querySelectorAll('.reveal-pending').forEach(element => {
      element.classList.remove('reveal-pending', 'is-revealing');
      element.style.removeProperty('--reveal-delay');
    });
  });
})();
