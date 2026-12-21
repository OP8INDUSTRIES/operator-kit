/* TITAN Personal · The dashboard owns persistence and chat previews. */
(() => {
  'use strict';
  const stages = { todo: 'To do', doing: 'In progress', done: 'Done' };
  const paths = {
    plus: 'M5 12h14M12 5v14',
    down: 'M12 4v16m-6-6 6 6 6-6',
    up: 'M12 20V4m-6 6 6-6 6 6',
    edit: 'M15 5l4 4M4 20l4-1L21 6l-4-4L4 15z',
    send: 'M7 17H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7l-6 4z M8 9h8m-8 4h4',
    check: 'M4 12l5 5L20 6',
    chevron: 'm6 9 6 6 6-6',
    folder: 'M3 5h7l2 3h9v12H3z M4 11h16',
  };
  function el(tag, cls = '', text = '') {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    return node;
  }
  function icon(key) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('class', 'i');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    path.setAttribute('d', paths[key]);
    svg.append(path);
    return svg;
  }
  function button(label, click, cls = '', glyph = '', hiddenLabel = false) {
    const b = el('button', cls, hiddenLabel ? '' : label);
    b.type = 'button';
    if (glyph) b.prepend(icon(glyph));
    if (hiddenLabel) {
      b.title = label;
      b.setAttribute('aria-label', label);
    }
    b.onclick = click;
    return b;
  }
  function choices(items, value, label) {
    const select = el('select');
    select.setAttribute('aria-label', label);
    for (const [id, name] of Object.entries(items)) select.add(new Option(name, id));
    select.value = value;
    return select;
  }
  function feedback() {
    const p = el('p', 'feedback');
    p.setAttribute('role', 'alert');
    return p;
  }

  window.drawBoard = function (root, project, actions) {
    const board = el('section', 'taskBoard');
    const alert = feedback();
    const cards = project?.cards || [];
    root.replaceChildren(board);
    let busy = false;
    async function run(action, focusId = '', error = alert) {
      if (busy || !board.isConnected) return;
      busy = true;
      error.textContent = '';
      board.setAttribute('aria-busy', 'true');
      const scroll = window.scrollY;
      try {
        await action();
        const target = focusId && document.getElementById(focusId);
        if (target) {
          window.scrollTo(0, scroll);
          target.focus({ preventScroll: true });
          target.scrollIntoView({ block: 'nearest' });
        }
      } catch (e) {
        error.textContent = e.message || 'That didn’t work. Please try again.';
        error.scrollIntoView({ block: 'nearest' });
      } finally {
        busy = false;
        board.removeAttribute('aria-busy');
      }
    }

    const header = el('div', 'tb-heading');
    header.append(el('h1', '', 'Board'));
    const projects = actions.projects || [];
    if (projects.length) {
      const picker = el('div', 'tb-picker');
      const select = choices(
        Object.fromEntries(projects.map((p) => [p.id, p.name])),
        project?.id || '',
        'Board project',
      );
      if (!project) {
        select.prepend(new Option('Choose a project', ''));
        select.options[0].disabled = true;
        select.value = '';
      }
      select.title = project?.name || 'Choose a project';
      select.onchange = () => {
        const next = select.value;
        select.value = project?.id || '';
        run(() => actions.switchProject(next));
      };
      picker.append(icon('folder'), select, icon('chevron'));
      header.append(picker);
    }
    if (actions.newProject) {
      header.append(
        button('New project', () => run(() => actions.newProject()), project ? 'quiet' : 'primary', 'plus'),
      );
    }
    board.append(header, alert);
    const add = button('Add task', () => edit('todo'), 'primary', 'plus');
    add.id = 'tb-add';
    if (project) header.append(add);
    const intro = project
      ? cards.length
        ? 'Open a task to edit it. Choose “Use in chat” to review what you’ll share.'
        : 'What would you like to do first? Add a task and move it along as you go.'
      : projects.length
        ? 'Choose a project to see its tasks.'
        : 'Create a project to start your board. You can run it here without opening a chat.';
    board.append(el('p', 'tb-intro', intro));
    const jumps = el('nav', 'tb-jumps');
    jumps.setAttribute('aria-label', 'Jump to a list');
    if (cards.length > 4) board.append(jumps);
    const columns = el('div', 'tb-columns');
    board.append(columns);

    // All moves, including keyboard and drag actions, use the same ordering rule.
    function move(card, status, before = null) {
      const next = cards.filter((c) => c !== card);
      const index = before ? next.indexOf(before) : next.length;
      next.splice(index, 0, { ...card, status });
      const same = status === card.status;
      if (same && next.filter((c) => c.status === status).every((c, i) => c.id === groups[status][i].id))
        return;
      const label = same ? 'Reordered tasks' : 'Moved task to ' + stages[status];
      run(() => actions.save(next, label), 'tb-task-' + card.id);
    }
    function edit(status, card) {
      if (busy) return;
      if (!card && cards.length >= 200) {
        alert.textContent = 'This board holds 200 tasks. Remove a task or start a new project to add more.';
        alert.scrollIntoView({ block: 'nearest' });
        return;
      }
      alert.textContent = '';
      const dialog = el('dialog');
      const form = el('form');
      const content = el('div', 'inner');
      const name = el('h2', '', card ? 'Edit task' : 'Add task');
      name.id = 'tb-heading';
      dialog.setAttribute('aria-labelledby', name.id);
      const title = el('input');
      title.type = 'text';
      title.maxLength = 130;
      title.required = true;
      title.autofocus = true;
      title.value = card?.title || '';
      const detail = el('textarea');
      detail.rows = 4;
      detail.maxLength = 900;
      detail.value = card?.detail || '';
      const stage = choices(stages, status, 'Status');
      content.append(name, el('p', 'caption', project.name));
      for (const [prompt, input] of [
        ['Task', title],
        ['Details (optional)', detail],
        ['Status', stage],
      ]) {
        const label = el('label', '', prompt);
        input.autocomplete = 'off';
        label.htmlFor = input.id = 'tb-field-' + content.childElementCount;
        content.append(label);
        if (input === stage) {
          const field = el('div', 'tb-stage');
          field.append(input, icon('chevron'));
          content.append(field);
        } else content.append(input);
      }
      const footer = el('div', 'buttons');
      const error = feedback();
      const save = button(card ? 'Save changes' : 'Add task', null, 'primary');
      save.type = 'submit';
      const cancel = button('Cancel', () => dialog.close());
      footer.append(error);
      if (card) {
        const remove = button(
          'Delete',
          () => {
            const warning = el('div', 'inner');
            const ask = el('h2', '', 'Delete this task?');
            ask.id = name.id;
            warning.append(
              ask,
              el('p', '', card.title),
              el('p', 'caption', 'This also removes its details from ' + project.name + '.'),
            );
            const back = button('Keep task', () => {
              dialog.replaceChildren(form);
              remove.focus();
            });
            const adjacent = groups[card.status];
            const index = adjacent.indexOf(card);
            const neighbor = adjacent[index + 1] || adjacent[index - 1];
            const confirm = button(
              'Delete task',
              () =>
                run(
                  () =>
                    actions.save(
                      cards.filter((c) => c !== card),
                      'Deleted a task',
                    ),
                  neighbor ? 'tb-task-' + neighbor.id : 'tb-lane-' + card.status,
                  deletionError,
                ),
              'danger',
            );
            const deletionError = feedback();
            const buttons = el('div', 'buttons');
            buttons.append(deletionError, back, confirm);
            dialog.replaceChildren(warning, buttons);
            back.focus();
          },
          'quiet red',
        );
        footer.append(remove);
      }
      footer.append(cancel, save);
      form.append(content, footer);
      form.onsubmit = (e) => {
        e.preventDefault();
        if (!title.value.trim()) {
          error.textContent = 'Give this task a name.';
          title.focus();
          return;
        }
        const changed = {
          id: card?.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 11),
          title: title.value.trim(),
          detail: detail.value.trim(),
          status: stage.value,
        };
        const next = card ? cards.map((c) => (c === card ? changed : c)) : [...cards, changed];
        run(
          () => actions.save(next, card ? 'Updated a task' : 'Added a task'),
          'tb-task-' + changed.id,
          error,
        );
      };
      dialog.oncancel = (e) => {
        if (busy) e.preventDefault();
      };
      dialog.onclose = () => dialog.remove();
      dialog.append(form);
      board.append(dialog);
      dialog.showModal();
    }

    let dragging;
    let marker;
    function clearDrop() {
      marker?.classList.remove('tb-before', 'tb-after');
      marker = null;
    }
    function renderTask(card, index, list) {
      const done = card.status === 'done';
      const task = el('article', 'tb-task');
      task.id = 'tb-task-' + card.id;
      task.tabIndex = -1;
      task.setAttribute('aria-label', card.title + ', ' + stages[card.status]);
      const top = el('div', 'tb-top');
      const toggle = button(
        (done ? 'Reopen ' : 'Complete ') + card.title,
        () => move(card, done ? 'doing' : 'done'),
        'tb-check',
        'check',
        true,
      );
      const open = button('Edit ' + card.title, () => edit(card.status, card), 'tb-open', '', true);
      const copy = el('span', 'tb-text');
      copy.append(el('span', 'tb-title', card.title));
      if (card.detail) copy.append(el('span', 'tb-detail', card.detail));
      open.append(copy, icon('edit'));
      top.append(toggle, open);
      const tools = el('div', 'tb-tools');
      const control = el('div', 'tb-move', 'Move');
      const destination = choices({ '': 'Move to…', ...stages }, '', 'Move ' + card.title);
      for (const option of destination.options)
        option.disabled = !option.value || option.value === card.status;
      destination.onchange = () => {
        const status = destination.value;
        destination.value = '';
        move(card, status);
      };
      control.append(icon('chevron'), destination);
      tools.append(control);
      if (list.length > 1) {
        const up = button(
          'Move up ' + card.title,
          () => move(card, card.status, list[index - 1]),
          'quiet',
          'up',
          true,
        );
        const down = button(
          'Move down ' + card.title,
          () => move(card, card.status, list[index + 2]),
          'quiet',
          'down',
          true,
        );
        up.disabled = index === 0;
        down.disabled = index === list.length - 1;
        tools.append(up, down);
      }
      const share = button('Use in chat', () => run(() => actions.share(card.id)), 'tb-share', 'send');
      share.setAttribute('aria-label', 'Use in chat · ' + card.title);
      tools.append(share);
      task.append(top, tools);
      task.draggable = true;
      task.ondragstart = (e) => {
        if (busy) return e.preventDefault();
        dragging = card;
        e.dataTransfer.effectAllowed = 'move';
        // Never put the task text or ID on the OS drag clipboard.
        e.dataTransfer.setData('application/x-titan-task', 'move');
        task.classList.add('tb-dragging');
      };
      task.ondragend = () => {
        dragging = null;
        task.classList.remove('tb-dragging');
        clearDrop();
      };
      return task;
    }

    const groups = {};
    for (const [status, name] of Object.entries(stages)) {
      const list = (groups[status] = cards.filter((c) => c.status === status));
      const lane = el('section', 'tb-lane tb-' + status);
      lane.setAttribute('aria-label', name);
      const bar = el('div', 'tb-bar');
      const heading = el('h2', '', name);
      heading.id = 'tb-lane-' + status;
      heading.tabIndex = -1;
      if (project) heading.append(el('span', 'tb-count', String(list.length)));
      bar.append(heading);
      if (project) bar.append(button('Add task to ' + name, () => edit(status), 'quiet', 'plus', true));
      lane.append(bar);
      if (!project) {
        const sample = {
          todo: 'Write down what you want to do.',
          doing: 'Move a task here when you start.',
          done: 'Check off a task and it shows up here.',
        };
        lane.append(el('p', 'tb-guide', sample[status]));
        columns.append(lane);
        continue;
      }
      jumps.append(
        button(name, () => {
          heading.focus({ preventScroll: true });
          lane.scrollIntoView({ block: 'start' });
        }),
      );
      const tasks = list.map(renderTask);
      lane.append(...tasks);
      if (!tasks.length) {
        lane.append(button('Add a task', () => edit(status), 'tb-empty', 'plus'));
      }
      function beforeIndex(y) {
        return tasks.findIndex((task, i) => {
          const box = task.getBoundingClientRect();
          return list[i] !== dragging && y < box.top + box.height / 2;
        });
      }
      lane.ondragover = (e) => {
        if (!dragging) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        clearDrop();
        const i = beforeIndex(e.clientY);
        marker = tasks[i] || lane.lastElementChild;
        marker.classList.add(i < 0 ? 'tb-after' : 'tb-before');
      };
      lane.ondragleave = (e) => {
        if (!lane.contains(e.relatedTarget)) clearDrop();
      };
      lane.ondrop = (e) => {
        if (!dragging) return;
        e.preventDefault();
        clearDrop();
        move(dragging, status, list[beforeIndex(e.clientY)]);
      };
      columns.append(lane);
    }
  };
})();
