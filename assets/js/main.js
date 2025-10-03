// Simple site interactions and resume upload validation
(function () {
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // Mobile nav toggle
  const navToggle = $('.nav-toggle');
  const navList = $('#nav-list');
  if (navToggle && navList) {
    navToggle.addEventListener('click', () => {
      const isOpen = navList.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });
    // Close on link click (small screens)
    $$('#nav-list a').forEach((a) => a.addEventListener('click', () => {
      navList.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    }));
  }

  // Smooth-ish scroll for same-page anchors
  $$('#nav-list a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      const el = document.getElementById(id);
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Footer year
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Header scrolled shadow + scroll progress bar
  const header = document.querySelector('.site-header');
  const progress = document.querySelector('.scroll-progress span');
  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 4);
    if (progress) {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const ratio = max > 0 ? (h.scrollTop || window.scrollY) / max : 0;
      progress.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Nav active link (scrollspy)
  const navLinks = $$('#nav-list a[href^="#"]');
  const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  function updateActive() {
    const fromTop = window.scrollY + (header ? header.offsetHeight + 12 : 72);
    let currentId = sections[0] ? sections[0].id : null;
    for (const sec of sections) {
      if (sec.offsetTop <= fromTop) currentId = sec.id;
    }
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${currentId}`));
  }
  window.addEventListener('scroll', updateActive, { passive: true });
  window.addEventListener('resize', updateActive);
  updateActive();

  // Theme toggle
  const themeBtn = $('.theme-toggle');
  const root = document.documentElement;
  const prefersDark = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    if (themeBtn) themeBtn.textContent = t === 'dark' ? '☀️' : '🌙';
    if (themeBtn) themeBtn.setAttribute('aria-label', `Switch to ${t === 'dark' ? 'light' : 'dark'} theme`);
  }
  const savedTheme = localStorage.getItem('theme');
  applyTheme(savedTheme || (prefersDark() ? 'dark' : 'light'));
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem('theme', next);
      applyTheme(next);
    });
  }

  // Resume upload validation
  const form = $('#resumeUploadForm');
  const fileInput = $('#resumeFile');
  const statusEl = $('#resumeStatus');
  const fileMetaEl = $('#fileMeta');
  const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

  function setStatus(msg, type = 'info') {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.classList.remove('error', 'success');
    if (type === 'error') statusEl.classList.add('error');
    if (type === 'success') statusEl.classList.add('success');
  }

  function validateFile(file) {
    if (!file) {
      setStatus('Please choose a PDF file.', 'error');
      return false;
    }
    // Some browsers may provide a generic type; still enforce extension pattern as fallback
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      setStatus('Only PDF files are accepted.', 'error');
      return false;
    }
    if (file.size > MAX_SIZE) {
      setStatus('File too large. Max 10 MB allowed.', 'error');
      return false;
    }
    setStatus('File looks good. Ready to submit.', 'success');
    return true;
  }

  if (fileInput && fileMetaEl) {
    fileInput.addEventListener('change', () => {
      const f = fileInput.files && fileInput.files[0];
      if (f) {
        const sizeMB = (f.size / (1024 * 1024)).toFixed(2);
        fileMetaEl.textContent = `${f.name} — ${sizeMB} MB`;
      } else {
        fileMetaEl.textContent = '';
      }
      validateFile(f);
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = fileInput && fileInput.files ? fileInput.files[0] : null;
      if (!validateFile(f)) return;

      const endpoint = (window.SITE_CONFIG && window.SITE_CONFIG.uploadEndpoint) || null;
      if (!endpoint) {
        setStatus('Client-side check complete. Configure uploadEndpoint to receive files.', 'success');
        return;
      }

      try {
        const formData = new FormData();
        formData.append('resume', f, f.name);

        const res = await fetch(endpoint, { method: 'POST', body: formData });
        if (!res.ok) throw new Error('Upload failed');
        setStatus('Upload successful. Thank you!', 'success');
        form.reset();
        if (fileMetaEl) fileMetaEl.textContent = '';
      } catch (err) {
        setStatus('Upload failed. Please try again later.', 'error');
      }
    });
  }

  // Section reveal on scroll
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.15 });
  $$('.reveal').forEach((el) => observer.observe(el));
})();
