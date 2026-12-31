import '@fontsource-variable/space-grotesk/index.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import '@fontsource-variable/inter-tight/index.css';
import './style.css';

/* Case-study pages are deliberately light: no 3D, no scroll libraries. */
const html = document.documentElement;
html.classList.add('ready', 'js');

/* sections fade up as they scroll into view */
const items = document.querySelectorAll('[data-rv]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach((el) => io.observe(el));
} else items.forEach((el) => el.classList.add('is-in'));
