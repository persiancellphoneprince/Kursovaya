document.addEventListener('DOMContentLoaded', () => {
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.querySelectorAll('.nav-links a, .footer-links a, .logo').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  const sections = document.querySelectorAll('section[id]');
  const navItems = document.querySelectorAll('.nav-links a');
  const currentPage = location.pathname.split('/').pop() || 'index.html';
  navItems.forEach(item => {
    const href = item.getAttribute('href');
    const hrefPage = href ? href.split('#')[0] : '';
    if (hrefPage && hrefPage === currentPage && !href.includes('#')) {
      item.classList.add('active');
    }
  });

  if (sections.length && navItems.length) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          navItems.forEach(item => {
            const href = item.getAttribute('href') || '';
            if (href.startsWith('#') || href.startsWith('index.html#')) {
              item.classList.toggle('active', href.endsWith(`#${entry.target.id}`));
            }
          });
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
    sections.forEach(section => observer.observe(section));
  }

  document.querySelectorAll('.tab-button').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.tab-button').forEach(item => {
        item.classList.remove('active');
        item.setAttribute('aria-selected', 'false');
      });
      document.querySelectorAll('.code-panel').forEach(panel => panel.classList.remove('active'));
      button.classList.add('active');
      button.setAttribute('aria-selected', 'true');
      const panel = document.getElementById(`tab-${button.dataset.tab}`);
      if (panel) panel.classList.add('active');
    });
  });

  if (window.hljs) {
    hljs.highlightAll();
  }

  const revealItems = document.querySelectorAll(
    '.section-head, .card, .diagram-wrap, .demo-panel, .code-shell, .examples-grid, .resource-grid, .compare-grid, .overview-orbit, .history-line, .pros-cons-grid'
  );
  if (revealItems.length) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    revealItems.forEach((item, index) => {
      item.classList.add('reveal');
      item.style.transitionDelay = `${Math.min(index % 6, 5) * 55}ms`;
      revealObserver.observe(item);
    });
  }

  const heroPanel = document.querySelector('.hero-panel');
  const mediatorVisual = document.querySelector('.mediator-visual');
  if (heroPanel && mediatorVisual) {
    let visualIsVisible = false;

    const setTilt = (rotateX = 8, rotateY = -8) => {
      mediatorVisual.style.setProperty('--visual-rotate-x', `${rotateX.toFixed(2)}deg`);
      mediatorVisual.style.setProperty('--visual-rotate-y', `${rotateY.toFixed(2)}deg`);
    };

    const visualObserver = new IntersectionObserver(entries => {
      const [entry] = entries;
      visualIsVisible = entry.isIntersecting;
      if (!visualIsVisible) setTilt();
    }, { threshold: 0.15 });

    visualObserver.observe(heroPanel);

    window.addEventListener('pointermove', event => {
      if (!visualIsVisible) return;
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      setTilt(8 - y * 18, -8 + x * 22);
    });

    setTilt();
  }

  // --- Orbit parallax ---
  const overviewOrbit = document.querySelector('.overview-orbit');
  if (overviewOrbit) {
    let orbitVisible = false;

    const setOrbitTilt = (rotateX = 8, rotateY = -10) => {
      overviewOrbit.style.transform =
        `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    };

    const orbitObserver = new IntersectionObserver(entries => {
      orbitVisible = entries[0].isIntersecting;
      if (!orbitVisible) setOrbitTilt();
    }, { threshold: 0.15 });

    orbitObserver.observe(overviewOrbit);

    window.addEventListener('pointermove', event => {
      if (!orbitVisible) return;
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      overviewOrbit.style.transform =
        `perspective(900px) rotateX(${(8 - y * 24).toFixed(2)}deg) rotateY(${(-10 + x * 30).toFixed(2)}deg)`;
    });

    setOrbitTilt();
  }
});