/* ============================================================
   main.js — Fabricio Ribeiro Portfolio
   Efeitos visuais, navegação, formulário
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 1. PRELOADER ─────────────────────────────────────── */
  const preloader = document.getElementById('preloader');
  const preBarFill = document.getElementById('pre-bar-fill');

  if (preBarFill) {
    preBarFill.style.transition = 'width 1s ease-out';
    requestAnimationFrame(() => { preBarFill.style.width = '100%'; });
  }

  function hidePreloader() {
    if (!preloader || preloader.dataset.done) return;
    preloader.dataset.done = '1';
    preloader.style.transition = 'opacity 0.5s ease';
    preloader.style.opacity = '0';
    setTimeout(() => { preloader.style.display = 'none'; }, 500);
  }

  if (document.readyState === 'complete') hidePreloader();
  else window.addEventListener('load', hidePreloader);
  // segurança: se algum recurso externo travar, não prende o visitante no preloader
  setTimeout(hidePreloader, 4000);

  /* ── 2. CUSTOM CURSOR ─────────────────────────────────── */
  const dot = document.getElementById('dot');
  const ring = document.getElementById('ring');
  const isHoverDevice = window.matchMedia('(hover: hover)').matches;

  if (isHoverDevice && dot && ring) {
    let mx = 0, my = 0, rx = 0, ry = 0;

    document.addEventListener('mousemove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px)`;
    });

    (function ringLoop() {
      rx += (mx - rx) * 0.15;
      ry += (my - ry) * 0.15;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(ringLoop);
    })();

    const hoverSelectors = 'a, button, .btn, .pillar, .exp-item, .edu-item, .clink, .stack-item, .cert-card, .theme-toggle, .csv-zone, .pg-select, .pg-range, .term-input';

    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverSelectors)) {
        dot.classList.add('on');
        ring.classList.add('on');
      }
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverSelectors)) {
        dot.classList.remove('on');
        ring.classList.remove('on');
      }
    });
  }

  /* ── 3. CANVAS PARTICLES ──────────────────────────────── */
  const cv = document.getElementById('cv');
  if (cv && !reduceMotion) {
    const ctx = cv.getContext('2d');
    let W, H;
    const particles = [];
    let mouseX = -9999, mouseY = -9999;
    const PARTICLE_COUNT = window.innerWidth < 768 ? 40 : 90;
    const CONNECT_DIST = 120;
    const REPEL_DIST = 100;

    function resizeCanvas() {
      W = cv.width = window.innerWidth;
      H = cv.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    function Particle() {
      this.x = Math.random() * W;
      this.y = Math.random() * H;
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
      this.r = Math.random() * 1.5 + 0.5;
    }

    for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Particle());

    function drawParticles() {
      const pc = document.documentElement.getAttribute('data-theme') === 'light' ? '20,20,20' : '255,255,255';
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // repele do mouse
        const dx = p.x - mouseX;
        const dy = p.y - mouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < REPEL_DIST && dist > 0) {
          const force = (REPEL_DIST - dist) / REPEL_DIST;
          p.vx += (dx / dist) * force * 0.8;
          p.vy += (dy / dist) * force * 0.8;
        }

        p.vx *= 0.98;
        p.vy *= 0.98;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${pc},0.5)`;
        ctx.fill();

        // conexões (compara o quadrado da distância antes de calcular a raiz)
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const ddx = p.x - q.x;
          const ddy = p.y - q.y;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < CONNECT_DIST * CONNECT_DIST) {
            const d = Math.sqrt(d2);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(${pc},${0.15 * (1 - d / CONNECT_DIST)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(drawParticles);
    }
    drawParticles();
  }

  /* ── 3b. TEMA CLARO/ESCURO ────────────────────────────── */
  const themeToggle = document.getElementById('theme-toggle');
  const root = document.documentElement;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  function applyTheme(t) {
    root.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
    if (metaTheme) metaTheme.setAttribute('content', t === 'light' ? '#f7f5f0' : '#0a0a0a');
    if (themeToggle) themeToggle.setAttribute('aria-pressed', String(t === 'light'));
  }
  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
    });
  }

  /* ── 3c. DEPOIMENTOS: "ler mais" ───────────────────────── */
  document.querySelectorAll('.rep-card').forEach((card) => {
    const quote = card.querySelector('.rep-quote');
    if (!quote) return;
    quote.classList.add('is-clamped');
    if (quote.scrollHeight <= quote.clientHeight + 2) { quote.classList.remove('is-clamped'); return; }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rep-more';
    btn.textContent = 'Ler mais';
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => {
      const open = quote.classList.toggle('is-clamped') === false;
      btn.textContent = open ? 'Ler menos' : 'Ler mais';
      btn.setAttribute('aria-expanded', String(open));
    });
    card.appendChild(btn);
  });

  /* ── 4. NAV: scroll, progresso, menu mobile, seção ativa ─ */
  const nav = document.getElementById('nav');
  const scrollProgress = document.getElementById('scroll-progress');

  function onScroll() {
    const scrollY = window.scrollY;
    if (nav) nav.classList.toggle('scrolled', scrollY > 60);
    if (scrollProgress) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgress.style.width = (docHeight > 0 ? (scrollY / docHeight) * 100 : 0) + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navToggle = document.getElementById('nav-toggle');
  function setMenu(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle('menu-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }
  if (navToggle && nav) {
    navToggle.addEventListener('click', () => setMenu(!nav.classList.contains('menu-open')));
    nav.querySelectorAll('.nav-links a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 768) setMenu(false); });
  }

  // destaca o link da seção visível
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  if (navLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map();
    navLinks.forEach((a) => {
      const sec = document.querySelector(a.getAttribute('href'));
      if (sec) byId.set(sec, a);
    });
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => { a.classList.remove('active'); a.removeAttribute('aria-current'); });
        const link = byId.get(entry.target);
        if (link) { link.classList.add('active'); link.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    byId.forEach((_, sec) => spy.observe(sec));
  }

  /* ── 5. INTERSECTION OBSERVER — reveal ────────────────── */
  const revealTargets = document.querySelectorAll('.exp-item, .skill-col, .edu-item, .rep-card');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const delay = reduceMotion ? 0 : Number(el.dataset.d || 0);
      setTimeout(() => {
        el.classList.add('visible');
        el.querySelectorAll('.bar-fill').forEach((bar) => {
          bar.style.width = (bar.dataset.w || 0) + '%';
        });
      }, delay);
      revealObserver.unobserve(el);
    });
  }, { threshold: 0.15 });

  revealTargets.forEach((el, i) => {
    if (!el.dataset.d) el.dataset.d = Math.min(i, 6) * 80;
    revealObserver.observe(el);
  });

  /* ── 6. COUNT-UP ──────────────────────────────────────── */
  const heroSection = document.getElementById('hero');
  const countEls = document.querySelectorAll('.hbi-num[data-count]');
  let countDone = false;

  if (heroSection && countEls.length) {
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || countDone) return;
        countDone = true;
        countEls.forEach((el) => {
          const target = parseInt(el.dataset.count, 10);
          const suffix = el.dataset.suffix || '';
          const em = el.querySelector('em');
          if (!em) return;
          if (reduceMotion) { em.textContent = target + suffix; return; }
          const duration = 1500;
          const start = performance.now();
          (function step(now) {
            const t = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            em.textContent = Math.round(eased * target) + suffix;
            if (t < 1) requestAnimationFrame(step);
          })(start);
        });
        countObserver.unobserve(heroSection);
      });
    }, { threshold: 0.3 });
    countObserver.observe(heroSection);
  }

  /* ── 7. BOTÕES MAGNÉTICOS / GLOW / TILT / SPOTLIGHT ───── */
  if (!reduceMotion) {
    const heroSpotlight = document.getElementById('hero-spotlight');
    if (heroSection && heroSpotlight) {
      heroSection.addEventListener('mousemove', (e) => {
        const rect = heroSection.getBoundingClientRect();
        heroSpotlight.style.background =
          `radial-gradient(600px circle at ${e.clientX - rect.left}px ${e.clientY - rect.top}px, rgba(255,255,255,0.03), transparent 60%)`;
      });
    }
  }

  document.querySelectorAll('.glow-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--gx', (e.clientX - rect.left) + 'px');
      card.style.setProperty('--gy', (e.clientY - rect.top) + 'px');
    });
    card.addEventListener('mouseleave', () => {
      card.style.removeProperty('--gx');
      card.style.removeProperty('--gy');
    });
  });

  /* ── 8. MASK REVEAL ───────────────────────────────────── */
  const maskEls = document.querySelectorAll('.mask-reveal');
  if (maskEls.length) {
    const maskObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          maskObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    maskEls.forEach((el) => maskObserver.observe(el));
  }

  /* ── 9. SMOOTH SCROLL ─────────────────────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        history.replaceState(null, '', href);
      }
    });
  });

  /* ── 10. FORMULÁRIO (Formspree via AJAX) ──────────────── */
  const contactForm = document.querySelector('.contact-form');
  const formMsg = document.getElementById('form-msg');

  function showFormMsg(text, type) {
    if (!formMsg) return;
    formMsg.textContent = text;
    formMsg.className = 'form-msg ' + type;
  }

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('button[type="submit"]');
      const originalText = btn.textContent;
      btn.textContent = 'Enviando...';
      btn.disabled = true;
      showFormMsg('', '');

      const done = () => { btn.textContent = originalText; btn.disabled = false; };

      fetch(contactForm.action, {
        method: 'POST',
        body: new FormData(contactForm),
        headers: { 'Accept': 'application/json' }
      }).then((response) => {
        done();
        if (response.ok) {
          contactForm.reset();
          showFormMsg('Mensagem enviada! Logo logo entro em contato.', 'is-ok');
          setTimeout(() => showFormMsg('', ''), 8000);
        } else {
          showFormMsg('Não foi possível enviar agora. Tente novamente ou escreva direto para o meu e-mail.', 'is-error');
        }
      }).catch(() => {
        done();
        showFormMsg('Erro de conexão. Verifique sua internet e tente novamente.', 'is-error');
      });
    });
  }
});
