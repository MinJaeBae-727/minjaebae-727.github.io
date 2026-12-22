const navBtns = document.querySelectorAll('.nav-btn');
const pages = document.querySelectorAll('.page');
const homeTitle = document.title;
const sectionNames = { journey: 'Journey', research: 'Research', skills: 'Skills', publications: 'Publications', software: 'Software', contact: 'Contact' };
let lastSection = null;

// Each section has its own address (#publications etc.), so it can be linked and the back button works
function showPage() {
  const id = location.hash.slice(1);
  const target = [...pages].some(p => p.id === id) ? id : 'home';
  pages.forEach(p => p.classList.toggle('active', p.id === target));
  navBtns.forEach(b => {
    const on = b.getAttribute('href') === '#' + target;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (target !== lastSection) {
    lastSection = target;
    document.title = target === 'home' ? homeTitle : sectionNames[target] + ' \u2014 Min Jae Bae';
    track('view_' + target);
  }
}
// Visit statistics (Google Analytics): one named event for each section opened and each link followed
function track(name, params) {
  if (window.gtag) gtag('event', name, params || {});
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href');
  if (href.endsWith('cv.pdf')) track('open_cv');
  else if (href.includes('doi.org/')) track('click_paper', { paper: href.split('doi.org/')[1] });
  else if (href.includes('github.com/')) track('click_github', { repo: href.split('github.com/')[1] });
  else if (/scholar\.google|orcid\.org|linkedin\.com|researchgate\.net/.test(href)) track('click_profile_link', { site: new URL(href).hostname });
  else if (href.startsWith('mailto:')) track('click_email');
});
window.addEventListener('hashchange', () => {
  showPage();
  window.scrollTo({top: 0, behavior: 'smooth'});
});
showPage();

// Theme choice is remembered across visits
const themeToggle = document.getElementById('themeToggle');
function setTheme(light) {
  document.documentElement.classList.toggle('light', light);
  themeToggle.innerHTML = light ? '&#9790;' : '&#9728;';
  themeToggle.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
}
setTheme(document.documentElement.classList.contains('light'));
themeToggle.addEventListener('click', () => {
  const light = !document.documentElement.classList.contains('light');
  setTheme(light);
  try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
});

// Screenshot gallery: arrow buttons scroll one image at a time
const gallery = document.getElementById('gallery');
document.querySelectorAll('.gallery-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const step = gallery.querySelector('figure').offsetWidth + 16;
    gallery.scrollBy({left: step * Number(btn.dataset.dir), behavior: 'smooth'});
  });
});

// Contact form: sent through FormSubmit without leaving the page
const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');
const subjectField = contactForm.querySelector('input[name="_subject"]');
const requestField = contactForm.querySelector('input[name="request"]');
const defaultSubject = subjectField.value;

// "Request the installer" opens the contact form already set up as an installer request
document.querySelectorAll('[data-request="installer"]').forEach(btn => {
  btn.addEventListener('click', () => {
    subjectField.value = 'Installer request: PhytoOmics Studio';
    requestField.value = 'installer';
    const msg = contactForm.querySelector('textarea[name="message"]');
    if (!msg.value.trim()) msg.value = 'I would like to try PhytoOmics Studio (Windows installer).\n\nWhat I would like to use it for: ';
    if (window.gtag) gtag('event', 'installer_request_click');
    setTimeout(() => contactForm.querySelector('input[name="name"]').focus({ preventScroll: true }), 400);
  });
});

contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const sendBtn = contactForm.querySelector('.send-btn');
  sendBtn.disabled = true;
  formStatus.className = 'form-status';
  formStatus.textContent = 'Sending...';
  try {
    const res = await fetch(contactForm.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: new FormData(contactForm)
    });
    const data = await res.json();
    if (res.ok && String(data.success) === 'true') {
      const wasInstaller = requestField.value === 'installer';
      formStatus.classList.add('ok');
      formStatus.textContent = wasInstaller ? 'Thank you! I will email you a download link.' : 'Thank you! Your message has been sent.';
      if (wasInstaller && window.gtag) gtag('event', 'installer_request_sent');
      contactForm.reset();
      // Hidden inputs keep script-set values through reset(), so put them back by hand
      subjectField.value = defaultSubject;
      requestField.value = '';
    } else {
      throw new Error(data.message || 'Send failed');
    }
  } catch (err) {
    formStatus.classList.add('err');
    formStatus.innerHTML = 'Sorry, the message could not be sent. Please email me at <a href="mailto:bmj727@gmail.com">bmj727@gmail.com</a>.';
    console.error(err);
  } finally {
    sendBtn.disabled = false;
  }
});
