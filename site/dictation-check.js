/* A short local text comparison. The website never activates a microphone. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const panel = byId('dictation-check');
  if (!panel) return;
  const de = document.documentElement.lang === 'de';
  const local = (german, english) => de ? german : english;
  const mode = byId('check-example');
  const prompt = byId('check-prompt');
  const written = byId('check-original');
  const heard = byId('check-heard');
  const result = byId('check-output');
  const changes = byId('check-diff');
  const title = byId('check-summary');
  const hint = byId('check-hint');
  const problem = byId('check-error');
  const demo = byId('check-demo');
  const compare = byId('check-run');
  const clear = byId('check-clear');
  const again = byId('check-again');
  const prepare = byId('check-prepare');
  const session = byId('check-session');
  const summary = byId('check-pair');
  const firstCount = byId('check-first');
  const secondCount = byId('check-second');
  const difference = byId('check-change');
  let baseline = null;
  let lastCount = null;
  let generated = false;
  const MAX = 120;
  const words = s => s.normalize('NFC').match(/[\p{L}\p{N}][\p{M}\p{L}\p{N}]*/gu) || [];
  const fold = word => word.toLowerCase();
  // One substitution, insertion or deletion costs one. Preserve the display spelling.
  function align(a, b) {
    const rows = Array.from({length: a.length + 1}, () => new Uint16Array(b.length + 1));
    for (let i = 0; i <= a.length; i++) rows[i][0] = i;
    for (let j = 0; j <= b.length; j++) rows[0][j] = j;
    const x = a.map(fold), y = b.map(fold);
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        rows[i][j] = x[i-1] === y[j-1] ? rows[i-1][j-1] :
          1 + Math.min(rows[i-1][j-1], rows[i-1][j], rows[i][j-1]);
      }
    }
    const parts = [];
    let i = a.length, j = b.length;
    while (i || j) {
      if (i && j && x[i-1] === y[j-1]) {
        parts.push(['same', b[--j]]);
        i--;
      } else if (i && j && rows[i][j] === rows[i-1][j-1] + 1) {
        parts.push(['swap', a[--i], b[--j]]);
      } else if (i && rows[i][j] === rows[i-1][j] + 1) {
        parts.push(['missing', a[--i]]);
      } else {
        parts.push(['extra', b[--j]]);
      }
    }
    return {parts: parts.reverse(), edits: rows[a.length][b.length]};
  }
  function span(text, name) {
    const element = document.createElement('span');
    element.className = name;
    element.textContent = text;
    return element;
  }
  function markup([kind, first, second]) {
    if (kind === 'same') return document.createTextNode(first);
    const group = span('', 'check-change ' + kind);
    if (kind === 'swap') {
      group.append(span(local('Vorlage ', 'Expected '), 'sr-only'),
        span(first, 'check-target'), span(' → ', 'check-arrow'),
        span(local('erkannt ', 'got '), 'sr-only'), span(second, 'check-actual'));
    } else {
      const missing = kind === 'missing';
      const label = missing ? local('fehlt', 'missing') : local('zusätzlich', 'extra');
      group.append(span(label + ' ', 'check-tag'), span(first, missing ? 'check-target' : 'check-actual'));
    }
    return group;
  }
  function resetResult() {
    lastCount = null;
    result.hidden = true;
    changes.replaceChildren();
    title.textContent = '';
    hint.textContent = '';
    problem.textContent = '';
    problem.hidden = true;
    heard.removeAttribute('aria-invalid');
    written.removeAttribute('aria-invalid');
    // Keep the single comparison usable with an older, cached HTML page.
    if (again) {
      prepare.hidden = true;
      summary.hidden = true;
      firstCount.textContent = secondCount.textContent = difference.textContent = '';
      session.hidden = baseline === null;
      byId('check-install').hidden = false;
      heard.setAttribute('aria-describedby', baseline === null ? 'check-info check-error' :
        'check-previous check-instruction check-error');
      byId('check-previous').textContent = baseline === null ? '' :
        (local('Erstes Diktat · ', 'First take · ') + countLabel(baseline));
      compare.textContent = baseline === null ? local('Wörter vergleichen', 'Compare words') :
        local('Versuche vergleichen', 'Compare takes');
    }
    demo.hidden = baseline !== null || mode.value === 'own' || heard.value.length > 0;
    clear.disabled = baseline === null && !heard.value && !written.value;
    compare.disabled = !heard.value.trim() || (mode.value === 'own' && !written.value.trim());
  }
  function countLabel(n) {
    return n + (n === 1 ? local(' Abweichung', ' difference') : local(' Abweichungen', ' differences'));
  }
  function showPair(edits) {
    const gap = Math.abs(baseline - edits);
    firstCount.textContent = String(baseline);
    secondCount.textContent = String(edits);
    difference.textContent = gap === 0 ?
      local('Beide Diktate haben gleich viele Abweichungen.', 'Both takes have the same number of differences.') :
      (de ? 'Beim zweiten Diktat ' + countLabel(gap) + (edits < baseline ? ' weniger.' : ' mehr.') :
        'The second take has ' + gap + (edits < baseline ? ' fewer' : ' more') +
        (gap === 1 ? ' difference.' : ' differences.'));
    summary.hidden = false;
    byId('check-install').hidden = true;
  }
  function selectExample() {
    baseline = null;
    const own = mode.value === 'own';
    byId('check-personal').hidden = !own;
    prompt.hidden = own;
    prompt.textContent = own ? '' : mode.selectedOptions[0].dataset.phrase;
    resetResult();
  }
  function showError(field, message) {
    problem.textContent = message;
    problem.hidden = false;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  }
  function run(example) {
    resetResult();
    const own = mode.value === 'own';
    const longField = own && written.value.length > 6000 ? written : heard;
    if (longField.value.length > 6000) {
      showError(longField, local('Kürze den Text auf höchstens 6000 Zeichen.', 'Shorten the text to 6000 characters or fewer.'));
      return;
    }
    const a = words(own ? written.value : prompt.textContent), b = words(heard.value);
    const invalid = a.length === 0 || a.length > MAX;
    if (invalid || b.length === 0 || b.length > MAX) {
      const tooLong = a.length > MAX || b.length > MAX;
      showError(invalid ? written : heard, tooLong
        ? local('Kürze beide Texte auf jeweils höchstens 120 Wörter.', 'Use up to 120 words in each box.')
        : local('Gib mindestens ein Wort oder eine Zahl ein.', 'Include a word or a number.'));
      return;
    }
    const {parts, edits} = align(a, b);
    const heading = edits === 0 ? local('Die Wörter stimmen überein.', 'The words match.') :
      edits === 1 ? local('Eine Abweichung', 'One difference') :
      edits + local(' Abweichungen', ' differences');
    title.textContent = (example ? local('Beispiel · ', 'Example · ') :
      baseline !== null ? local('Zweites Diktat · ', 'Second take · ') : '') + heading;
    if (baseline !== null) showPair(edits);
    else if (!example && again) {
      lastCount = edits;
      prepare.hidden = false;
    }
    for (let i = 0; i < parts.length; i++) {
      if (i) changes.append(' ');
      changes.append(markup(parts[i]));
    }
    const total = a.length + (a.length === 1 ? local(' Wort', ' word') : local(' Wörter', ' words'));
    const key = parts.some(part => part[0] === 'swap') ?
      local('Der Pfeil führt von der Vorlage zum Diktat. ', 'The arrow points from the reference to the dictation. ') : '';
    hint.textContent = local('Die Vorlage hat ', 'The reference has ') + total + '. ' + (edits ?
      key + local('Prüfe besonders Namen, Zahlen und Verneinungen.', 'Check names, numbers and negatives.') :
      local('Prüfe noch Satzzeichen und Großschreibung. Probiere dann einen Satz aus deinem Alltag.',
            'Check punctuation and capitals. Then try a sentence you use at work.'));
    result.hidden = false;
    if (baseline !== null) title.setAttribute('aria-describedby', 'check-change');
    else title.removeAttribute('aria-describedby');
    title.focus({preventScroll: true});
    result.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  mode.addEventListener('change', () => {
    if (generated) heard.value = '';
    generated = false;
    selectExample();
  });
  heard.addEventListener('input', () => {
    generated = false;
    resetResult();
  });
  written.addEventListener('input', () => {
    baseline = null;
    resetResult();
  });
  again?.addEventListener('click', () => {
    if (lastCount === null || generated || baseline !== null) return;
    // Keep only the edit count, including zero. The same visible reference
    // is used for both attempts. Any change to it ends the comparison.
    baseline = lastCount;
    heard.value = '';
    resetResult();
    heard.focus({preventScroll: true});
    panel.scrollIntoView({block:'start',behavior:'instant'});
  });
  byId('check-forget')?.addEventListener('click', () => {
    baseline = null;
    resetResult();
    heard.focus();
  });
  compare.addEventListener('click', () => run(generated));
  demo.addEventListener('click', () => {
    if (baseline !== null || heard.value || mode.value === 'own') return;
    heard.value = mode.selectedOptions[0].dataset.sample;
    generated = true;
    run(true);
  });
  function erase() {
    baseline = null;
    generated = false;
    written.value = '';
    heard.value = '';
    resetResult();
  }
  clear.addEventListener('click', () => {
    erase();
    (mode.value === 'own' ? written : heard).focus();
  });
  window.addEventListener('pagehide', erase);
  window.addEventListener('pageshow', selectExample);
  // Only a fixed link selects this mode. Text is pasted by the visitor.
  if (window.location.hash === '#check-personal') mode.value = 'own';
  selectExample();
  panel.removeAttribute('inert');
  panel.hidden = false;
})();
