document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile navigation drawer
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const isHidden = mobileNav.hasAttribute('hidden');
      if (isHidden) {
        mobileNav.removeAttribute('hidden');
        menuToggle.setAttribute('aria-expanded', 'true');
      } else {
        mobileNav.setAttribute('hidden', '');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileNav.setAttribute('hidden', '');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 2. Hero interactive multilingual preview samples
  const samples = {
    bengali: {
      provider: 'GEMINI 2.5 FLASH',
      text: 'এই build টা test করে GitHub Release এ upload করো, তারপর README update করে দাও।',
    },
    hindi: {
      provider: 'SARVAM SAARAS V3',
      text: 'भाई, code push करने से पहले .env और API keys check कर लेना।',
    },
    lists: {
      provider: 'GROQ WHISPER TURBO',
      text: '- Fix WebSocket reconnect backoff\n- Add TypeScript CI check\n- Publish v1.0.0 Windows installer',
    },
  };

  const langButtons = document.querySelectorAll('.lang-btn');
  const sampleProvider = document.getElementById('sampleProvider');
  const sampleText = document.getElementById('sampleText');

  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-sample');
      const item = samples[key];
      if (!item || !sampleProvider || !sampleText) return;

      langButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      sampleProvider.textContent = item.provider;
      sampleText.textContent = item.text;
    });
  });

  // 3. Screenshot switcher
  const shots = {
    dictations: {
      src: 'assets/screenshots/dashboard-dictations.png',
      alt: 'OpenScribe Dictation Studio displaying Bengali, Hindi, and English voice transcriptions',
    },
    notetaker: {
      src: 'assets/screenshots/meeting-notetaker.png',
      alt: 'OpenScribe AI Meeting Notetaker displaying structured summary points and key decisions',
    },
    style: {
      src: 'assets/screenshots/style-studio.png',
      alt: 'OpenScribe Style Studio displaying Formal, Casual, and very casual messenger presets',
    },
    providers: {
      src: 'assets/screenshots/providers-byok.png',
      alt: 'OpenScribe AI Providers configuration showing Google Gemini, Sarvam AI, Groq, and OpenAI',
    },
  };

  const shotTabs = document.querySelectorAll('.shot-tab');
  const activeShotImg = document.getElementById('activeShotImg');

  shotTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.getAttribute('data-shot');
      const shot = shots[key];
      if (!shot || !activeShotImg) return;

      shotTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeShotImg.src = shot.src;
      activeShotImg.alt = shot.alt;
    });
  });

  // 4. Intersection Observer for scroll reveals
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('revealed'));
  }
});
