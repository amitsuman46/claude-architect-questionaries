(() => {
  const QS = window.QUESTIONS;
  const byId = new Map(QS.map(q => [q.id, q]));
  const $ = id => document.getElementById(id);
  const KEY = 'cca-progress-v1';

  // ---------- progress (stored per browser) ----------
  let progress = {};
  try { progress = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch (_) {} };

  // ---------- practice state ----------
  let deck = [], pos = 0, picked = {}; // picked: answers chosen during this round

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function buildDeck(startId) {
    const pool = $('pool').value;
    let ids = QS.map(q => q.id);
    if (pool === 'unseen') ids = ids.filter(id => !progress[id]);
    if (pool === 'wrong') ids = ids.filter(id => progress[id] && !progress[id].last);
    const seq = $('order').value === 'seq';
    deck = seq ? ids.sort((a, b) => a - b) : shuffle(ids); pos = 0; picked = {};
    if (startId != null) {
      if (seq) pos = Math.max(0, deck.indexOf(startId));
      else { deck = deck.filter(id => id !== startId); deck.unshift(startId); }
    }
    render();
  }

  // order preference + where you left off in sequential mode (per browser)
  const ORDER_KEY = 'cca-order-v1', SEQ_POS_KEY = 'cca-seq-pos-v1';
  try { const o = localStorage.getItem(ORDER_KEY); if (o) $('order').value = o; } catch (_) {}
  const lastSeqId = () => { try { return +localStorage.getItem(SEQ_POS_KEY) || null; } catch (_) { return null; } };

  // wrap each key phrase (first occurrence) in <u class="key">, merging overlaps
  function underlineKeys(text, keys) {
    const ranges = keys.map(k => { const i = text.indexOf(k); return i < 0 ? null : [i, i + k.length]; })
      .filter(Boolean).sort((a, b) => a[0] - b[0]);
    const merged = [];
    ranges.forEach(r => { const m = merged[merged.length - 1]; if (m && r[0] <= m[1]) m[1] = Math.max(m[1], r[1]); else merged.push(r); });
    let out = '', at = 0;
    merged.forEach(([s, e]) => { out += esc(text.slice(at, s)) + '<u class="key">' + esc(text.slice(s, e)) + '</u>'; at = e; });
    return out + esc(text.slice(at));
  }

  function render() {
    const empty = deck.length === 0;
    $('card').hidden = empty; $('empty').hidden = !empty;
    updateScore();
    if (empty) return;
    const q = byId.get(deck[pos]);
    $('qnum').textContent = `Question ${q.id}`;
    $('qpos').textContent = `${pos + 1} / ${deck.length}`;
    if ($('order').value === 'seq') { try { localStorage.setItem(SEQ_POS_KEY, q.id); } catch (_) {} }
    $('stem').innerHTML = underlineKeys(q.q, (window.KEYS || {})[q.id] || []);
    $('note').hidden = !q.note; $('note').textContent = q.note ? '⚠ ' + q.note : '';

    const box = $('options'); box.innerHTML = '';
    const chosen = picked[q.id];
    Object.entries(q.options).forEach(([k, text]) => {
      const b = document.createElement('button');
      b.className = 'opt'; b.dataset.k = k;
      b.innerHTML = `<b>${k}</b><span></span>`;
      b.querySelector('span').textContent = text;
      if (chosen) {
        b.disabled = true;
        if (k === q.answer) b.classList.add('correct');
        else if (k === chosen) b.classList.add('wrong');
      }
      b.onclick = () => answer(k);
      box.appendChild(b);
    });

    $('result').hidden = !chosen;
    if (chosen) {
      const ok = chosen === q.answer;
      $('verdict').className = 'verdict ' + (ok ? 'ok' : 'bad');
      $('verdict').textContent = ok ? `✓ Correct — ${q.answer}` : `✗ Wrong — you chose ${chosen}, correct answer is ${q.answer}`;
      $('explanation').textContent = q.explanation || 'The source PDF gives no explanation for this one.';
    }
    $('prev').disabled = pos === 0;
    $('next').textContent = pos === deck.length - 1 ? 'Finish round' : 'Next →';
  }

  function answer(k) {
    const q = byId.get(deck[pos]);
    if (picked[q.id]) return;
    picked[q.id] = k;
    const ok = k === q.answer;
    const p = progress[q.id] || { seen: 0, correct: 0 };
    p.seen++; if (ok) p.correct++; p.last = ok;
    progress[q.id] = p; save();
    render();
  }

  function updateScore() {
    const vals = Object.entries(picked);
    const right = vals.filter(([id, k]) => byId.get(+id).answer === k).length;
    $('score').textContent = vals.length ? `This round: ${right} / ${vals.length} correct` : '';
  }

  function go(d) {
    const n = pos + d;
    if (n < 0) return;
    if (n >= deck.length) { showView('stats'); return; }
    pos = n; render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  $('prev').onclick = () => go(-1);
  $('next').onclick = () => go(1);
  // blur after use so keyboard shortcuts (Space/Enter/arrows/A–D) go to the quiz,
  // not back to the focused button/select (which re-restarted or changed order)
  $('shuffle').onclick = () => { $('shuffle').blur(); buildDeck(); };
  $('pool').onchange = () => { $('pool').blur(); buildDeck(); };
  $('order').onchange = () => {
    $('order').blur();
    try { localStorage.setItem(ORDER_KEY, $('order').value); } catch (_) {}
    buildDeck($('order').value === 'seq' ? lastSeqId() : null);
  };

  document.addEventListener('keydown', e => {
    if (!$('view-practice').classList.contains('active') || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const k = e.key.toUpperCase();
    const map = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
    const letter = map[k] || (['A', 'B', 'C', 'D'].includes(k) ? k : null);
    if (letter && deck.length && byId.get(deck[pos]).options[letter]) { answer(letter); e.preventDefault(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { go(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); }
  });

  // ---------- search ----------
  const norm = s => s.toLowerCase();
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const haystack = QS.map(q => ({ q, text: norm([q.q, ...Object.values(q.options)].join(' ')) }));

  function highlight(text, terms) {
    let h = esc(text);
    terms.forEach(t => { if (t.length > 1) h = h.replace(new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>'); });
    return h;
  }

  function snippet(q, terms) {
    // show stem around the first hit, or an option if the hit is only in an option
    const all = [q.q, ...Object.entries(q.options).map(([k, v]) => `${k}. ${v}`)];
    const src = all.find(s => terms.some(t => norm(s).includes(t))) || q.q;
    const i = Math.max(0, norm(src).indexOf(terms[0]) - 80);
    return (i > 0 ? '…' : '') + src.slice(i, i + 260) + (src.length > i + 260 ? '…' : '');
  }

  function search() {
    const raw = $('q').value.trim();
    const list = $('results'); list.innerHTML = '';
    if (!raw) { $('count').textContent = `${QS.length} questions. Start typing to search.`; return; }
    let hits;
    const num = raw.replace(/^#|^q(uestion)?\s*/i, '');
    const terms = norm(raw).split(/\s+/).filter(Boolean);
    if (/^\d+$/.test(num)) hits = byId.has(+num) ? [byId.get(+num)] : [];
    else {
      hits = haystack
        .map(({ q, text }) => ({ q, score: terms.reduce((s, t) => s + (text.includes(t) ? 1 : 0), 0) + (text.includes(norm(raw)) ? terms.length : 0) }))
        .filter(x => x.score >= terms.length) // every word must match
        .sort((a, b) => b.score - a.score || a.q.id - b.q.id)
        .map(x => x.q);
    }
    $('count').textContent = `${hits.length} match${hits.length === 1 ? '' : 'es'}`;
    hits.slice(0, 60).forEach(q => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="ans">Answer ${q.answer}</span><span class="rn">Q${q.id}</span>` +
        `<span class="snip">${highlight(snippet(q, terms), terms)}</span>`;
      li.onclick = () => openQuestion(q.id);
      list.appendChild(li);
    });
  }
  $('q').addEventListener('input', search);

  function openQuestion(id) {
    $('pool').value = 'all';
    buildDeck(id);
    showView('practice');
  }

  // ---------- stats ----------
  function renderStats() {
    const ids = Object.keys(progress);
    const attempted = ids.length;
    const correctNow = ids.filter(id => progress[id].last).length;
    const wrongNow = ids.filter(id => !progress[id].last).map(Number).sort((a, b) => a - b);
    $('stats').innerHTML = `
      <div class="stat"><div class="v">${attempted} / ${QS.length}</div><div class="l">questions attempted</div></div>
      <div class="stat"><div class="v">${attempted ? Math.round(correctNow / attempted * 100) : 0}%</div><div class="l">correct on latest try</div></div>
      <div class="stat"><div class="v">${wrongNow.length}</div><div class="l">currently wrong</div></div>
      <div class="stat wronglist"><div class="l">Wrong on latest try (click to retry)</div>
        ${wrongNow.length ? wrongNow.map(id => `<a data-id="${id}">Q${id}</a>`).join('') : '<div class="l">None — nice.</div>'}
      </div>`;
    $('stats').querySelectorAll('a[data-id]').forEach(a => a.onclick = () => openQuestion(+a.dataset.id));
  }
  $('reset').onclick = () => {
    if (!confirm('Clear all saved progress?')) return;
    progress = {}; save(); renderStats(); buildDeck();
  };

  // ---------- views ----------
  function showView(name) {
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
    if (name === 'stats') renderStats();
    if (name === 'search') { search(); $('q').focus(); }
  }
  document.querySelectorAll('.tab').forEach(t => t.onclick = () => showView(t.dataset.view));

  buildDeck($('order').value === 'seq' ? lastSeqId() : null);
})();
