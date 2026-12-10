(() => {
  const page = document.documentElement;
  const themeKey = 'tk_theme';

  try {
    page.dataset.theme = localStorage.getItem(themeKey) === 'light' ? 'light' : 'dark';
  } catch {
    page.dataset.theme = 'dark';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme-toggle');
    if (!button) return;
    button.setAttribute('aria-pressed', String(page.dataset.theme === 'light'));
    button.hidden = false;
    button.addEventListener('click', () => {
      const theme = page.dataset.theme === 'light' ? 'dark' : 'light';
      page.dataset.theme = theme;
      button.setAttribute('aria-pressed', String(theme === 'light'));

      try {
        localStorage.setItem(themeKey, theme);
      } catch {
        // The current page still uses the selected theme.
      }
    });
  });
})();
