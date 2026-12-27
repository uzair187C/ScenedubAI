// Runs before the page is drawn: the visitor's saved choice, or their system's theme.
{
  const root = document.documentElement, dark = matchMedia('(prefers-color-scheme: dark)');
  let saved; try { saved = localStorage.getItem('scenedub-theme'); } catch {}
  const system = () => { if (!saved) root.dataset.theme = dark.matches ? 'dark' : 'light'; };
  if (saved) root.dataset.theme = saved; else system();
  dark.addEventListener('change', system);
  window.setTheme = t => { saved = t; root.dataset.theme = t; try { localStorage.setItem('scenedub-theme', t); } catch {} };
}
