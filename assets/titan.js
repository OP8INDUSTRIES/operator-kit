/* TITAN Personal. Local dashboard for reviewed notes. No remote requests. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const main = $('main'),
    panel = $('panel'),
    files = window.FolderBridge;
  const paths = {
    home: 'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',
    board: 'M3 3h18v18H3z M9 3v18 M15 3v18 M3 10h6 M9 14h6 M15 8h6',
    user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-1q0-6 8-6t8 6v1',
    review: 'M3 14 6 5h12l3 9v6H3z M3 14h5l2 3h4l2-3h5',
    history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6 M12 7v5l3 2',
    plus: 'M5 12h14M12 5v14',
    minus: 'M5 12h14',
    close: 'm6 6 12 12M18 6 6 18',
    folder: 'M3 5h7l2 3h9v12H3z M4 11h16',
    menu: 'M4 6h16M4 12h16M4 18h16',
    send: 'm21 3-7 18-4-7-7-4 18-7-11 11',
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    check: 'M4 12l5 5L20 6',
    edit: 'M15 5l4 4M4 20l4-1L21 6l-4-4L4 15z',
    link: 'M9.5 14.5l5-5M9 7l2-2a5.7 5.7 0 0 1 8 8l-2 2M7 9l-2 2a5.7 5.7 0 0 0 8 8l2-2',
    settings:
      'M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 14m0 3v.1',
    copy: 'M9 9h11v12H9z M5 15H3V3h11v2',
    star: 'M12 2Q12 12 22 12 12 12 12 22 12 12 2 12 12 12 12 2',
    book: 'M12 6q-6-4-10-2v14q4-2 10 2 6-4 10-2V4q-4-2-10 2v14',
    layers: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  };
  const ico = (k) =>
    `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
  const mark =
    '<svg viewBox="0 0 40 40" fill="currentColor" class="mark" aria-hidden="true"><path d="M3 5h34v7H3zm0 10h15v20h-7V22H3zm19 0h15v7h-8v13h-7z"/></svg>';
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const btn = (a, label, icon = '', cls = '', value = '') =>
    `<button type="button" data-act="${a}" data-v="${esc(value)}" class="${cls}">${icon ? ico(icon) : ''}${esc(label)}</button>`;
  const iconBtn = (a, label, icon, value = '') =>
    `<button type="button" class="quiet icon" data-act="${a}" data-v="${esc(value)}" title="${esc(label)}" aria-label="${esc(label)}">${ico(icon)}</button>`;
  const tick = (key, label, on) =>
    `<label class="tick"><input type="checkbox" id="${key}"${on ? ' checked' : ''}><span>${esc(label)}</span></label>`;
  const input = (id, label, prompt, value = '', max = 900) =>
    `<label for="${id}">${esc(label)}</label><input id="${id}" type="text" autocomplete="off" maxlength="${max}" placeholder="${esc(prompt)}" value="${esc(value)}">`;
  const area = (id, label, prompt, value = '') =>
    `<label for="${id}">${esc(label)}</label><textarea id="${id}" autocomplete="off" maxlength="900" rows="3" placeholder="${esc(prompt)}">${esc(value)}</textarea>`;
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 11);
  const clean = (v) => v.trim().replace(/\s+/g, ' ');
  const note = (text) => ({ id: uid(), text });
  const colors = ['#538d73', '#a07fc2', '#ca8c43', '#5688b9', '#cf786c'];
  const key = 'op8.titan.personal.v1';
  const blank = () => ({
    version: 1,
    name: '',
    prefs: [],
    projects: [],
    active: '',
    history: [],
    pending: null,
  });
  const active = (s = data) => s.projects.find((p) => p.id === s.active);
  const notes = (scope, s = data) => (scope === 'profile' ? s.prefs : active(s)?.notes || []);
  const included = (n, s = data) => (active(s) ? !active(s).exclude.includes(n.id) : !n.omit);
  const base = (s) => clone({ name: s.name, prefs: s.prefs, projects: s.projects, active: s.active });
  const validString = (s, n) => typeof s === 'string' && s.length <= n && !/[\0\r\n]/.test(s);
  function validate(s) {
    const fail = () => {
      throw Error('This is not a valid TITAN Personal backup. Your current notes have not changed.');
    };
    const isId = (v) => typeof v === 'string' && /^[a-z0-9]{1,70}$/i.test(v);
    function list(a) {
      if (
        !Array.isArray(a) ||
        !a.every((o) => o && isId(o.id) && validString(o.text, 900) && o.text.trim()) ||
        new Set(a.map((x) => x.id)).size !== a.length
      )
        fail();
    }
    function state(d) {
      if (!d || !validString(d.name, 60) || !Array.isArray(d.projects)) fail();
      list(d.prefs);
      d.projects.forEach((p) => {
        if (
          !p ||
          !isId(p.id) ||
          !validString(p.name, 65) ||
          !p.name.trim() ||
          !Array.isArray(p.exclude) ||
          !p.exclude.every(isId)
        )
          fail();
        list(p.notes);
        // Older dashboards and backups predate the board.
        if (p.cards === undefined) p.cards = [];
        if (
          !Array.isArray(p.cards) ||
          p.cards.length > 200 ||
          !p.cards.every(
            (c) =>
              c &&
              isId(c.id) &&
              validString(c.title, 130) &&
              c.title.trim() &&
              typeof c.detail === 'string' &&
              c.detail.length <= 900 &&
              !/[\0\r]/.test(c.detail) &&
              ['todo', 'doing', 'done'].includes(c.status),
          ) ||
          new Set(p.cards.map((c) => c.id)).size !== p.cards.length
        )
          fail();
      });
      if (
        new Set(d.projects.map((p) => p.id)).size !== d.projects.length ||
        (d.active !== '' && !active(d))
      )
        fail();
    }
    if (!s || s.version !== 1 || !Array.isArray(s.history) || s.history.length > 30) fail();
    if (s.client !== undefined && !window.TitanLocal.clients.includes(s.client)) fail();
    state(s);
    for (const h of s.history) {
      if (!h || !validString(h.label, 180) || !validString(h.at, 40) || !Number.isFinite(Date.parse(h.at)))
        fail();
      state(h.before);
    }
    if (s.pending !== null) {
      const t = s.pending;
      if (
        !t ||
        !['profile', 'project'].includes(t.target) ||
        !validString(t.text, 900) ||
        !t.text.trim() ||
        (t.target === 'project' && !s.projects.some((p) => p.id === t.project))
      )
        fail();
    }
    return s;
  }
  let lastSaved = null,
    conflict = false;
  let data = blank(),
    page = 'home',
    disk = null,
    local = null,
    storageOK = true,
    badData = false,
    submitting = false,
    noticeTimer;
  try {
    const stored = localStorage.getItem(key);
    lastSaved = stored;
    if (stored) {
      try {
        data = validate(JSON.parse(stored));
      } catch {
        badData = true;
        storageOK = false;
      }
    } else {
      localStorage.setItem(key + '.probe', '1');
      localStorage.removeItem(key + '.probe');
    }
  } catch {
    storageOK = false;
  }
  function persist() {
    if (disk || badData) return;
    try {
      if (localStorage.getItem(key) !== lastSaved) {
        conflict = true;
        storageOK = false;
        if ($('err'))
          $('err').textContent =
            'Another tab changed the saved version. Your edits stay in this tab. Save a private backup before reloading.';
        return;
      }
      const serialized = JSON.stringify(data);
      localStorage.setItem(key, serialized);
      lastSaved = serialized;
      storageOK = true;
    } catch {
      storageOK = false;
    }
  }
  function showNotice(text) {
    clearTimeout(noticeTimer);
    $('notice').textContent = text;
    $('notice').hidden = false;
    noticeTimer = setTimeout(() => ($('notice').hidden = true), 5200);
  }
  function fail(err) {
    const msg = err.name === 'AbortError' ? 'Nothing changed.' : err.message || 'Please try again.';
    if (panel.open) {
      $('err').classList.remove('success');
      $('err').textContent = msg;
    } else showNotice(msg);
  }
  function dialog(title, html, buttons, wide = false) {
    window.TitanLocal.reset();
    panel.onchange = null;
    panel.className = wide ? 'wide' : '';
    panel.innerHTML = `<div class="inner"><div class="head"><h2 id="heading">${esc(title)}</h2>${iconBtn('close', 'Close', 'close')}</div>${html}</div><div class="buttons"><span class="feedback" role="alert" id="err"></span>${buttons}</div>`;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    const f = panel.querySelector('input:not([type=checkbox]),textarea');
    if (f && matchMedia('(min-width:760px)').matches) f.focus();
  }
  function finish(where = page) {
    if (panel.open) panel.close();
    candidates = [];
    page = where;
    render();
  }
  function saveFile(name, text, type = 'text/plain') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  async function copy(el) {
    try {
      await navigator.clipboard.writeText(el.textContent);
      return 'Copied. Paste it in your chat.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      if (document.execCommand('copy')) {
        sel.removeAllRanges();
        return 'Copied. Paste it in your chat.';
      }
      return 'Text selected. Choose Copy on your device.';
    }
  }
  function snapshot(d) {
    const p = { id: uid(), name: d.name, notes: d.project.map(note), exclude: [] };
    return {
      ...blank(),
      prefs: d.profile.map(note),
      projects: [p],
      active: p.id,
      pending: d.pending ? { ...d.pending, project: p.id } : null,
    };
  }
  async function commit(label, change, where = page, history = true) {
    const next = clone(data);
    change(next);
    if (disk) {
      if (disk.pending?.cli)
        throw Error(
          'This update came from the command line. Approve or discard it there, then reload the folder.',
        );
      const result = await files.write(disk.rev, {
        profile: next.prefs.map((x) => x.text),
        project: active(next).notes.map((x) => x.text),
        pending: next.pending && { text: next.pending.text, target: next.pending.target },
      });
      disk = result;
      data = snapshot(disk);
    } else {
      if (history)
        next.history = [{ at: new Date().toISOString(), label, before: base(data) }, ...data.history].slice(
          0,
          30,
        );
      data = validate(next);
      persist();
    }
    finish(where);
    showNotice(
      disk
        ? 'Saved to your folder.'
        : storageOK
          ? label
          : 'This tab only. Save a private backup before closing.',
    );
  }
  const views = {
    home: 'Overview',
    board: 'Board',
    profile: 'Preferences',
    review: 'Review',
    history: 'History',
    project: 'Project',
    setup: 'Get started',
    settings: 'My dashboard',
  };
  function ribbon() {
    const waves = Array.from({ length: 39 }, (_, i) => {
      const y = i * 3.15;
      return `<path d="M-30 ${112 + y} C120 ${132 - y * 0.3}, 155 ${223 + y * 0.4}, 281 ${122 + y * 0.55} S430 ${-40 + y * 1.35}, 587 ${90 + y * 1.04} S750 255 860 ${50 + y}" fill="none" stroke="url(#ink)" stroke-width="1.18"/>`;
    }).join('');
    return `<svg class="ribbon" aria-hidden="true" viewBox="0 0 610 240" preserveAspectRatio="none"><defs><linearGradient id="ink"><stop stop-color="#42916f" stop-opacity="0"/><stop offset=".28" stop-color="#61b995" stop-opacity=".39"/><stop offset=".52" stop-color="#bdffc9" stop-opacity=".88"/><stop offset=".74" stop-color="#86dcb8" stop-opacity=".74"/><stop offset="1" stop-color="#53bd9b" stop-opacity=".6"/></linearGradient></defs>${waves}</svg>`;
  }
  function nav(label, k, icon) {
    return `<button class="nav ${page === k ? 'active' : ''}" data-act="view" data-v="${k}">${ico(icon)}${label}${k === 'review' && data.pending ? '<span class="badge">1</span>' : ''}</button>`;
  }
  function render() {
    const p = active(),
      saved = data.prefs.length || data.projects.length || data.name;
    if (!p && page === 'project') page = 'home';
    $('rail').innerHTML =
      `<div class="logo">${mark}<strong>TITAN</strong><small>Personal</small><button id="closeMenu" data-act="menu" class="quiet icon" aria-label="Close navigation">${ico('close')}</button></div>
 <nav>${nav('Overview', 'home', 'home')}${nav('Board', 'board', 'board')}${nav('Preferences', 'profile', 'user')}${nav('Review', 'review', 'review')}${!disk ? nav('History', 'history', 'history') : ''}</nav>
 <div class="projects"><div class="head"><span class="eyebrow">${disk ? 'Linked folder' : 'Projects'}</span>${disk ? '' : iconBtn('new', 'New project', 'plus')}</div>
 ${data.projects.map((v, i) => `<button class="nav ${v === p && page === 'project' ? 'active' : ''}" data-act="project" data-v="${v.id}"><span class="dot" style="background:${colors[i % colors.length]}"></span><span class="title">${esc(v.name)}</span></button>`).join('')}
 ${!data.projects.length ? btn('new', 'New project', 'plus', 'nav') : ''}</div>
 <div class="bottom">${disk ? btn('disconnect', 'Exit folder', 'folder', 'nav') : btn('connect', 'Connect folder', 'link', 'nav')}${nav('Get started', 'setup', 'help')}${!disk ? nav('My dashboard', 'settings', 'settings') : ''}
 <div class="signature"><img src="assets/op8.svg" alt="OP8"><span>${disk ? 'Local folder' : 'On this device'}</span></div></div>`;
    $('topbar').innerHTML =
      `<div class="row"><button id="hamburger" class="quiet icon" data-act="menu" aria-label="Open navigation">${ico('menu')}</button><strong>${views[page]}</strong></div><div class="row"><span class="status ${!disk && !storageOK ? 'warn' : ''}">${disk ? 'Folder connected' : !storageOK ? 'This tab only' : saved ? 'Saved on this device' : 'On this device'}</span>${btn('share', 'Share context', 'send', 'primary')}</div>`;
    const banner = disk
      ? `<div class="note"><div class="head"><b>${esc(disk.name)}</b>${btn('refresh', 'Reload folder', '', 'smallBtn')}</div><p>Editing the selected folder. Wait for other tools to finish, then reload here before saving. ${btn('disconnect', 'Exit folder', '', 'link')}</p></div>`
      : !storageOK
        ? `<div class="warning">${conflict ? 'Another tab changed the saved dashboard. These edits are only in this tab. Back them up, then reload to see the other version.' : badData ? 'The stored data could not be read. It has not been replaced.' : 'Your browser cannot save changes here.'} Save a private backup before closing. ${btn('backup', 'Save backup', '', 'link')}</div>`
        : '';
    main.innerHTML =
      banner +
      {
        home: overview,
        project: projectView,
        board: () => '<div id="manualBoard"></div>',
        profile: preferences,
        review: reviewView,
        settings: settings,
        setup: guide,
        history: historyView,
      }[page]();
    if (page === 'board') drawBoard();
  }
  function openBoard(id) {
    if (disk || !data.projects.some((p) => p.id === id)) return;
    data.active = id;
    persist();
    finish('board');
    window.scrollTo(0, 0);
  }
  function drawBoard() {
    const root = $('manualBoard');
    if (disk) {
      root.innerHTML =
        '<section class="card cut"><h2>Your board stays in the dashboard</h2><p>Folder agents can use the notes in your folder. Your tasks stay separate. Exit the folder to return to the board you were using.</p>' +
        btn('backBoard', 'Return to my board', 'board', 'primary') +
        '</section>';
      return;
    }
    const project = active();
    const selected = project
      ? { id: project.id, name: project.name, cards: clone(project.cards || []) }
      : null;
    const current = () => project && project === active() && page === 'board' && !disk && root.isConnected;
    window.drawBoard(root, selected, {
      projects: data.projects.map(({ id, name }) => ({ id, name })),
      newProject: () => projectForm(false),
      switchProject: openBoard,
      save: async (cards, label) => {
        if (!current()) throw Error('Reopen the board to edit the current project.');
        await commit(
          label,
          (s) => {
            active(s).cards = clone(cards);
          },
          'board',
        );
      },
      share: (id) => {
        if (current() && project.cards?.some((c) => c.id === id)) share(id);
      },
    });
  }
  function title(text, i, more = '', tone = '') {
    return `<div class="head"><div class="row"><span class="labelicon ${tone}">${ico(i)}</span><h2>${esc(text)}</h2></div>${more}</div>`;
  }
  function list(which, limit = Infinity) {
    const a = notes(which);
    return a
      .slice(0, limit)
      .map(
        (n) =>
          `<div class="entry"><div><p>${esc(n.text)}</p>${which === 'project' && (n.omit || active()?.omit) ? '<span class="caption">Left out of handoffs</span>' : which === 'profile' && !included(n) ? '<span class="caption">Left out of this project</span>' : ''}</div>${iconBtn('edit', 'Edit ' + n.text.slice(0, 55), 'edit', which + ':' + n.id)}</div>`,
      )
      .join('');
  }
  function prefCard(compact) {
    return `<section class="card">${title('How I like to work', 'user', compact ? btn('view', 'View all', '', 'link', 'profile') : '')}
 <p class="caption">Preferences you can take to another project.</p>
 <div class="body">${data.prefs.length ? list('profile', compact ? 3 : Infinity) : '<div class="empty"><p>How should an AI explain things to you? Tell it what helps and what you keep having to correct.</p></div>'}</div>
 <div class="end">${btn('edit', 'Add preference', 'plus', 'link', 'profile')}</div></section>`;
  }
  function projectCard(compact) {
    const p = active();
    const extra = p
      ? compact
        ? btn('project', 'Open', '', 'link', p.id)
        : disk
          ? ''
          : iconBtn('rename', 'Project settings', 'settings')
      : '';
    return `<section class="card">${title(p ? p.name : 'Your project', 'folder', extra, 'purple')}
 <p class="caption">${p ? 'Only included when you work on this project.' : 'Keep each project’s details separate.'}</p>
 <div class="body">${p?.notes.length ? list('project', compact ? 3 : Infinity) : `<div class="empty"><p>${p ? 'What have you already decided? Write down where to pick up next.' : 'Start with anything you’re learning, making or planning. Your other projects stay out of the conversation.'}</p></div>`}</div>
 <div class="end">${p ? btn('edit', 'Add project note', 'plus', 'link', 'project') : btn('new', 'New project', 'plus', 'link')}</div></section>`;
  }
  function pendingCard() {
    const t = data.pending;
    if (t?.target === 'project' && t.project !== data.active)
      return `<section class="card reviewCard"><span class="labelicon">${ico('review')}</span><div class="reviewBody"><h3>Update in another project</h3><p>Switch to that project before opening its suggestion.</p></div>${btn('openPending', 'Switch and review', 'arrow')}</section>`;
    return `<section class="card reviewCard"><span class="labelicon ${t ? 'gold' : ''}">${ico('review')}</span><div class="reviewBody">${t ? `<p class="eyebrow">Waiting for your review</p><h3>${esc(t.text)}</h3><p class="caption">${esc(targetLabel(t))} · Excluded until you approve</p>` : '<h3>Did you correct your AI?</h3><p>Type your correction or paste the sentence you wrote to correct the AI. Review it before it goes into your notes.</p>'}</div>${t ? btn('view', 'Review update', 'arrow', '', 'review') : btn('stage', 'Paste a suggestion', 'plus')}</section>`;
  }
  function starterCards() {
    return `<div class="grid">
      <section class="card">${title('Have a conversation worth keeping?', 'star')}
        <p>Choose <b>Bring in notes</b>. You’ll get a question to paste into that conversation. Pick the lines you want to save from the reply.</p>
        <div class="end">${btn('interview', 'Bring in notes', 'arrow')}</div>
      </section>
      <section class="card">${title('Working on a project?', 'board', '', 'purple')}
        <p>Use the board to add tasks, move them around and mark them done.</p>
        <div class="end group">${btn('view', 'Open board', 'board', '', 'board')}${btn('new', 'New project', 'plus', 'link')}</div>
      </section>
    </div>
    <p class="planIntro">Want an AI app to suggest edits to the project notes you keep in a folder? Our optional walkthrough uses one paid plan you already have, like ChatGPT Plus for Codex or Claude Pro for Claude Code. ${btn('view', 'Choose your AI', 'arrow', 'link', 'setup')}</p>`;
  }
  function overview() {
    const fresh = !data.prefs.length && !data.projects.length && !data.name;
    const name = data.name ? ', ' + esc(data.name) : '';
    const paste = 'When you switch AI apps, choose <b>Share context</b>. Pick the preferences and project notes to include. Check the preview, click <b>Copy for chat</b> and paste it into the new conversation.';
    return `<section class="banner">${ribbon()}<div class="eyebrow">${new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
 <h1>${fresh ? 'What are you tired of telling your AI?' : disk ? 'Your project folder.' : data.name ? 'Welcome back' + name + '.' : 'Pick up where you left off.'}</h1>
 ${fresh ? `<p>Choose <b>Add preference</b> and type something you often tell your AI, like “Give me the short answer first.”</p>
 <p>${paste} You can do this with a free chat.</p>
 <div class="group">${btn('edit', 'Add preference', 'plus', '', 'profile')}</div>`
 : `<p>${data.prefs.length && !data.projects.length ? paste : 'Your preferences travel with you. The details of each project stay separate.'}</p>
 ${disk ? '' : '<div class="group">' + btn('new', 'New project', 'plus') + btn('view', 'Open board', 'board', '', 'board') + '</div>'}`}</section>
 ${fresh && window.TitanLocal.available ? '<section class="card reviewCard"><span class="labelicon">' + ico('folder') + '</span><div class="reviewBody"><h3>Your local AI launcher is open</h3><p>Already have a dashboard? This address has its own copy. Open your private backup here to bring your projects over.</p></div>' + btn('import', 'Open backup', 'arrow') + '</section>' : ''}
 ${fresh ? starterCards() : '<div class="grid">' + prefCard(true) + projectCard(true) + '</div>'}${pendingCard()}
 <div class="group">${fresh ? btn('welcome', 'Set up my name and first project', 'user', 'link') : ''}${btn('view', 'How to use this with your AI', 'book', 'link', 'setup')}${disk ? '' : btn('backup', 'Save a private backup', '', 'quiet')}</div>`;
  }
  function preferences() {
    return `<div class="sub"><h1>My preferences</h1><p>Save habits, language and what good help looks like. Keep anything specific to one project in its own notes. You can leave individual preferences out before sharing.</p></div>${prefCard(false)}<div class="group">${btn('interview', 'Bring in notes from a chat', 'copy')}</div>${pendingCard()}`;
  }
  function projectView() {
    const p = active();
    return `<div class="sub"><h1>${esc(p.name)}</h1><p>You’re working here now. Share only what this project needs.</p></div>
 <div class="grid">${projectCard(false)}${prefCard(true)}</div>
 <div class="group">${!disk ? btn('view', 'Open board', 'board', 'primary', 'board') + btn('rename', 'Project settings', 'settings') + btn('leave', 'Use preferences only') + btn('new', 'New project', 'plus') : btn('connect', 'Start another folder', 'folder')}</div>${pendingCard()}`;
  }

  function val(id) {
    return clean($(id).value);
  }
  function need(text, msg) {
    if (!text) throw Error(msg);
    return text;
  }
  const interview =
    'Help me carry a few useful notes to another AI. Use only this conversation and any preferences you can actually access. Do not guess or claim you can see every past chat. Leave out names, secrets, personal details and anything sensitive. Separate what I explicitly prefer across projects from facts about this project. Skip one-time requests. Write one short line per item, each starting with “Preference:” or “Project:”. No other text. If there’s nothing clear, say so.';
  let candidates = [];
  function interviewDialog() {
    dialog(
      'Start with your current AI',
      `<p>Already have a useful conversation? Ask that AI for the parts worth keeping. It can only use what it can see. Read the answer before bringing it here.</p>
 <pre id="askText">${interview}</pre>${btn('askCopy', 'Copy request', 'copy')}
 ${area('fromChat', 'Paste the suggested lines here', 'Preference: …\nProject: …')}
 <p class="caption">Only lines marked Preference or Project can be reviewed. Use short plain text. Leave private details out. Nothing is saved yet.</p>`,
      btn('close', 'Cancel', '', 'quiet') + btn('parseLines', 'Choose what to keep', 'arrow', 'primary'),
      true,
    );
    $('fromChat').maxLength = 24000;
  }
  function chooseLines() {
    const lines = $('fromChat').value.split(/\r?\n/).map(clean).filter(Boolean);
    const unique = new Set();
    candidates = [];
    for (const line of lines) {
      const m = line.match(/^[-*•]?\s*(Preference|Project)\s*:\s*(.+)$/i);
      if (!m || m[2].length > 900 || candidates.length >= 24) continue;
      const target = m[1].toLowerCase() === 'project' ? 'project' : 'profile',
        text = clean(m[2]);
      if (
        !text ||
        unique.has(text) ||
        data.prefs.concat(active()?.notes || []).some((n) => n.text === text)
      )
        continue;
      unique.add(text);
      candidates.push({ target, text });
    }
    if (!candidates.length)
      throw Error(
        'No new lines found. Use “Preference:” or “Project:” at the beginning of a line and leave out existing notes.',
      );
    dialog(
      'Keep only what fits',
      `<p>Check the box for each line you want. Correct the words or change where it belongs. Only select what you’re happy for another AI to see.</p>
 ${lines.length > candidates.length ? '<p class="warning">Some lines were repeated, unmarked or too long. Review the list before saving. You can bring in up to 24 at a time.</p>' : ''}
 <p class="caption">Preferences can travel across projects. Project notes stay in ${active() ? esc(active().name) : 'the new project you name below'}.</p>
 ${!active() ? input('projectName', 'Name a project if you keep project notes', 'New project name', '', 65) : ''}
 ${candidates.map((n, i) => `<div class="bottomLine">${tick('inc' + i, 'Keep this note', false)}<select id="dest${i}" aria-label="Destination for note ${i + 1}"><option value="profile">My preferences</option><option value="project"${n.target === 'project' ? ' selected' : ''}>This project only</option></select><textarea style="margin-top:8px" id="line${i}" maxlength="900" aria-label="Note ${i + 1}">${esc(n.text)}</textarea></div>`).join('')}`,
      btn('close', 'Cancel', '', 'quiet') + btn('keepLines', 'Save selected', 'check', 'primary'),
      true,
    );
  }
  function keepLines() {
    const selected = candidates.flatMap((n, i) =>
      $('inc' + i).checked
        ? [
            {
              target: $('dest' + i).value,
              text: need(val('line' + i), 'Remove the check mark on empty notes.'),
            },
          ]
        : [],
    );
    if (!selected.length) throw Error('Choose at least one line to save.');
    return commit(
      'Saved selected notes from a chat',
      (s) => {
        if (!active(s) && selected.some((n) => n.target === 'project')) {
          const name = need(val('projectName'), 'Name your project or untick the project notes.');
          if (s.projects.some((p) => p.name.toLowerCase() === name.toLowerCase()))
            throw Error('Open that project first, or choose a different name.');
          const p = makeProject(name);
          s.projects.push(p);
          s.active = p.id;
        }
        for (const n of selected) {
          const arr = notes(n.target, s);
          if (arr.some((x) => x.text === n.text)) throw Error('Two notes are identical. Keep only one.');
          arr.push(note(n.text));
        }
      },
      'home',
    );
  }

  function welcome() {
    dialog(
      'Set up my name and first project',
      `<p>Start with something you’d like any AI to remember. You can edit it later.</p>
 ${input('userName', 'What should the dashboard call you?', 'Your first name, if you like', data.name, 60)}
 <p class="caption">Only shown on your dashboard.</p>
 ${area('personal', 'How do you like to be helped?', 'For example, give me one step at a time and let me try it.')}
 ${input('projectName', 'What are you working on? (optional)', 'Give a project a name', '', 65)}
 <p class="caption">Saved in this browser when available. Nothing goes to your AI automatically. Keep secrets and sensitive details out.</p>`,
      btn('close', 'Later', '', 'quiet') + btn('saveWelcome', 'Save and continue', 'check', 'primary'),
    );
  }
  function makeProject(name, first = '', exclude = []) {
    return { id: uid(), name, notes: first ? [note(first)] : [], cards: [], exclude };
  }
  function project(id) {
    if (!data.projects.some((p) => p.id === id)) return;
    data.active = id;
    persist();
    finish('project');
    window.scrollTo(0, 0);
  }
  function edit(which, id) {
    const n = notes(which).find((n) => n.id === id);
    const personal = which === 'profile';
    if (!personal && !active()) return projectForm(false);
    const label = personal ? 'preference' : 'project note';
    dialog(
      (n ? 'Edit ' : 'Add ') + label,
      `<p>${personal ? 'How should AI work with you across different projects?' : 'What should the next chat know about ' + esc(active().name) + '?'}</p>
 ${area('content', personal ? 'Preference' : 'Project note', personal ? 'I like to see a concrete example before the theory.' : 'What did you decide or want to do next?', n?.text)}
 <p class="caption">${personal ? 'Keep details that belong to one project in its own notes.' : 'This stays with the current project.'}</p>`,
      (n ? btn('remove', 'Delete', '', 'quiet red', which + ':' + id) : '') +
        btn('close', 'Cancel', '', 'quiet') +
        btn('saveNote', 'Save ' + label, 'check', 'primary', which + ':' + (id || '')),
    );
  }
  function projectForm(existing) {
    if (disk) return connectHelp();
    const p = existing ? active() : null;
    dialog(
      existing ? 'Project settings' : 'New project',
      `<p>${p ? 'Choose which preferences to include by default here.' : 'Start fresh. Only the preferences you choose come along.'}</p>
 ${input('projectName', 'Project name', 'What are you working on?', p?.name, 65)}
 ${p ? '' : area('projectFirst', 'Where are you starting? (optional)', 'A goal, a decision or where you left off.')}
 ${data.prefs.length ? '<h3 class="spacer">Preferences to carry</h3>' + data.prefs.map((n) => tick('use-' + n.id, n.text, !p || !p.exclude.includes(n.id))).join('') : ''}
 <p class="caption">Future preferences are shared by default. You can leave them out at any time.</p>`,
      (p ? btn('removeProject', 'Delete project', '', 'quiet red') : '') +
        btn('close', 'Cancel', '', 'quiet') +
        btn('saveProject', p ? 'Save changes' : 'Create project', 'check', 'primary', p?.id),
    );
  }
  function targetLabel(t) {
    return t.target === 'profile'
      ? 'My preferences'
      : data.projects.find((p) => p.id === t.project)?.name || 'Project';
  }
  function stage() {
    if (data.pending) return finish('review');
    dialog(
      'Review a suggestion',
      `<p>Paste one short correction or write it yourself. It won’t be used until you approve it.</p>
 ${area('suggestion', 'What should change?', 'Preference: Let me try the first step before you show the rest.')}
 <label for="scope">Where would it belong?</label><select id="scope"><option value="profile">My preferences</option>${active() ? `<option value="project">Only in ${esc(active().name)}</option>` : ''}</select>`,
      btn('close', 'Cancel', '', 'quiet') + btn('saveSuggestion', 'Review first', 'arrow', 'primary'),
    );
    if (active()) $('scope').value = 'project';
    $('suggestion').oninput = () => {
      if (/^project\s*:/i.test(val('suggestion')) && active()) $('scope').value = 'project';
      if (/^preference\s*:/i.test(val('suggestion'))) $('scope').value = 'profile';
    };
  }
  function reviewView() {
    const t = data.pending;
    const start =
      '<div class="sub"><h1>Review updates</h1><p>Keep what helps. A suggestion won’t enter your shared notes unless you accept it.</p></div>';
    if (t?.target === 'project' && t.project !== data.active) return start + pendingCard();
    if (!t)
      return (
        start +
        pendingCard() +
        `<section class="card"><h2>How updates get here</h2><p>In a regular chat, ask AI for the one change worth keeping. Copy the suggested line and paste it here. In a connected project, an assistant with permission can put it in REVIEW.md. Reload the folder to see it.</p><div class="group">${disk ? btn('refresh', 'Reload folder', 'folder') : btn('connect', 'Connect folder', 'folder')}</div></section>`
      );
    if (t.cli && disk)
      return (
        start +
        `<section class="card"><h3>${esc(targetLabel(t))}</h3><p>${esc(t.text)}</p><div class="note">This change was staged in the terminal. Use one of the commands below in your project folder, then reload it here.</div><pre>python3 tools/context.py approve\npython3 tools/context.py discard</pre>${btn('refresh', 'Reload folder', 'folder')}</section>`
      );
    const possible =
      t.target === 'profile' ? data.prefs : data.projects.find((p) => p.id === t.project).notes;
    return (
      start +
      `<section class="card cut"><div class="eyebrow">${esc(targetLabel(t))}</div>
 ${area('approved', 'Proposed change', '', t.text)}
 <label for="replace">How should this change your notes?</label>
 <select id="replace"><option value="">Add a new note</option>${possible.map((n) => `<option value="${n.id}">Replace · ${esc(n.text)}</option>`).join('')}</select>
 <div id="previous" class="note" hidden></div>
 <p class="caption spacer">${t.target === 'profile' ? 'This may affect future conversations across projects.' : 'This update stays in the named project.'} Review the words before saving.</p>
 <div class="group">${btn('approve', 'Approve change', 'check', 'primary')}${btn('reject', 'Discard') + btn('retarget', 'Change scope', '', 'quiet')}</div></section>`
    );
  }
  function historyView() {
    return `<div class="sub"><h1>History</h1><p>Recent changes to this dashboard stay on this device. A private backup includes earlier versions. Clear history to forget those versions here.</p></div><section class="card">
 ${data.history.length ? `<div class="group">${btn('undo', 'Undo last change', 'history')}${btn('clearHistory', 'Clear history', '', 'quiet')}</div>` + '<div class="body">' + data.history.map((h) => `<div class="entry"><div><b>${esc(h.label)}</b><p class="date">${new Date(h.at).toLocaleString()}</p></div></div>`).join('') + '</div>' : '<p>Your changes will appear here. This keeps the last 30 changes.</p>'}</section>`;
  }
  let restoreTarget;
  function askRestore(d, undo = false) {
    if (data.pending) throw Error('Finish reviewing the pending suggestion first.');
    restoreTarget = clone(d);
    dialog(
      'Return to this version?',
      `<p>This restores your preferences, projects and boards together. The current version will stay in History. Files you’ve shared elsewhere won’t change.</p>`,
      btn('close', 'Cancel') +
        btn('restoreVersion', undo ? 'Undo change' : 'Restore version', 'history', 'primary'),
    );
  }
  function settings() {
    return `<div class="sub"><h1>My dashboard</h1><p>Manage your local copy. No cloud account or automatic sharing.</p></div>
 <section class="card cut"><h2>Personalize</h2>${input('userName', 'Name on the dashboard', 'Your first name', data.name, 60)}<p class="caption">Your name here stays out of handoffs.</p>${btn('saveName', 'Save name', 'check', 'link')}</section>
 ${aiChoice()}
 <section class="card cut"><h2>Back up or move your notes</h2><p>Use the same browser and file when you return. Moving the dashboard, clearing this browser or using private browsing can cause you to lose saved notes. Save a backup before switching versions.</p><p>A backup includes boards, all projects, pending suggestions and history in plain text. Keep it private. When you change browsers or open the local AI launcher for the first time, open your backup there to bring everything over.</p>
 <div class="group">${btn('backup', 'Save a private backup', 'folder')}${btn('import', 'Open backup')}</div></section>
 <section class="card cut"><h2>Remove local data</h2><p>Erase the saved dashboard and its history in this browser. Other copies, shared files and connected folders remain as they are.</p>${btn('reset', 'Erase this dashboard', '', 'quiet red')}</section>`;
  }
  const agentPrompt =
    'Read START.md in this folder and use my approved preferences and project notes. Ask what I want to do next. When I correct something worth keeping, suggest a short update for my review. Never change my approved notes yourself.';
  function aiChoice() {
    const app = (disk ? local : data).client || (window.TitanLocal.available ? 'Ollama' : 'ChatGPT');
    return `<section class="card cut"><h2>Use your own AI</h2><p>You can copy notes into a free chat. Our optional guide to opening a folder of notes uses one existing paid plan, like ChatGPT Plus for Codex or Claude Pro for Claude Code. Sign in through the app you already use. Your usual limits apply. TITAN doesn’t need your password or an API key.</p>
      <label for="defaultClient">My usual AI app</label><select id="defaultClient" ${disk ? 'disabled' : ''}>${window.TitanLocal.options(app)}</select>
      <p class="caption">The tip below changes when you choose a different app.</p>
      <p id="defaultHelp" class="caption" role="status">${disk ? 'Exit the folder to change your default.' : window.TitanLocal.tip(app)}</p>
      <p>Prefer to work by hand? Use <b>Board</b> to add, edit or move tasks and <b>Preferences</b> to change your notes. The board and a model running on your computer both work without a subscription.</p>
      <details id="localGuide" ${window.TitanLocal.isLocal(app) ? 'open' : ''}><summary>Use Ollama or LM Studio on this computer</summary>${window.TitanLocal.guide()}</details>
      <div class="group">${btn('view', 'Open board', 'board', '', 'board')}${btn('share', 'Share context', 'send', 'primary')}</div>
      </section>`;
  }
  function guide() {
    return `<div class="sub"><h1>Take your preferences from ChatGPT to Claude</h1><p>Save the way you like to work, then copy it into a new chat in any AI app. ChatGPT and Claude have their own memory features. If one app already remembers what you need, that may be enough.</p></div>
 <section class="card cut"><h2>Start with any chat</h2><p>Here in TITAN, open <b>Preferences → Add preference</b>. Type something you often tell your AI and click <b>Save preference</b>. Choose <b>Share context</b> at the top of TITAN, uncheck anything you don’t need and read the preview. Click <b>Copy for chat</b> and paste it into a new chat in your AI app. You can also save it as a text file and attach it if your AI supports that.</p><p>When you correct your AI, copy your correction. In TITAN’s menu, choose <b>Review → Paste a suggestion</b>. Paste the correction, choose where it belongs and click <b>Review first</b>. Check the wording, then choose <b>Approve change</b> or discard it.</p><p>Each time you switch apps, copy a fresh preview and paste it into the new chat. Nothing transfers automatically. Starting a new project? Choose <b>New project</b> first and pick which preferences to carry. The old project’s notes stay behind.</p>
 <div class="group">${btn('view', 'Review a change', 'review', '', 'review')}</div></section>
 ${aiChoice()}
 <section class="card cut"><h2>Let an AI app suggest edits to your notes</h2>
 <p>If you only want to paste notes into a chat, you can skip this. Connect a folder when you want Codex or Claude Code to read the notes in it and suggest changes for you to review.</p>
 <h3 class="spacer">Have you built software with AI before?</h3>
 <p>Already know how to open a folder in Codex or Claude Code? Find <b>Personal context</b> beside <b>START-HERE.html</b> in your TITAN Personal folder. Copy it into Documents and rename the copy <b>My AI</b>. The copy starts with blank notes. In TITAN, choose <b>Connect folder → Choose folder</b> and select <b>My AI</b>. If you have notes in the dashboard, choose which to bring over and click <b>Save selected notes</b>. Your browser notes and the folder don’t sync. Open only <b>My AI</b> as a project in your AI app. It can read the files in that folder. Keep TITAN open while you work. Optional hooks and terminal commands are in the docs folder.</p>
 <details><summary>No, show me where to click</summary>
 <p>For a normal chat, just use the steps above. To let an agent help maintain files, use a Mac or Windows computer. On GitHub, open <b>OP8INDUSTRIES/operator-kit</b>, choose <b>Code → Download ZIP</b> and extract it if you haven’t already. Open the TITAN Personal folder that contains <b>START-HERE.html</b>. Copy the whole <b>Personal context</b> folder into Documents. Rename the copy <b>My AI</b>. Check what’s inside.</p>
 <p>Choose <b>Connect folder → Choose folder</b> and pick <b>My AI</b>. If its notes are blank and your dashboard already has notes, check the notes you want to bring over. Click <b>Save selected notes</b>. Choose one desktop app and open that same folder.</p>
 <h3>ChatGPT with Codex</h3><p><a href="https://chatgpt.com/download/" target="_blank" rel="noreferrer">Install ChatGPT for desktop</a> and sign in. Choose <b>Codex</b> in the sidebar or ChatGPT menu. Choose <b>Add new project</b>, then the copied folder. Choose <b>Ask for approval</b> if available.</p>
 <h3>Claude Code</h3><p><a href="https://claude.com/download" target="_blank" rel="noreferrer">Install Claude for desktop</a> and sign in. Click <b>Code</b>, choose <b>Local</b>, then use the folder button and <b>Open folder…</b>. Choose the copy and select <b>Manual</b> to review edits. Choose your subscription when signing in.</p>
 <p>Allow access to the copied project only. Read permission prompts. Decline requests for your drive, email or unrelated services. Some edits can still happen without a prompt. The provider may process files it can access.</p>
 </details>
 <h3 class="spacer">Start a chat in the copied folder</h3><p>Choose <b>Copy first message</b> below. Paste it into the chat you opened in Codex or Claude Code and send it. When you correct the assistant, ask it to suggest a change in REVIEW.md.</p><pre id="agentText">${agentPrompt}</pre><div class="group">${btn('agentCopy', 'Copy first message', 'copy')}${btn('connect', 'Connect folder', 'folder')}</div>
 <p class="spacer">After the assistant writes its suggestion, return to TITAN. Choose <b>Reload folder</b>, then <b>Review</b>. If the suggestion only appears in chat, copy the line into <b>Review → Paste a suggestion</b> and choose <b>Review first</b>. Check the wording before you choose <b>Approve change</b> or <b>Discard</b>.</p>
 ${btn('view', 'Back to the dashboard', 'arrow', 'link', 'home')}
 <p class="caption spacer">While the folder is connected, your edits go into that folder. Reconnect it after a refresh. <b>Exit folder</b> returns you to the separate notes saved in your browser. The two copies don’t sync. To use the folder’s latest notes in a new chat, reconnect the same folder and use <b>Share context → Copy for chat</b>. Paste the preview into that chat. Check changes before you share them.</p></section>
 <section class="card cut"><h2>Keep the right things private</h2><p>This app runs locally. A browser or folder on a shared computer is not a vault. Anyone with access to those files may read the notes. An agent with folder access can also read pending suggestions. Use only information you’re comfortable giving that provider. Review each app’s own memory settings separately.</p></section>
 ${window.TitanLocal.available ? '' : `<section class="card cut"><h2>Optional exercises</h2><div class="mininav"><a href="build-an-app.html">Build a first app</a><a href="DESK.html">Business skills</a><a href="workshop/START-HERE.html">Three-agent workshop</a></div></section>`}`;
  }
  function share(task = '') {
    const p = active();
    dialog(
      'Share context',
      `${!data.prefs.length && !active() ? '<div class="note spacer">You have no notes yet. ' + btn('interview', 'Bring in notes from a chat', '', 'link') + ' or ' + btn('edit', 'add a preference', '', 'link', 'profile') + '</div>' : ''}<p>Nothing is sent automatically. To use this in a chat, check the preview, click <b>Copy for chat</b> and paste it into your new conversation.</p>
 <p class="caption">${task ? 'Only this task is selected. Add notes below if you want them. These choices apply once.' : disk ? 'These selections apply to this preview only. A folder agent can read every file you let it open.' : 'Selections stay with this project for next time.'}</p>
 <label for="client">Where are you continuing?</label><select id="client">${window.TitanLocal.options((disk ? local : data).client || (window.TitanLocal.available ? 'Ollama' : 'ChatGPT'))}</select>
 <div id="clientTip" class="caption"></div>
 ${p?.cards?.length ? `<label for="taskSelect">Task to include</label><select id="taskSelect"><option value="">Leave my board out</option>${p.cards.map((c) => `<option value="${c.id}" ${task === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select>` : ''}
 <details open><summary>My preferences</summary>${data.prefs.map((n) => tick('p-' + n.id, n.text, !task && included(n))).join('') || '<p>No preferences saved.</p>'}</details>
 ${p ? `<details open><summary>${esc(p.name)}</summary>${tick('useProject', task ? 'Add the project name and choose notes' : 'Include this project', !task && !p.omit)}<div id="projectItems">${p.notes.map((n) => tick('n-' + n.id, n.text, !task && !n.omit)).join('')}</div></details>` : ''}
 ${tick('requestUpdate', 'Ask the AI to suggest a useful update when I correct it', true)}
 <div id="taskHint" class="caption spacer" hidden>Does the task have all the details your AI will need? No project notes are included yet.</div><h3 class="spacer">Exactly what you’ll share</h3><pre id="preview"></pre><p class="caption">Your private backup, other projects and pending suggestions stay out. Your AI service can still use its own memory.</p>
 <div id="aiAction"></div>`,
      btn('saveBrief', 'Save as text') + btn('copyBrief', 'Copy for chat', 'copy', 'primary'),
      true,
    );
    let updateChoice = task ? false : undefined;
    $('requestUpdate').checked = !task && !window.TitanLocal.isLocal($('client').value);
    panel.onchange = (e) => {
      if (e.target.id === 'requestUpdate') updateChoice = e.target.checked;
      if (e.target.id === 'client')
        $('requestUpdate').checked = updateChoice ?? !window.TitanLocal.isLocal(e.target.value);
      if (
        !['client', 'requestUpdate', 'useProject', 'taskSelect'].includes(e.target.id) &&
        !/^[pn]-/.test(e.target.id)
      )
        return;
      if (!disk && !task && e.target.type === 'checkbox' && e.target.id !== 'requestUpdate') {
        if (p) {
          p.exclude = data.prefs.filter((n) => !$('p-' + n.id).checked).map((n) => n.id);
          p.omit = !$('useProject').checked;
          for (const n of p.notes) n.omit = !$('n-' + n.id).checked;
        } else for (const n of data.prefs) n.omit = !$('p-' + n.id).checked;
        persist();
      }
      $('err').textContent = '';
      preview();
    };
    preview();
  }
  function preview() {
    if (!$('preview')) return;
    const p = active(),
      use = Boolean(p && $('useProject').checked);
    if (p) $('projectItems').hidden = !use;
    const task = p?.cards?.find((c) => c.id === $('taskSelect')?.value);
    $('taskHint').hidden =
      !task || !p?.notes?.length || (use && p.notes.some((n) => $('n-' + n.id).checked));
    const prefs = data.prefs.filter((n) => $('p-' + n.id).checked);
    const lines = window.TitanLocal.isLocal($('client').value)
      ? []
      : [
          'Use these notes as background for this conversation. My current request comes first. Ask if anything conflicts.',
        ];
    if (prefs.length) lines.push('How I like to work', ...prefs.map((n) => '- ' + n.text));
    if (use)
      lines.push(
        'Project · ' + p.name,
        ...p.notes.filter((n) => $('n-' + n.id).checked).map((n) => '- ' + n.text),
      );
    if (task) {
      const state = { todo: 'To do', doing: 'In progress', done: 'Done' }[task.status];
      lines.push('Task · ' + task.title, 'Status · ' + state);
      if (task.detail) lines.push(task.detail);
    }
    if ($('requestUpdate').checked)
      lines.push(
        'If I correct something worth keeping, suggest one short line for me to review. Begin it with “Preference:” for how I work' +
          (use || task ? ' or “Project:” for this project' : '') +
          '. Don’t save anything on my behalf.',
      );
    const empty = !prefs.length && !use && !task;
    $('preview').textContent = empty
      ? window.TitanLocal.available && window.TitanLocal.isLocal($('client').value)
        ? 'No context selected. You can still ask a question below.'
        : 'Choose a note or add one on your dashboard first.'
      : lines
          .map((l) => (l.startsWith('- ') ? l : '\n' + l))
          .join('\n')
          .trim();
    for (const b of panel.querySelectorAll('[data-act="copyBrief"],[data-act="saveBrief"]'))
      b.disabled = empty;
    const c = $('client').value;
    $('clientTip').textContent = window.TitanLocal.tip(c);
    window.TitanLocal.update(c, empty ? '' : $('preview').textContent, (draft) => {
      if (data.pending)
        throw Error('There is a suggestion waiting. Copy this answer and finish the current review first.');
      stage();
      $('suggestion').value = draft;
    });
  }
  function connectHelp() {
    if (disk)
      return dialog(
        'Start a separate folder',
        '<p>Make a new copy of the blank Personal context folder. You can copy just your approved PROFILE.md into it. Leave PROJECT.md and REVIEW.md blank. Or use the following inside your current folder.</p><pre>python3 tools/context.py new ../second</pre><p>These copies are independent. New changes don’t sync between folders. Exit this folder and connect the new one to review it.</p>',
        btn('close', 'Close'),
      );
    dialog(
      'Connect a local folder',
      `<p>Copy <b>Personal context</b> out of the kit. Put it in Documents and rename the copy, for example <b>My AI</b>. Open only that copy in your agent.</p>
 <p>Choose the same folder here. TITAN reads the preferences, project and pending update in it. Saving a note there changes the local file. This connection lasts until you reload or close this tab.</p>
 <p>If its notes are blank, choose which dashboard notes to bring over. Reconnect that same folder to keep working on those notes. <b>Exit folder</b> returns you to the separate notes saved in your browser. The two copies don’t sync.</p>
 ${files?.available() ? '' : '<div class="warning spacer">This browser can’t open a folder directly. Use the chat handoff instead or try a supported desktop browser such as Chrome or Edge. You can also edit the Markdown files yourself.</div>'}`,
      btn('view', 'Read the guide', '', 'quiet', 'setup') +
        (files?.available()
          ? btn('choose', 'Choose folder', 'folder', 'primary')
          : btn('share', 'Share context', 'send', 'primary')),
    );
  }
  function disconnect() {
    if (!disk) return;
    files.disconnect();
    disk = null;
    data = local;
    local = null;
    finish('home');
  }
  function linkFolder(s) {
    local = data;
    disk = s;
    data = snapshot(s);
    finish('home');
    if (s.pending || s.profile.length || s.project.length) return;
    if (!local.prefs.length && !active(local)?.notes.length) return;
    const p = active(local);
    dialog(
      'Bring notes into this folder?',
      `<p>Review each item. The selected notes will be written into <b>${esc(disk.name)}</b> and visible to tools you grant access. No ongoing sync.</p>
 <h3 class="spacer">My preferences</h3>${local.prefs.map((n) => tick('take-' + n.id, n.text, included(n, local))).join('')}
 ${p ? `<h3 class="spacer">${esc(p.name)}</h3>${p.notes.map((n) => tick('take-' + n.id, n.text, false)).join('')}` : ''}`,
      btn('close', 'Leave empty') + btn('bring', 'Save selected notes', 'check', 'primary'),
    );
  }

  let importData;
  function confirm(title, message, action, v = '') {
    dialog(
      title,
      `<p>${esc(message)}</p>`,
      btn('close', 'Cancel') + btn(action, 'Confirm', '', 'danger', v),
    );
  }
  function menu(open) {
    document.body.classList.toggle('opened', open);
    $('scrim').hidden = !open;
    if (open) $('closeMenu').focus();
  }
  async function act(a, v = '') {
    const [scope, id] = v.split(':');
    const t = data.pending;
    switch (a) {
      case 'view':
        finish(v);
        window.scrollTo(0, 0);
        break;
      case 'menu':
        return menu(!document.body.classList.contains('opened'));
      case 'close':
        candidates = [];
        panel.close();
        render();
        return;
      case 'welcome':
        return welcome();
      case 'interview':
        return interviewDialog();
      case 'askCopy':
        $('err').textContent = await copy($('askText'));
        return;
      case 'parseLines':
        return chooseLines();
      case 'keepLines':
        return keepLines();
      case 'saveWelcome': {
        const personal = need(val('personal'), 'Write a preference first.'),
          name = val('userName'),
          pn = val('projectName');
        return commit(
          'Made the dashboard yours',
          (s) => {
            s.name = name;
            s.prefs.push(note(personal));
            if (pn) {
              const p = makeProject(pn);
              s.projects.push(p);
              s.active = p.id;
            }
          },
          'home',
        );
      }
      case 'saveName':
        return commit('Updated your display name', (s) => (s.name = val('userName')));
      case 'edit':
        return edit(scope, id);
      case 'remove':
        return confirm(
          'Delete this note?',
          disk
            ? 'This changes your file. Keep a backup if you want to recover it.'
            : 'The note will leave your dashboard. An earlier version stays in History until cleared.',
          'delete',
          v,
        );
      case 'delete':
        return commit('Deleted a note', (s) => {
          const arr = notes(scope, s),
            i = arr.findIndex((n) => n.id === id);
          if (i >= 0) arr.splice(i, 1);
          if (scope === 'profile')
            for (const p of s.projects) p.exclude = p.exclude.filter((k) => k !== id);
        });
      case 'saveNote': {
        const text = need(val('content'), 'Write something you want to keep.');
        return commit(id ? 'Updated a note' : 'Added a note', (s) => {
          const arr = notes(scope, s);
          if (arr.some((n) => n.text === text && n.id !== id)) throw Error('That note is already here.');
          if (id) arr.find((n) => n.id === id).text = text;
          else arr.push(note(text));
        });
      }
      case 'project':
        return project(v);
      case 'backBoard':
        disconnect();
        return finish('board');
      case 'leave':
        data.active = '';
        persist();
        return finish('home');
      case 'new':
        return projectForm(false);
      case 'rename':
        return projectForm(true);
      case 'saveProject': {
        const name = need(val('projectName'), 'Give this project a name.');
        if (data.projects.some((p) => p.id !== v && p.name.toLowerCase() === name.toLowerCase()))
          throw Error('Choose a different name so you can tell these projects apart.');
        const exclude = data.prefs.filter((n) => !$('use-' + n.id).checked).map((n) => n.id);
        return commit(
          (v ? 'Updated ' : 'Started ') + name,
          (s) => {
            if (v) {
              const p = active(s);
              p.name = name;
              p.exclude = exclude;
            } else {
              const p = makeProject(name, val('projectFirst'), exclude);
              s.projects.push(p);
              s.active = p.id;
            }
          },
          page === 'board' ? 'board' : 'project',
        );
      }
      case 'removeProject':
        if (t?.target === 'project' && t.project === data.active)
          throw Error('Review the pending suggestion for this project first.');
        return confirm(
          'Delete this project?',
          active().name +
            ' and its tasks will leave the dashboard. Earlier versions stay in History until cleared.',
          'deleteProject',
        );
      case 'deleteProject':
        return commit(
          'Deleted a project',
          (s) => {
            s.projects = s.projects.filter((p) => p.id !== s.active);
            s.active = '';
          },
          'home',
        );
      case 'openPending':
        if (t?.target === 'project') {
          data.active = t.project;
          persist();
          finish('review');
        }
        break;
      case 'stage':
        return stage();
      case 'saveSuggestion': {
        if (
          $('suggestion')
            .value.trim()
            .split(/\r?\n/)
            .filter((s) => s.trim()).length > 1
        ) {
          throw Error(
            'Keep this to one line. To review several notes separately, choose Preferences, then Bring in notes from a chat.',
          );
        }
        const raw = val('suggestion');
        if (/^project\s*:/i.test(raw) && !active())
          throw Error('Open a project first to keep a project suggestion separate.');
        const text = need(
          clean(raw.replace(/^(project|preference)\s*:/i, '')),
          'Paste a suggestion or write it yourself.',
        );
        const target = $('scope').value;
        if (/^project\s*:/i.test(raw) && target === 'profile')
          throw Error(
            'A project line belongs to this project. To turn it into a preference, remove the Project label first.',
          );
        return commit(
          'Ready for review',
          (s) => (s.pending = { target, text, project: s.active }),
          'review',
          false,
        );
      }
      case 'retarget': {
        if (t.target === 'profile' && !active())
          throw Error('Open a project first, then come back to Review.');
        const target = t.target === 'profile' ? 'project' : 'profile';
        return commit(
          'Changed the proposed scope',
          (s) =>
            (s.pending = { target, text: need(val('approved'), 'Add a note first.'), project: s.active }),
          'review',
          false,
        );
      }
      case 'approve': {
        const text = need(val('approved'), 'Add a note first.'),
          old = $('replace').value;
        return commit(
          'Approved an update',
          (s) => {
            const list =
              t.target === 'profile' ? s.prefs : s.projects.find((p) => p.id === t.project).notes;
            if (list.some((n) => n.text === text && n.id !== old))
              throw Error('This note is already saved. Discard this suggestion.');
            if (old) list.find((n) => n.id === old).text = text;
            else list.push(note(text));
            s.pending = null;
          },
          'home',
        );
      }
      case 'reject':
        return commit('Discarded the suggestion', (s) => (s.pending = null), 'home', false);
      case 'undo':
        return askRestore(data.history[0].before, true);
      case 'restoreVersion':
        return commit('Restored a previous version', (s) => Object.assign(s, clone(restoreTarget)), 'home');
      case 'clearHistory':
        return confirm(
          'Clear your history?',
          'Your current notes will stay. Earlier versions in this dashboard will be removed. Saved backups are separate.',
          'clearNow',
        );
      case 'clearNow':
        return commit('Cleared history', (s) => (s.history = []), 'history', false);
      case 'share':
        return share();
      case 'copyBrief':
        {
          const target = $('err');
          const message = await copy($('preview'));
          target.classList.toggle('success', message.startsWith('Copied.'));
          target.textContent = message;
        }
        break;
      case 'agentCopy':
        showNotice(await copy($('agentText')));
        break;
      case 'saveBrief':
        saveFile('TITAN-context.txt', $('preview').textContent);
        $('err').classList.add('success');
        $('err').textContent = 'Check your downloads for TITAN-context.txt.';
        break;
      case 'backup':
        saveFile(
          'TITAN-backup-' + new Date().toISOString().slice(0, 10) + '.json',
          JSON.stringify(data, null, 2),
          'application/json',
        );
        showNotice('Keep this backup private. It contains all saved versions and notes.');
        break;
      case 'import':
        $('restoreFile').click();
        break;
      case 'confirmImport':
        if (importData && !disk) {
          data = importData;
          importData = null;
          badData = false;
          persist();
          finish('home');
          showNotice(storageOK ? 'Backup restored.' : 'This tab only. Keep your original backup.');
        }
        break;
      case 'reset':
        return confirm(
          'Erase everything saved here?',
          'This removes all projects, notes and history from this browser dashboard. Save a private backup first if you want to keep them.',
          'erase',
        );
      case 'erase': {
        try {
          if (localStorage.getItem(key) !== lastSaved) throw Error();
          localStorage.removeItem(key);
          lastSaved = null;
          conflict = false;
        } catch {
          if (storageOK || badData || conflict)
            throw Error(
              'This dashboard changed in another tab or could not be cleared. Back up your work and reload first.',
            );
        }
        data = blank();
        importData = null;
        restoreTarget = null;
        badData = false;
        finish('home');
        showNotice('Cleared the dashboard on this device.');
        break;
      }
      case 'connect':
        return connectHelp();
      case 'choose':
        return linkFolder(await files.connect());
      case 'disconnect':
        return disconnect();
      case 'refresh': {
        try {
          disk = await files.read();
          data = snapshot(disk);
          finish(disk.pending ? 'review' : page);
          showNotice('Read the folder again.');
        } catch (e) {
          disconnect();
          throw e;
        }
        break;
      }
      case 'bring':
        return commit(
          'Copied selected notes',
          (s) => {
            s.prefs = clone(local.prefs.filter((n) => $('take-' + n.id).checked));
            active(s).notes = clone((active(local)?.notes || []).filter((n) => $('take-' + n.id).checked));
          },
          'home',
        );
    }
  }
  $('restoreFile').onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f || disk) return;
    try {
      if (f.size > 20 * 1024 * 1024)
        throw Error('This file is too large. Choose a TITAN Personal backup under 20 MB.');
      const next = validate(JSON.parse(await f.text()));
      importData = next;
      dialog(
        'Open this private backup?',
        `<p>Check that it’s your file. It will replace all current notes and history on this dashboard.</p>
   <div class="note spacer">${esc(next.name || 'Personal dashboard')} · ${next.projects.length} projects · ${next.prefs.length} preferences</div>
   <p class="spacer">${esc(next.projects.map((p) => p.name).join(', '))}</p>`,
        btn('backup', 'Back up current data', '', 'quiet') +
          btn('close', 'Cancel') +
          btn('confirmImport', 'Replace dashboard', '', 'primary'),
      );
    } catch (e) {
      showNotice(e instanceof SyntaxError ? 'Choose a valid TITAN Personal backup.' : e.message);
    }
  };
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || submitting || b.disabled) return;
    if (b.dataset.act !== 'menu') menu(false);
    submitting = true;
    try {
      await act(b.dataset.act, b.dataset.v || '');
    } catch (err) {
      fail(err);
    } finally {
      submitting = false;
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'defaultClient' && !disk) {
      const choice = e.target.value;
      data.client = choice;
      persist();
      $('defaultHelp').textContent = window.TitanLocal.tip(choice);
      $('localGuide').open = window.TitanLocal.isLocal(choice);
      showNotice(storageOK ? 'Handoffs will start with ' + choice + '.' : 'Choice saved in this tab only.');
      return;
    }
    if (e.target.id !== 'replace') return;
    const t = data.pending,
      items = t.target === 'profile' ? data.prefs : data.projects.find((p) => p.id === t.project).notes;
    $('previous').hidden = !e.target.value;
    $('previous').textContent = e.target.value
      ? 'Previously · ' + items.find((n) => n.id === e.target.value).text
      : '';
  });
  panel.addEventListener('close', () => {
    if (!panel.open) window.TitanLocal.reset();
  });
  panel.addEventListener('cancel', () => {
    candidates = [];
    render();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') menu(false);
  });
  $('scrim').onclick = () => menu(false);
  render();
})();
