(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Set();
  let observer;

  function reveal(element, delay = 0) {
    const animation = element.animate(
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 280, delay, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
    );
    animations.add(animation);
    animation.addEventListener('finish', () => animations.delete(animation));
    animation.addEventListener('cancel', () => animations.delete(animation));
  }

  // Native navigation owns the URL, history, and scrolling; focus follows it.
  document.getElementById('down')?.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    document.getElementById('about').focus({ preventScroll: true });
  });

  if (reducedMotion.matches || !Element.prototype.animate) return;

  if (!window.location.hash) {
    document.querySelectorAll('.big_logo, header h4, #down').forEach((element, index) => {
      reveal(element, index * 50);
    });
  }

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        reveal(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });

    // Leave visible content alone, including direct links and restored scroll positions.
    document.querySelectorAll('#about h2, #endorsements h3, .endorsed').forEach((element) => {
      if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element);
    });
  }

  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    observer?.disconnect();
    animations.forEach((animation) => animation.cancel());
  });
})();
