/* Display a fixed URL only. No device identification, automatic copying or tracking. */
(() => {
  'use strict';
  const german = document.documentElement.lang === 'de';
  for (const section of document.querySelectorAll('.handoff[data-link]')) {
    const button = section.querySelector('button');
    const status = section.querySelector('[role=status]');
    const input = section.querySelector('input');
    const link = section.dataset.link;
    if (!button || !status || !input || !link || input.value !== link) continue;
    section.hidden = false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(link);
        input.hidden = true;
        status.textContent = german ? 'Link kopiert. Öffne ihn auf deinem Mac.' : 'Link copied. Open it on your Mac.';
      } catch {
        input.hidden = false;
        input.focus();
        input.select();
        status.textContent = german ? 'Kopiere den markierten Link.' : 'Copy the selected link.';
      }
    });
  }
})();
