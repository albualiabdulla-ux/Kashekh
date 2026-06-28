/* ============================================================
   KASHEKH — Gents Tailoring — JavaScript
   ============================================================ */

// ===== IndexedDB IMAGE STORE =====
// Replaces localStorage for images (localStorage limit ~5MB, IndexedDB = hundreds of MB)
const DB_NAME    = 'kashekhDB';
const DB_VERSION = 1;
const STORE_NAME = 'images';
let db = null;

function openDB() {
  return new Promise((resolve, reject) => {
    if (db) { resolve(db); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      e.target.result.createObjectStore(STORE_NAME);
    };
    req.onsuccess = e => { db = e.target.result; resolve(db); };
    req.onerror   = e => reject(e.target.error);
  });
}

function saveImage(key, dataUrl) {
  return openDB().then(database => {
    return new Promise((resolve, reject) => {
      const tx  = database.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(dataUrl, key);
      req.onsuccess = () => resolve();
      req.onerror   = e => reject(e.target.error);
    });
  });
}

function loadImage(key) {
  return openDB().then(database => {
    return new Promise((resolve, reject) => {
      const tx  = database.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = e => resolve(e.target.result || null);
      req.onerror   = e => reject(e.target.error);
    });
  });
}

// ===== LOGO SETUP =====
(function initLogo() {
  const setupEl   = document.getElementById('logoSetup');
  const fileInput = document.getElementById('logoFileInput');

  function applyLogo(dataUrl) {
    document.querySelectorAll('.logo-img, .footer-logo-img').forEach(img => {
      img.src = dataUrl;
      img.style.mixBlendMode = 'screen';
    });
    const heroBg = document.getElementById('heroLogoBg');
    if (heroBg) {
      heroBg.style.backgroundImage = `url('${dataUrl}')`;
      heroBg.classList.add('loaded');
    }
    if (setupEl) setupEl.classList.add('hidden');
  }

  loadImage('kashekh_logo').then(saved => {
    if (saved) applyLogo(saved);
  });

  if (fileInput) {
    fileInput.addEventListener('change', function () {
      const file = this.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (e) {
        const dataUrl = e.target.result;
        saveImage('kashekh_logo', dataUrl).then(() => applyLogo(dataUrl));
      };
      reader.readAsDataURL(file);
    });
  }

  document.addEventListener('paste', function (e) {
    const items = (e.clipboardData || e.originalEvent.clipboardData).items;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function (evt) {
          const dataUrl = evt.target.result;
          saveImage('kashekh_logo', dataUrl).then(() => applyLogo(dataUrl));
        };
        reader.readAsDataURL(item.getAsFile());
        break;
      }
    }
  });
})();

// ===== NAVBAR: sticky + active link =====
const header   = document.getElementById('header');
const navLinks = document.querySelectorAll('.nav__link');
const sections = document.querySelectorAll('section[id]');

function onScroll() {
  header.classList.toggle('scrolled', window.scrollY > 40);
  backToTop.classList.toggle('visible', window.scrollY > 400);

  let currentSection = '';
  sections.forEach(sec => {
    if (window.scrollY >= sec.offsetTop - 120) {
      currentSection = sec.getAttribute('id');
    }
  });
  navLinks.forEach(link => {
    link.classList.toggle(
      'active',
      link.getAttribute('href') === `#${currentSection}`
    );
  });

  revealElements.forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight - 80) {
      el.classList.add('visible');
    }
  });
}

window.addEventListener('scroll', onScroll, { passive: true });

// ===== MOBILE MENU =====
const navToggle = document.getElementById('navToggle');
const navMenu   = document.getElementById('navMenu');

navToggle.addEventListener('click', () => {
  navMenu.classList.toggle('open');
  const spans = navToggle.querySelectorAll('span');
  if (navMenu.classList.contains('open')) {
    spans[0].style.cssText = 'transform: rotate(45deg) translate(5px, 5px)';
    spans[1].style.opacity = '0';
    spans[2].style.cssText = 'transform: rotate(-45deg) translate(5px, -5px)';
  } else {
    spans.forEach(s => s.removeAttribute('style'));
  }
});

navLinks.forEach(link => {
  link.addEventListener('click', () => {
    navMenu.classList.remove('open');
    navToggle.querySelectorAll('span').forEach(s => s.removeAttribute('style'));
  });
});

// ===== BACK TO TOP =====
const backToTop = document.getElementById('backToTop');
backToTop.addEventListener('click', (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ===== SCROLL REVEAL =====
const revealElements = document.querySelectorAll('.service-card, .testimonial-card, .gallery__item, .process__step, .contact-item, .about__text, .about__image-wrap, .stat');
revealElements.forEach((el, i) => {
  el.classList.add('reveal');
  const siblings = el.parentElement.children;
  const idx = Array.from(siblings).indexOf(el);
  if (idx > 0 && idx < 6) {
    el.classList.add(`reveal-delay-${idx}`);
  }
});

// ===== CONTACT FORM — saves directly to management system =====
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const btn  = contactForm.querySelector('button[type="submit"]');
    const orig = btn.textContent;

    btn.textContent = 'جاري الإرسال...';
    btn.disabled    = true;

    // Build request object matching management system format
    const request = {
      id:          Date.now().toString(36) + Math.random().toString(36).substr(2,5),
      name:        document.getElementById('name').value.trim(),
      phone:       document.getElementById('phone').value.trim(),
      service:     document.getElementById('service').value,
      message:     document.getElementById('message').value.trim(),
      submittedAt: Date.now(),
      status:      'new'
    };

    // Save to shared localStorage (same origin as management system)
    try {
      const existing = JSON.parse(localStorage.getItem('kash_website_requests') || '[]');
      existing.unshift(request);
      localStorage.setItem('kash_website_requests', JSON.stringify(existing));
    } catch(err) { console.warn('Storage error', err); }

    setTimeout(() => {
      btn.textContent = '✅ تم الإرسال بنجاح';
      btn.style.background = 'linear-gradient(135deg, #2d7a4f, #3aaf70)';
      contactForm.reset();
      setTimeout(() => {
        btn.textContent    = orig;
        btn.style.background = '';
        btn.disabled       = false;
      }, 3000);
    }, 800);
  });
}

// ===== SMOOTH SCROLL =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const headerOffset = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 80;
      const top = target.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  });
});

// ===== ABOUT SLIDER — 3 uploadable images =====
(function initAboutSlider() {
  const sliderEl = document.getElementById('aboutSlider');
  const slides   = document.querySelectorAll('.about__slide');
  const dots     = document.querySelectorAll('.about__dot');
  let current    = 0;
  let timer;
  let paused     = false;

  function goTo(n) {
    slides[current].classList.remove('active');
    dots[current].classList.remove('active');
    current = (n + slides.length) % slides.length;
    slides[current].classList.add('active');
    dots[current].classList.add('active');
  }

  function startAuto() {
    clearInterval(timer);
    timer = setInterval(() => { if (!paused) goTo(current + 1); }, 4000);
  }

  if (sliderEl) {
    sliderEl.addEventListener('mouseenter', () => { paused = true; });
    sliderEl.addEventListener('mouseleave', () => { paused = false; });
    sliderEl.addEventListener('click', () => { paused = true; setTimeout(() => { paused = false; }, 8000); });
  }

  const prev = document.getElementById('sliderPrev');
  const next = document.getElementById('sliderNext');
  if (prev) prev.addEventListener('click', (e) => { e.stopPropagation(); goTo(current - 1); });
  if (next) next.addEventListener('click', (e) => { e.stopPropagation(); goTo(current + 1); });

  dots.forEach(dot => {
    dot.addEventListener('click', (e) => { e.stopPropagation(); goTo(+dot.dataset.slide); });
  });

  [0, 1, 2].forEach(i => {
    const img   = document.getElementById(`aimg${i}`);
    const input = document.getElementById(`ainput${i}`);
    const slide = document.getElementById(`aslide${i}`);

    const label = slide ? slide.querySelector('.about__upload-btn') : null;
    if (label) {
      label.addEventListener('click', (e) => {
        e.stopPropagation();
        goTo(i);
        paused = true;
      });
    }

    loadImage(`kashekh_aimg${i}`).then(saved => {
      if (saved && img && slide) {
        img.src = saved;
        img.classList.add('loaded');
        slide.classList.add('has-img');
      }
    });

    if (input) {
      input.addEventListener('change', function () {
        const file = this.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (e) {
          const url = e.target.result;
          saveImage(`kashekh_aimg${i}`, url).then(() => {
            img.src = url;
            img.classList.add('loaded');
            slide.classList.add('has-img');
            paused = false;
          });
        };
        reader.readAsDataURL(file);
      });
    }

    if (img) {
      img.addEventListener('click', () => { if (input) input.click(); });
      img.style.cursor = 'pointer';
      img.title = 'انقر لتغيير الصورة';
    }
  });

  startAuto();
})();

// ===== التطريز الملكي — 5-image slider with upload =====
(function initTatreed() {
  const slides = document.querySelectorAll('.tatreed__slide');
  const dots   = document.querySelectorAll('.tatreed__dot');
  let current  = 0;
  let timer;
  let paused   = false;

  function goTo(n) {
    slides[current].classList.remove('active');
    dots[current].classList.remove('active');
    current = (n + slides.length) % slides.length;
    slides[current].classList.add('active');
    dots[current].classList.add('active');
  }

  function startAuto() {
    clearInterval(timer);
    timer = setInterval(() => { if (!paused) goTo(current + 1); }, 3500);
  }

  const sliderEl = document.getElementById('tatreedSlider');
  if (sliderEl) {
    sliderEl.addEventListener('mouseenter', () => { paused = true; });
    sliderEl.addEventListener('mouseleave', () => { paused = false; });
  }

  const prev = document.getElementById('tPrev');
  const next = document.getElementById('tNext');
  if (prev) prev.addEventListener('click', (e) => { e.stopPropagation(); goTo(current - 1); });
  if (next) next.addEventListener('click', (e) => { e.stopPropagation(); goTo(current + 1); });

  dots.forEach(dot => {
    dot.addEventListener('click', (e) => { e.stopPropagation(); goTo(+dot.dataset.t); });
  });

  [0,1,2,3,4].forEach(i => {
    const img   = document.getElementById(`timg${i}`);
    const input = document.getElementById(`tinput${i}`);
    const slide = document.getElementById(`tslide${i}`);
    const btn   = document.querySelector(`.t-upload-btn[data-slot="${i}"]`);

    loadImage(`kashekh_timg${i}`).then(saved => {
      if (saved && img && slide) {
        img.src = saved;
        img.classList.add('loaded');
        slide.classList.add('has-img');
        if (btn) btn.classList.add('done');
      }
    });

    if (btn && input) {
      btn.addEventListener('click', () => {
        goTo(i);
        paused = true;
        input.click();
      });
    }

    if (input) {
      input.addEventListener('change', function () {
        const file = this.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (e) {
          const url = e.target.result;
          saveImage(`kashekh_timg${i}`, url).then(() => {
            img.src = url;
            img.classList.add('loaded');
            slide.classList.add('has-img');
            if (btn) btn.classList.add('done');
            paused = false;
          });
        };
        reader.readAsDataURL(file);
      });
    }

    if (img) {
      img.addEventListener('click', () => { paused = true; if (input) input.click(); });
      img.style.cursor = 'pointer';
    }
  });

  startAuto();
})();

// ===== FABRIC IMAGES — upload + persist =====
(function initFabrics() {
  [0, 1, 2, 3].forEach(i => {
    const key   = `fabric${i}`;
    const img   = document.getElementById(key);
    const input = document.getElementById(`fabricInput${i}`);
    const slot  = img ? img.closest('.fabric-slot') : null;

    loadImage(`kashekh_${key}`).then(saved => {
      if (saved && img && slot) {
        img.src = saved;
        img.classList.remove('hidden');
        slot.classList.add('has-image');
      }
    });

    if (input) {
      input.addEventListener('change', function () {
        const file = this.files[0];
        if (!file || !img || !slot) return;
        const reader = new FileReader();
        reader.onload = function (e) {
          const dataUrl = e.target.result;
          saveImage(`kashekh_${key}`, dataUrl).then(() => {
            img.src = dataUrl;
            img.classList.remove('hidden');
            slot.classList.add('has-image');
          });
        };
        reader.readAsDataURL(file);
      });
    }

    if (img) {
      img.addEventListener('click', function () {
        if (input) input.click();
      });
      img.style.cursor = 'pointer';
    }
  });
})();

// ===== الثوب العربي — single image upload =====
(function initThobe() {
  const img         = document.getElementById('thobeImg');
  const input       = document.getElementById('thobeInput');
  const placeholder = document.getElementById('thobePlaceholder');
  if (!img || !input) return;

  loadImage('kashekh_thobe').then(saved => {
    if (saved) {
      img.src = saved;
      img.style.display = 'block';
      if (placeholder) placeholder.style.display = 'none';
    }
  });

  input.addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      const url = e.target.result;
      saveImage('kashekh_thobe', url).then(() => {
        img.src = url;
        img.style.display = 'block';
        if (placeholder) placeholder.style.display = 'none';
      });
    };
    reader.readAsDataURL(file);
  });
})();

// ===== البدلة الرسمية — single image upload =====
(function initBadla() {
  const img         = document.getElementById('badlaImg');
  const input       = document.getElementById('badlaInput');
  const placeholder = document.getElementById('badlaPlaceholder');
  if (!img || !input) return;

  loadImage('kashekh_badla').then(saved => {
    if (saved) {
      img.src = saved;
      img.style.display = 'block';
      if (placeholder) placeholder.style.display = 'none';
    }
  });

  input.addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      const url = e.target.result;
      saveImage('kashekh_badla', url).then(() => {
        img.src = url;
        img.style.display = 'block';
        if (placeholder) placeholder.style.display = 'none';
      });
    };
    reader.readAsDataURL(file);
  });
})();

// ===== GALLERY ITEMS: simple hover lift =====
document.querySelectorAll('.gallery__item').forEach(item => {
  item.addEventListener('mouseenter', () => {
    item.style.transform = 'scale(1.02)';
    item.style.transition = 'transform 0.3s ease';
    item.style.zIndex = '2';
  });
  item.addEventListener('mouseleave', () => {
    item.style.transform = '';
    item.style.zIndex = '';
  });
});

// ===== INITIAL CALL =====
onScroll();
