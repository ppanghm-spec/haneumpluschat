(function () {
  'use strict';
  const C = Object.assign({ NAME: '장말랑', START_DATE: '2025-10-01', AVATAR_URL: '', CSV: 'chat.csv' }, window.CONFIG || {});
  const $ = (s) => document.querySelector(s);
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const SVG = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>',
    camera: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 6l1.4-2.2h4.2L15.5 6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M6.6 3.5l2.4-.6 1.6 4-1.9 1.3a11 11 0 005.5 5.5l1.3-1.9 4 1.6-.6 2.4a2.2 2.2 0 01-2.2 1.7A15.5 15.5 0 014.9 5.7 2.2 2.2 0 016.6 3.5z" fill="#fff"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M7 4.5h3.5v15H7zM13.5 4.5H17v15h-3.5z" fill="currentColor"/></svg>',
    go: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    expand: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    badge: '<svg class="badge" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#222"/><path d="M7 12.5l3.3 3.3L17 9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  // ---------- CSV ----------
  function parseCSV(text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const rows = [];
    let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else f += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(f); f = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows;
  }

  function loadMessages(csv) {
    const rows = parseCSV(csv);
    const head = rows.shift().map((h) => h.trim());
    const ix = (n) => head.indexOf(n);
    const I = { id: ix('id'), date: ix('날짜'), time: ix('시각'), type: ix('형식'), content: ix('내용'), url: ix('URL'), link: ix('링크'), note: ix('비고') };
    const out = [];
    for (const r of rows) {
      const g = (k) => (I[k] >= 0 ? (r[I[k]] || '') : '');
      const d = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(g('date'));
      if (!d) continue;
      const t = /(\d{1,2}):(\d{2})/.exec(g('time'));
      out.push({
        date: d[1] + '-' + d[2].padStart(2, '0') + '-' + d[3].padStart(2, '0'),
        time: t ? t[1].padStart(2, '0') + ':' + t[2] : '',
        type: g('type').trim(), content: g('content'), url: g('url').trim(), link: g('link').trim(), note: g('note')
      });
    }
    return out;
  }

  // ---------- helpers ----------
  function fmtTime(t) {
    const m = /(\d+):(\d+)/.exec(t); if (!m) return '';
    let h = +m[1]; const ap = h < 12 ? '오전' : '오후'; h = h % 12; if (h === 0) h = 12;
    return ap + ' ' + h + ':' + m[2];
  }
  function dateLabel(d) {
    const [y, m, dd] = d.split('-').map(Number);
    return y + '년 ' + m + '월 ' + dd + '일 ' + DOW[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()] + '요일';
  }
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  const URL_RE = /https?:\/\/[^\s<>"']+/g;

  // 텍스트 → (링크화 + 검색어 강조) DOM 채우기
  function fillText(node, text, q) {
    node.textContent = '';
    const addPlain = (s, parent) => {
      if (!q) { parent.appendChild(document.createTextNode(s)); return; }
      const low = s.toLowerCase(); let p = 0, i;
      while ((i = low.indexOf(q, p)) !== -1) {
        if (i > p) parent.appendChild(document.createTextNode(s.slice(p, i)));
        const mk = document.createElement('mark'); mk.textContent = s.slice(i, i + q.length); parent.appendChild(mk);
        p = i + q.length;
      }
      if (p < s.length) parent.appendChild(document.createTextNode(s.slice(p)));
    };
    let last = 0, m; URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(text))) {
      if (m.index > last) addPlain(text.slice(last, m.index), node);
      const a = document.createElement('a'); a.href = m[0]; a.target = '_blank'; a.rel = 'noopener noreferrer';
      addPlain(m[0], a); node.appendChild(a); last = m.index + m[0].length;
    }
    if (last < text.length) addPlain(text.slice(last), node);
  }

  // 링크 종류 판별 (유튜브 / 비메오 / 직접 파일 / 이미지)
  function media(link) {
    if (!link) return null;
    let m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|live\/|shorts\/))([\w-]{11})/.exec(link);
    if (m) return { kind: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0' };
    m = /vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]{6,}))?/i.exec(link);
    if (m) {
      const h = m[2] || (/[?&]h=([0-9a-f]+)/i.exec(link) || [])[1];
      return { kind: 'iframe', src: 'https://player.vimeo.com/video/' + m[1] + (h ? '?h=' + h : '') };
    }
    const path = link.split('?')[0].toLowerCase();
    if (/\.(mp4|webm|mov|m4v)$/.test(path)) return { kind: 'video', src: link };
    if (/\.(mp3|m4a|wav|ogg|aac)$/.test(path)) return { kind: 'audio', src: link };
    return { kind: 'image', src: link };
  }

  // ---------- state ----------
  let MSGS = [];
  const dayHas = new Set();
  const nodes = []; // idx -> {wrap, bub, raw}
  const chat = $('#chat');
  let AVATAR_OK = false;

  function build() {
    chat.textContent = '';
    const frag = document.createDocumentFragment();
    let curDay = null, daySec = null, group = null, gmsgs = null, gkey = '';
    MSGS.forEach((m, idx) => {
      if (m.date !== curDay) {
        curDay = m.date; dayHas.add(m.date);
        daySec = el('section', 'day'); daySec.dataset.date = m.date;
        const chip = el('div', 'chip'); chip.textContent = dateLabel(m.date); daySec.appendChild(chip);
        frag.appendChild(daySec); gkey = '';
      }
      const key = m.date + m.time;
      if (key !== gkey) {
        gkey = key;
        group = el('div', 'group');
        const h = el('div', 'head');
        const av = el('div', 'av'); av.textContent = C.NAME.slice(0, 1);
        if (AVATAR_OK) av.style.backgroundImage = 'url("' + C.AVATAR_URL.replace(/"/g, '') + '")', av.textContent = '';
        const nm = el('div', 'hname'); nm.appendChild(document.createTextNode(C.NAME)); nm.insertAdjacentHTML('beforeend', SVG.badge);
        const tm = el('span', 'htime'); tm.textContent = fmtTime(m.time);
        h.append(av, nm, tm); gmsgs = el('div', 'msgs'); group.append(h, gmsgs); daySec.appendChild(group);
      }
      const rec = renderMsg(m);
      rec.wrap.dataset.i = idx; nodes[idx] = rec; gmsgs.appendChild(rec.wrap);
    });
    frag.appendChild(el('div')).style.height = '8px';
    chat.appendChild(frag);
  }

  function renderMsg(m) {
    const wrap = el('div', 'm');
    const rec = { wrap, bub: null, raw: null };
    const md = media(m.link);
    const open = (info, label) => openLightbox(info, label);
    const dim = /size=(\d+)x(\d+)/.exec(m.note);

    switch (m.type) {
      case '스티커': {
        wrap.classList.add('sticker');
        if (m.link) { const im = new Image(); im.loading = 'lazy'; im.src = m.link; im.alt = '스티커'; wrap.appendChild(im); }
        else wrap.appendChild(el('div', 'ph', '스티커'));
        break;
      }
      case '사진': {
        const box = el('div', 'media'); box.style.aspectRatio = dim ? dim[1] + '/' + dim[2] : '3/4';
        if (m.link) { const im = new Image(); im.loading = 'lazy'; im.src = m.link; im.alt = '사진'; box.appendChild(im); box.onclick = () => open({ kind: 'image', src: m.link }); }
        else box.appendChild(el('div', 'ph', SVG.camera + '<span>사진</span>'));
        wrap.appendChild(box); break;
      }
      case '동영상': {
        const box = el('div', 'media'); box.style.aspectRatio = '3/4';
        if (m.link) box.onclick = () => open(md);
        else box.appendChild(el('div', 'ph', SVG.play.replace('<svg', '<svg style="color:#bbb"') + '<span>동영상</span>'));
        box.appendChild(el('div', 'pill', SVG.play + '<span>' + esc(m.content) + '</span>'));
        wrap.appendChild(box); break;
      }
      case '오디오': {
        const row = el('div', 'audioRow');
        const c = el('div', 'card audio');
        c.innerHTML = '<div class="play">' + SVG.play + '</div><div class="bar2"><i></i></div><div class="dur">' + esc(m.content) + '</div>';
        const ex = el('button', 'card exbtn', SVG.expand); ex.setAttribute('aria-label', '크게 보기');
        if (m.link) {
          const big = md.kind === 'image' ? { kind: 'audio', src: m.link } : md;
          ex.onclick = () => open(big);
          const playBtn = c.querySelector('.play'), dot = c.querySelector('.bar2 i'), dur = c.querySelector('.dur');
          if (big.kind === 'iframe') playBtn.onclick = () => open(big);
          else {
            let au = null;
            playBtn.onclick = () => {
              if (!au) {
                au = document.createElement(big.kind === 'video' ? 'video' : 'audio'); au.src = big.src; au.preload = 'metadata';
                au.ontimeupdate = () => { if (au.duration) dot.style.left = (au.currentTime / au.duration * 100) + '%'; };
                au.onended = () => { playBtn.innerHTML = SVG.play; dot.style.left = '0'; };
              }
              if (au.paused) { document.querySelectorAll('audio,video').forEach((x) => { if (x !== au && !x.closest('#lightbox')) x.pause(); }); au.play(); playBtn.innerHTML = SVG.pause; }
              else { au.pause(); playBtn.innerHTML = SVG.play; }
            };
          }
        } else { ex.disabled = true; }
        row.append(c, ex); wrap.appendChild(row); wrap.classList.add('wide'); break;
      }
      case '라이브': {
        const c = el('div', 'card live' + (m.link ? ' has' : ''));
        c.innerHTML = '<div class="circle">' + SVG.phone + '</div><div><small>종료된 라이브</small><b></b></div><div class="go">' + SVG.go + '</div>';
        const b = c.querySelector('b'); rec.bub = b; rec.raw = m.content; b.textContent = m.content;
        c.classList.add('has'); c.onclick = () => openLive(m.content, md);
        wrap.appendChild(c); break;
      }
      default: { // 텍스트, 링크, 기타
        const b = el('div', 'bub'); rec.bub = b;
        rec.raw = m.content || (m.type === '기타' ? '(지원하지 않는 형식)' : '') ;
        fillText(b, rec.raw, '');
        wrap.appendChild(b);
      }
    }
    return rec;
  }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  // ---------- lightbox ----------
  const lb = $('#lightbox'), lbBody = $('#lbBody');
  function openLightbox(info) {
    if (!info) return;
    lbBody.textContent = '';
    let n;
    if (info.kind === 'image') { n = new Image(); n.src = info.src; }
    else if (info.kind === 'iframe') { n = document.createElement('iframe'); n.src = info.src; n.allow = 'autoplay; fullscreen; picture-in-picture'; n.allowFullscreen = true; }
    else if (info.kind === 'video') { n = document.createElement('video'); n.src = info.src; n.controls = true; n.autoplay = true; n.playsInline = true; }
    else { n = document.createElement('audio'); n.src = info.src; n.controls = true; n.autoplay = true; }
    lbBody.appendChild(n); lb.hidden = false;
  }
  function closeLightbox() { lb.hidden = true; lbBody.textContent = ''; }
  $('#lbClose').onclick = closeLightbox;
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });

  // ---------- 라이브 화면 ----------
  const lv = $('#live'), lvBody = $('#lvBody');
  function openLive(title, info) {
    $('#lvTitle').textContent = title || '라이브';
    lvBody.textContent = '';
    if (info && info.kind === 'iframe') {
      const f = document.createElement('iframe'); f.src = info.src; f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true; lvBody.appendChild(f);
    } else if (info && info.kind === 'video') {
      const v = document.createElement('video'); v.src = info.src; v.controls = true; v.autoplay = true; v.playsInline = true; lvBody.appendChild(v);
    } else lvBody.appendChild(el('div', 'lvnone', '라이브 영상이 아직 등록되지 않았어요'));
    lv.hidden = false;
  }
  function closeLive() { lv.hidden = true; lvBody.textContent = ''; }
  $('#lvExit').onclick = closeLive;

  // ---------- scroll helpers ----------
  function scrollToDate(d) {
    const s = chat.querySelector('.day[data-date="' + d + '"]'); if (!s) return;
    const chip = s.querySelector('.chip');
    chat.scrollTop = chip.getBoundingClientRect().top - chat.getBoundingClientRect().top + chat.scrollTop - 8;
  }
  function scrollToMsg(i) {
    const w = nodes[i].wrap;
    const r = w.getBoundingClientRect(), c = chat.getBoundingClientRect();
    chat.scrollTop += (r.top + r.height / 2) - (c.top + c.height / 2);
  }
  function atBottom() { return chat.scrollHeight - chat.scrollTop - chat.clientHeight < 200; }
  chat.addEventListener('scroll', () => { $('#toBottom').hidden = atBottom(); }, { passive: true });
  $('#toBottom').onclick = () => { chat.scrollTop = chat.scrollHeight; };

  // ---------- calendar ----------
  let cal = { y: 0, m: 0 }, selectedDate = '';
  let minYM, maxYM;
  function ym(d) { const [y, m] = d.split('-').map(Number); return y * 12 + (m - 1); }
  function renderCal() {
    $('#monthTxt').textContent = cal.y + '년 ' + (cal.m + 1) + '월';
    const g = $('#grid'); g.textContent = '';
    const first = new Date(Date.UTC(cal.y, cal.m, 1)).getUTCDay();
    const days = new Date(Date.UTC(cal.y, cal.m + 1, 0)).getUTCDate();
    for (let i = 0; i < first; i++) g.appendChild(document.createElement('span'));
    for (let d = 1; d <= days; d++) {
      const key = cal.y + '-' + String(cal.m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      const b = el('button', 'd'); b.textContent = d;
      if (!dayHas.has(key)) { b.classList.add('off'); b.disabled = true; }
      else { if (key === selectedDate) b.classList.add('on'); b.onclick = () => { selectedDate = key; closeCal(); exitSearch(true); scrollToDate(key); }; }
      g.appendChild(b);
    }
    const cur = cal.y * 12 + cal.m;
    $('#prevM').disabled = cur <= minYM; $('#nextM').disabled = cur >= maxYM;
    $('#prevM').style.opacity = cur <= minYM ? .25 : 1; $('#nextM').style.opacity = cur >= maxYM ? .25 : 1;
  }
  function openCal(prefill) {
    const base = selectedDate || MSGS[MSGS.length - 1].date;
    const [y, m] = base.split('-').map(Number); cal = { y, m: m - 1 };
    $('#calInput').value = prefill || '';
    renderCal(); $('#calOverlay').hidden = false;
    setTimeout(() => $('#calInput').focus(), 30);
  }
  function closeCal() { $('#calOverlay').hidden = true; $('#calInput').blur(); }
  $('#prevM').onclick = () => { cal.m--; if (cal.m < 0) { cal.m = 11; cal.y--; } renderCal(); };
  $('#nextM').onclick = () => { cal.m++; if (cal.m > 11) { cal.m = 0; cal.y++; } renderCal(); };
  $('#calCancel').onclick = closeCal;
  $('#calOverlay').addEventListener('click', (e) => { if (e.target.id === 'calOverlay') closeCal(); });
  $('#searchBtn').onclick = () => openCal('');
  $('#findCal').onclick = () => openCal('');
  $('#calInput').addEventListener('input', (e) => {
    const v = e.target.value;
    if (v.trim()) { closeCal(); enterSearch(v); }
  });

  // ---------- search ----------
  let q = '', hits = [], cur = -1, searching = false, marked = [];
  function enterSearch(v) {
    searching = true; document.body.classList.add('finding');
    $('#normalBar').hidden = true; $('#resBar').hidden = false; $('#findBar').hidden = false;
    $('#resInput').value = v; runSearch(v, true);
    $('#resInput').focus();
  }
  function exitSearch(keepPos) {
    if (!searching) return;
    searching = false; document.body.classList.remove('finding');
    clearMarks();
    if (cur >= 0 && nodes[hits[cur]]) nodes[hits[cur]].wrap.classList.remove('sel');
    q = ''; hits = []; cur = -1;
    $('#normalBar').hidden = false; $('#resBar').hidden = true; $('#findBar').hidden = true;
  }
  function clearMarks() {
    marked.forEach((i) => { const n = nodes[i]; if (n && n.bub) fillText(n.bub, n.raw, ''); n.wrap.classList.remove('sel'); });
    marked = [];
  }
  function searchable(m) { return m.type === '텍스트' || m.type === '링크' || m.type === '라이브' || m.type === '기타'; }
  function runSearch(raw, jumpFirst) {
    clearMarks();
    q = raw.trim().toLowerCase(); hits = []; cur = -1;
    if (q) {
      MSGS.forEach((m, i) => { if (searchable(m) && ((nodes[i].raw || '').toLowerCase().includes(q))) hits.push(i); });
      hits.forEach((i) => { fillText(nodes[i].bub, nodes[i].raw, q); marked.push(i); });
    }
    if (hits.length) go(0); else updateCount();
  }
  function go(n) {
    if (!hits.length) return;
    if (cur >= 0) nodes[hits[cur]].wrap.classList.remove('sel');
    cur = (n + hits.length) % hits.length;
    nodes[hits[cur]].wrap.classList.add('sel'); scrollToMsg(hits[cur]); updateCount();
  }
  function updateCount() {
    $('#count').innerHTML = hits.length ? '<b>' + (cur + 1) + '</b>/' + hits.length : (q ? '결과 없음' : '0/0');
    $('#up').disabled = $('#down').disabled = hits.length < 2;
  }
  $('#up').onclick = () => go(cur - 1);
  $('#down').onclick = () => go(cur + 1);
  let tmr;
  $('#resInput').addEventListener('input', (e) => { clearTimeout(tmr); tmr = setTimeout(() => runSearch(e.target.value), 180); });
  $('#resInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(cur + (e.shiftKey ? -1 : 1)); e.target.blur(); } });
  $('#resClear').onclick = () => { $('#resInput').value = ''; runSearch(''); $('#resInput').focus(); };
  $('#resBack').onclick = () => exitSearch();
  $('#backBtn').onclick = () => { chat.scrollTop = 0; };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!lv.hidden) closeLive(); else if (!lb.hidden) closeLightbox(); else if (!$('#calOverlay').hidden) closeCal(); else exitSearch(); }
  });

  // ---------- start ----------
  function days() {
    const s = /(\d+)-(\d+)-(\d+)/.exec(C.START_DATE); if (!s) return '';
    const start = Date.UTC(+s[1], +s[2] - 1, +s[3]);
    const kst = new Date(Date.now() + 9 * 3600e3);
    const today = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate());
    return Math.max(0, Math.floor((today - start) / 864e5));
  }
  $('#nameTxt').textContent = C.NAME;
  $('#daysTxt').textContent = '함께한지 ' + days() + '일';
  document.title = C.NAME + ' 대화 백업';

  const probe = new Promise((res) => {
    if (!C.AVATAR_URL) return res();
    const im = new Image(); im.onload = () => { AVATAR_OK = true; res(); }; im.onerror = () => res(); im.src = C.AVATAR_URL;
  });
  probe.then(() => fetch(C.CSV, { cache: 'no-cache' })).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).then((t) => {
    MSGS = loadMessages(t);
    if (!MSGS.length) { chat.textContent = '대화 데이터가 없습니다.'; return; }
    build();
    minYM = ym(MSGS[0].date); maxYM = ym(MSGS[MSGS.length - 1].date);
    selectedDate = MSGS[MSGS.length - 1].date;
    chat.scrollTop = chat.scrollHeight;
    const p = new URLSearchParams(location.search);
    if (p.get('d') && dayHas.has(p.get('d'))) { selectedDate = p.get('d'); scrollToDate(selectedDate); }
    if (p.get('q')) enterSearch(p.get('q'));
    $('#toBottom').hidden = atBottom();
  }).catch((e) => { chat.textContent = '데이터를 불러오지 못했습니다 (' + e.message + '). chat.csv 파일이 같은 폴더에 있는지 확인하세요.'; });
})();
