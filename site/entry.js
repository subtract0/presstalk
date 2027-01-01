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

/* The same public eligibility rules power the visible guide and optional WebMCP tool.
   Inputs are supplied explicitly. Do not query device identifiers or change the page from an agent. */
(() => {
  'use strict';
  const german = document.documentElement.lang === 'de';
  const home = 'https://presstalk.app/' + (german ? 'de/' : '');
  const chipNames = ['apple_silicon', 'intel', 'unknown'];
  const versionNames = ['14_or_later', 'earlier', 'unknown'];
  function check(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input) ||
        Object.keys(input).some(k => k !== 'chip' && k !== 'macos') ||
        !chipNames.includes(input.chip) || !versionNames.includes(input.macos))
      return {error: 'Select a chip and a macOS version from the listed options.'};
    const no = input.chip === 'intel' || input.macos === 'earlier';
    const yes = input.chip === 'apple_silicon' && input.macos === '14_or_later';
    const state = no ? 'unsupported' : yes ? 'meets_requirements' : 'check_about_this_mac';
    const answer = german ? {
      unsupported: 'PressTalk benötigt einen Apple-Chip ab M1 und macOS 14 oder neuer. Probiere die eingebaute Diktierfunktion aus.',
      meets_requirements: 'Deine Angaben erfüllen die Mindestanforderungen. Parakeet Ultra ist in der App enthalten. Unter macOS 27 ist das Einfügen noch nicht vollständig geprüft. Teste es vor dem Kauf in deiner App.',
      check_about_this_mac: 'Öffne im Apple-Menü „Über diesen Mac“. Dort stehen der Chip und die macOS-Version.'
    } : {
      unsupported: 'PressTalk requires an Apple chip (M1 or later) and macOS 14 or later. Try the built-in Dictation feature.',
      meets_requirements: 'Your selection meets the minimum requirements. The app includes Parakeet Ultra. Insertion on macOS 27 is not fully verified. Try it in your app before buying.',
      check_about_this_mac: 'Choose About This Mac in the Apple menu to see the chip and macOS version.'
    };
    const guide = home + (german ? 'diktieren-am-mac/' : 'mac-dictation/');
    return {
      status: state, explanation: answer[state],
      requirements: ['Apple Silicon M1 or later', 'macOS 14 or later'],
      guide, next: yes ? home + 'download.html' : guide + (no ? '#apple' : '#compatibility'),
      ...(yes ? {trialDays: 3, cardRequired: false, offlineDictationAfterSetup: true} : {})
    };
  }
  const panel = document.getElementById('compatibility');
  if (panel) {
    const chip = panel.querySelector('#chip');
    const system = panel.querySelector('#system');
    const result = panel.querySelector('[role=status]');
    const link = panel.querySelector('[data-next]');
    const update = () => {
      const r = check({chip: chip.value, macos: system.value});
      result.textContent = r.explanation;
      link.hidden = r.status === 'check_about_this_mac';
      const apple = r.status === 'unsupported';
      link.href = apple ? '#apple' : (german ? '/de/download.html' : '/download.html');
      link.textContent = apple ? (german ? 'Apple-Diktat einrichten' : 'Set up Apple Dictation') :
        (german ? 'PressTalk 3 Tage gratis testen' : 'Try PressTalk free for 3 days');
    };
    chip.addEventListener('change', update);
    system.addEventListener('change', update);
    update();
    panel.removeAttribute('inert');
    panel.hidden = false;
  }
  try {
    const context = document.modelContext || navigator.modelContext;
    if (typeof context?.registerTool !== 'function') return;
    const tool = {
      name: 'presstalk_mac_compatibility',
      description: 'Check the stated Mac requirements for PressTalk offline dictation. Use only a chip and macOS range the user supplied. Use unknown if unsure. Returns guidance and a public link. Does not inspect the device, download software or buy a licence.',
      inputSchema: {
        type: 'object', additionalProperties: false, required: ['chip', 'macos'],
        properties: {
          chip: {type: 'string', enum: chipNames, description: 'Apple Silicon means an Apple M-series chip, starting at M1.'},
          macos: {type: 'string', enum: versionNames, description: 'The installed macOS version, relative to macOS 14 Sonoma.'}
        }
      },
      annotations: {readOnlyHint: true, consequentialHint: false},
      async execute(input) { return check(input); }
    };
    Promise.resolve(context.registerTool(tool)).catch(() => {});
  } catch { /* Optional browser capability. The visible checker remains usable. */ }
})();
