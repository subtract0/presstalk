/* A local spelling preview for one written form and its variants.
   Clipboard writes require a click. No audio, storage, requests or agent access to the text. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const panel = byId('preview');
  if (!panel) return;
  const de = document.documentElement.lang === 'de';
  const t = (german, english) => de ? german : english;
  const cases = {
    name: ['Hanna Meier\nHanna Maier', 'Hannah Meyer',
      t('Schick die Einladung an Hanna Meier. Hanna Schmidt kommt auch.', 'Send the invitation to Hanna Meier. Hanna Smith is coming too.')],
    short: [t('K I Team\nKI Team', 'A I team\nAI team'), t('KI-Team', 'AI Team'),
      t('Das K I Team stellt die Ergebnisse am Freitag vor.', 'The A I team will share the results on Friday.')],
    company: ['Press Talk\nPress Tock', 'PressTalk',
      t('Heute teste ich Press Talk in meinen Notizen.', 'I’m trying Press Talk in Notes today.')]
  };
  const heard = byId('heard'), preferred = byId('preferred'), sentence = byId('sentence');
  const output = byId('result'), feedback = byId('feedback');
  const copyResult = byId('copy-result'), copySpelling = byId('copy-spelling'), copyVariants = byId('copy-variants');
  const manual = byId('manual');
  const buttons = Array.from(panel.querySelectorAll('[data-example]'));
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(de ? 'de' : 'en') : null;
  const size = value => Array.from(segmenter ? segmenter.segment(value) : value).length;
  const normalized = value => value.trim().normalize('NFC');
  const key = value => normalized(value).toLowerCase().replace(/\s+/gu, ' ');
  const quote = value => value.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&');
  let variants = [], spelling = '', version = 0;

  function resetOutput() {
    version++;
    output.replaceChildren();
    byId('copy-status').textContent = '';
    byId('part-status').textContent = '';
    manual.hidden = true;
    manual.value = '';
    copyResult.disabled = copySpelling.disabled = copyVariants.disabled = true;
    feedback.removeAttribute('data-error');
  }

  function explain(text, invalid = false) {
    feedback.textContent = text;
    if (invalid) feedback.setAttribute('data-error', '');
  }

  function refresh() {
    resetOutput();
    variants = heard.value.split(/\r\n?|\n|\u2028|\u2029/u).map(normalized).filter(Boolean);
    spelling = normalized(preferred.value);
    const input = sentence.value.normalize('NFC');
    if (!variants.length || !spelling) return explain(t('Fülle beide Felder für die Regel aus.', 'Enter both the recognized form and the desired spelling.'));
    if (variants.length > 100) return explain(t('PressTalk hat Platz für insgesamt 100 Regeln. Jede Variante belegt eine davon.', 'PressTalk supports up to 100 rules in total. Each variant takes one slot.'), true);
    if (variants.some(v => size(v) > 80) || size(spelling) > 200)
      return explain(t('Je Variante sind bis zu 80 Zeichen möglich, für die Schreibweise bis zu 200.', 'Use up to 80 characters per variant and 200 for the preferred spelling.'), true);
    if ([...variants, spelling].some(v => /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/u.test(v)))
      return explain(t('Entferne unsichtbare Steuerzeichen aus der Regel.', 'Remove hidden control characters from the rule.'), true);
    if (new Set(variants.map(key)).size !== variants.length)
      return explain(t('Die gleiche Variante steht mehrfach in der Liste. Ein Eintrag genügt, auch bei unterschiedlicher Großschreibung.', 'A variant appears twice. Use it once, even if the case differs.'), true);
    copySpelling.disabled = copyVariants.disabled = false;
    if (!input.trim()) return explain(t('Probiere die Regel in einem Beispielsatz aus.', 'Enter a sentence to try your rule.'));
    // Each term is literal. Prefer a long phrase to a shorter prefix at the same position.
    const terms = variants.map(v => ({ text: v, n: size(v) })).sort((a,b) => b.n - a.n)
      .map(row => row.text.split(/\s+/u).map(quote).join('[^\\S\\r\\n\\u2028\\u2029]+'));
    const rule = new RegExp('(^|[^\\p{L}\\p{M}\\p{N}_])(' + terms.join('|') + ')(?![\\p{L}\\p{M}\\p{N}_])', 'giu');
    // Keep web addresses and email addresses out of the preview, including their path components.
    const protectedTokens = [];
    for (const token of input.matchAll(/\S+/gu)) {
      if (/@|:\/\/|[\p{L}\p{N}_-]\.[\p{L}\p{N}_-]/u.test(token[0]))
        protectedTokens.push([token.index, token.index + token[0].length]);
    }
    const parts = document.createDocumentFragment();
    let cursor = 0, changed = 0, identical = 0, skipped = 0;
    for (const match of input.matchAll(rule)) {
      const start = match.index + match[1].length, end = start + match[2].length;
      if (protectedTokens.some(([lo, hi]) => start < hi && end > lo)) { skipped++; continue; }
      if (match[2] === spelling) { identical++; continue; }
      parts.append(document.createTextNode(input.slice(cursor, start)));
      const mark = document.createElement('mark');
      mark.textContent = spelling;
      parts.append(mark);
      cursor = end;
      changed++;
    }
    parts.append(document.createTextNode(input.slice(cursor)));
    output.replaceChildren(parts);
    copyResult.disabled = false;
    let summary;
    if (changed) {
      summary = changed === 1 ? t('Eine Stelle geändert.', 'One change.') : changed + t(' Stellen geändert.', ' changes.');
    } else if (identical) summary = t('Die Schreibweise stimmt bereits.', 'The spelling already matches.');
    else if (!skipped) summary = t('Kein Treffer. Vergleiche die erkannte Form mit dem Satz, auch Leerzeichen und Bindestriche.', 'No match. Compare the transcript with the variant, including spaces and hyphens.');
    else summary = '';
    if (skipped) summary += t(' Adressen und Links bleiben hier unverändert.', ' The preview leaves addresses and links untouched.');
    explain(summary.trim());
  }

  function load(example) {
    [heard.value, preferred.value, sentence.value] = cases[example] || ['', '', ''];
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.example === example)));
    refresh();
  }

  async function copy(part) {
    const snapshot = version;
    const value = part === 'sentence' ? output.textContent : part === 'spelling' ? spelling : variants.join('\n');
    if (!value) return;
    const status = byId(part === 'sentence' ? 'copy-status' : 'part-status');
    try {
      await navigator.clipboard.writeText(value);
      if (snapshot !== version) return;
      manual.hidden = true;
      manual.value = '';
      status.textContent = part === 'sentence' ? t('Satz kopiert.', 'Sentence copied.') :
        part === 'spelling' ? t('Schreibweise kopiert.', 'Spelling copied.') : t('Varianten kopiert.', 'Variants copied.');
    } catch {
      if (snapshot !== version) return;
      if (part === 'sentence') {
        const range = document.createRange();
        range.selectNodeContents(output);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        manual.value = value;
        manual.hidden = false;
        manual.focus();
        manual.select();
      }
      status.textContent = t('Kopiere den markierten Text.', 'Copy the selected text.');
    }
  }

  for (const field of [heard, preferred, sentence]) field.addEventListener('input', () => {
    buttons.forEach(button => button.setAttribute('aria-pressed','false'));
    refresh();
  });
  for (const button of buttons) button.addEventListener('click', () => load(button.dataset.example));
  byId('empty').addEventListener('click', () => { load(null); heard.focus(); });
  copyResult.addEventListener('click', () => copy('sentence'));
  copySpelling.addEventListener('click', () => copy('spelling'));
  copyVariants.addEventListener('click', () => copy('variants'));
  window.addEventListener('pagehide', () => load(null));
  load('name');
  for (const section of [panel, byId('try-link'), byId('parts')]) {
    section.removeAttribute('inert');
    section.hidden = false;
  }
})();
