'use strict';
// ---- 神话之书: the myth the opening told, crossed out a little at a time by what the wick has seen ----
// Opens from the title and from the pause menu. The pages are web elements, rebuilt from bookPages(Meta.data) every time,
// so the book never keeps its own progress; it only remembers which lines were already looked at (book_seen).
const escHTML = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// the old saying, with as much of it struck out as the truths beside it have earned
function strikeHTML(text, strike) {
  const t = [...fmt(text)];
  if (strike === 'full') return `<s>${escHTML(t.join(''))}</s>`;
  if (strike === 'half') { const h = Math.ceil(t.length / 2); return `<s>${escHTML(t.slice(0, h).join(''))}</s>${escHTML(t.slice(h).join(''))}`; }
  return escHTML(t.join(''));
}
// every character the book can print, for the two web fonts (only these glyphs are fetched)
function bookText(B) {
  const words = STORY.dawn.word + STORY.dawn.hidden;
  const print = [B.title, ...B.cover, B.blank, ...Object.values(B.parts), ...B.pages.flatMap(p => [p.title || '', p.myth || ''])].join('');
  const hand = B.pages.flatMap(p => (p.notes || []).map(n => n.text)).join('');
  return { print: print + words, hand: hand + words };
}

const Book = {
  at: 0, from: 'title', shown: [],
  perView: () => (matchMedia('(max-width: 720px)').matches ? 1 : 2),
  sheets() { return [{ cover: true, keys: [] }, ...bookPages(Meta.data)]; },
  open(from) {
    if (!STORY) return;
    this.from = from;
    // open on the first page that changed since the last look, or on the cover
    const sheets = this.sheets(), seen = new Set(Meta.data.book_seen), n = this.perView();
    const first = sheets.findIndex(p => p.keys.some(k => !seen.has(k)));
    this.at = first > 0 ? first - (first % n) : 0;
    this.render(); setState('book'); Sfx.play('page'); focusFirst('#book-close');
  },
  close() {
    this.markSeen(); Sfx.play('block', null, 0.55);
    if (this.from === 'pause') { setState('pause'); focusFirst('#btn-resume'); } else { renderTitle(); setState('title'); focusFirst('#btn-book'); }
  },
  flip(d) {
    const n = this.perView(), to = this.at + d * n;
    if (to < 0 || to >= this.sheets().length) return;
    this.markSeen(); this.at = to; this.render(); Sfx.play('page');
  },
  key(k) {
    if (k === 'ArrowLeft' || k === 'KeyA') this.flip(-1);
    else if (k === 'ArrowRight' || k === 'KeyD') this.flip(1);
    else if (k === 'Escape' || k === 'KeyB') this.close();
  },
  markSeen() {
    const M = Meta.data; let changed = false;
    for (const k of this.shown) if (!M.book_seen.includes(k)) { M.book_seen.push(k); changed = true; }
    if (changed) Meta.save();
  },
  render() {
    const sheets = this.sheets(), n = this.perView(), seen = new Set(Meta.data.book_seen);
    this.at = clamp(this.at - (this.at % n), 0, sheets.length - 1);
    const view = sheets.slice(this.at, this.at + n).map((p, i) => Object.assign({ at: this.at + i + 1 }, p));
    while (view.length < n) view.push({ end: true, keys: [] });
    const spread = byId('book-spread');
    spread.className = `book-spread v${n}`;
    spread.innerHTML = view.map(p => this.pageHTML(p, seen, sheets)).join('');
    for (const c of spread.querySelectorAll('canvas[data-face]')) drawEngraving(c.getContext('2d'), c.dataset.face);
    byId('book-prev').disabled = this.at === 0;
    byId('book-next').disabled = this.at + n >= sheets.length;
    const last = Math.min(sheets.length, this.at + n);
    byId('book-pos').textContent = last > this.at + 1 ? `${this.at + 1}–${last} / ${sheets.length}` : `${this.at + 1} / ${sheets.length}`;
    this.shown = view.flatMap(p => p.keys);
  },
  pageHTML(p, seen, sheets) {
    const B = STORY.book;
    if (p.end) return '<article class="page end" aria-hidden="true"></article>';
    const no = `<span class="page-no">${p.at}</span>`;
    if (p.cover) {
      const pages = sheets.slice(1), found = pages.filter(s => s.open && s.part !== 'myth').length, all = pages.filter(s => s.part !== 'myth').length;
      const notes = pages.reduce((a, s) => a + s.notes.filter(x => x.key).length, 0);
      return `<article class="page cover"><h3>${escHTML(fmt(B.title))}</h3>${B.cover.map(l => `<p>${escHTML(fmt(l))}</p>`).join('')}` +
        `<p class="book-count">批注 ${notes} · 找到的书页 ${found}/${all}</p>${no}</article>`;
    }
    const head = B.parts[p.part] || '', part = `<p class="page-part${/\{DAWN\}/.test(head) ? ' dawn' : ''}">${escHTML(fmt(head))}</p>`; // the last pages are headed by the word
    if (!p.open) return `<article class="page blank">${part}<p class="blank-line">${escHTML(fmt(B.blank))}</p>${no}</article>`;
    const isNew = p.keys.some(k => !seen.has(k));
    // kinds: truth, question; on the last pages also the causal chain (a root, then branches whose steps are joined by →) and the word itself
    const notes = p.notes.map((x, i) => {
      const end = x.kind === 'chain' && (p.notes[i + 1] || {}).kind !== 'chain'; // the last branch: the trunk stops at it
      const text = escHTML(fmt(x.text)).split(' → ').join('<span class="to">→</span>');
      return `<li class="note ${x.kind}${end ? ' end' : ''}${x.key && !seen.has(x.key) ? ' new' : ''}">${text}</li>`;
    }).join('');
    return `<article class="page ${p.part}${isNew ? ' is-new' : ''}">${isNew ? '<span class="new-tag">新</span>' : ''}${part}` +
      (p.part === 'keeper' ? `<canvas class="page-face" data-face="${p.id.replace('keeper_', '')}" width="${FACE}" height="${FACE}" aria-hidden="true"></canvas>` : '') +
      (p.title ? `<h3 class="page-title">${escHTML(fmt(p.title))}</h3>` : '') +
      (p.myth ? `<p class="myth">${strikeHTML(p.myth, p.strike)}</p>` : '') + (notes ? `<ul class="notes">${notes}</ul>` : '') + `${no}</article>`;
  }
};
