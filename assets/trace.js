(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const source = get('source'), before = get('before'), after = get('after');
  const dialog = get('job'), editor = get('editor'), removal = get('removal');
  const draft = get('draft'), owner = get('owner'), dependency = get('dependency');
  const exampleArt = {value: 'Revision 3', source: 'Customer artwork file'};
  const requested = new Set();
  let jobs, factId, serial, editing, dirty, editDirty;

  function element(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }

  function label(id) {
    if (id === factId) return source.value.trim() || 'Changed fact';
    if (id === 'art') return exampleArt.source;
    return id[0].toUpperCase() + id.slice(1).replace('-', ' ');
  }

  function load(sample) {
    // The unchanged artwork is a separate fact in examples/print-shop.
    factId = sample ? 'stock' : 'change';
    source.value = sample ? 'Mill schedule' : '';
    before.value = sample ? 'Friday' : '';
    after.value = sample ? 'Monday' : '';
    jobs = sample ? [
      {id: 'pickup', text: 'Promise pickup at the shop on Friday at 3 pm.', owner: 'Print lead', link: 'stock'},
      {id: 'courier', text: 'Book the courier for pickup day at 3 pm.', owner: 'Dispatch', link: 'pickup'},
      {id: 'email', text: 'Ask the customer to meet the driver at the shop.', owner: 'Front desk', link: 'pickup'},
      {id: 'proof', text: 'Check the artwork proof against revision 3.', owner: 'Designer', link: 'art'}
    ] : [];
    serial = jobs.length;
    dirty = editDirty = false;
    render();
  }

  // Match the command-line reader's nonblank string and UTF-8 checks.
  function validate(field) {
    const value = field.value;
    const error = !/[^\s\u001c-\u001f\u0085]/u.test(value) ? 'Enter some text.' :
      /[\ud800-\udfff]/u.test(value) ? 'Replace the incomplete character.' : '';
    field.setCustomValidity(error);
    return !error;
  }

  function appendJob(list, job, path) {
    const row = document.createElement('li');
    row.id = 'row-' + job.id;
    const content = document.createElement('div');
    content.append(element('h3', job.owner), element('p', job.text));
    const chain = element('p', path.map(label).join(' → '));
    chain.className = 'chain';
    content.append(chain);
    const edit = element('button', 'Edit');
    edit.className = 'text';
    edit.setAttribute('aria-label', 'Edit ' + label(job.id));
    edit.addEventListener('click', () => openEditor(job));
    row.append(content, edit);
    list.append(row);
  }

  function render() {
    const demo = factId === 'stock' && !dirty;
    get('mode').textContent = demo ? 'Print shop example' : 'Your trace';
    get('intro').textContent = demo ?
      'The mill moved paper delivery. Which jobs still rely on the old date?' :
      'Follow one changed fact through your drafts and jobs. Each job can have one link.';
    get('sample').hidden = demo;
    get('count').textContent = jobs.length + (jobs.length === 1 ? ' job' : ' jobs');

    // Each job can only refer to an earlier entry, so one pass finds every chain.
    const valid = [source, before, after].map(validate).every(Boolean);
    const changed = valid && before.value !== after.value;
    const paths = new Map([[factId, [factId]], ['art', ['art']], ['none', ['independent']]]);
    const review = [], other = [];
    let steps = changed ? 1 : 0;
    for (const job of jobs) {
      const path = [...paths.get(job.link), job.id];
      paths.set(job.id, path);
      if (changed && path[0] === factId) {
        review.push(job);
        steps += path.length;
      } else {
        other.push(job);
      }
    }
    const count = review.length;
    const title = count + (count === 1 ? ' needs review' : ' need review');
    const summary = !jobs.length ? 'No jobs yet' : valid ? title : 'Drafts and jobs';
    if (summary !== get('summary').textContent) get('summary').textContent = summary;
    get('message').textContent =
      !jobs.length ? 'Add a draft or task. Then add any work that depends on it.' :
      !valid ? 'Complete the source and both values to trace your jobs.' :
      !changed ? 'The old and new values match.' :
      !count ? 'No job depends on this change.' : '';
    get('review').replaceChildren();
    get('unaffected').replaceChildren();
    get('unaffected-title').textContent = valid && other.length ? other.length + ' unaffected' : '';
    review.sort((a, b) => paths.get(a.id).length - paths.get(b.id).length);
    for (const job of review) appendJob(get('review'), job, paths.get(job.id));
    for (const job of other) appendJob(get('unaffected'), job, paths.get(job.id));

    requested.clear();
    const reason = !valid ? 'Enter a source and both values to export.' :
      !jobs.length ? 'Add a job to export.' :
      steps > 100000 ? 'These paths exceed the Python limit. Split the work into smaller groups.' : '';
    get('status').textContent = reason;
    get('export-before').disabled = get('export-after').disabled = !!reason;
  }

  function choices(select, current) {
    function option(id, text) {
      const item = element('option', text);
      item.value = id;
      select.append(item);
    }
    select.replaceChildren();
    option('', 'Choose a dependency');
    option(factId, 'Changed fact · ' + label(factId));
    if (factId === 'stock') option('art', exampleArt.source + ' · ' + exampleArt.value + ' (unchanged)');
    for (const job of jobs) {
      if (job === editing) break;
      option(job.id, label(job.id) + ' · ' + job.text);
    }
    option('none', 'Independent');
    select.value = current;
  }

  function showFields() {
    removal.hidden = true;
    editor.hidden = false;
    get('dialog-title').textContent = editing ? 'Edit ' + label(editing.id) : 'Add a job';
    get('remove').hidden = !editing;
  }

  function openEditor(job) {
    editing = job;
    editDirty = false;
    draft.value = job ? job.text : '';
    owner.value = job ? job.owner : '';
    draft.setCustomValidity('');
    owner.setCustomValidity('');
    choices(dependency, job ? job.link : '');
    showFields();
    dialog.showModal();
  }

  // A local dialog also works in viewers that block browser confirmation popups.
  function whenDiscarded(hasChanges, note, proceed) {
    if (!hasChanges) return proceed();
    const prompt = get('discard');
    get('discard-note').textContent = note;
    prompt.returnValue = '';
    prompt.addEventListener('close', () => {
      if (prompt.returnValue === 'discard') proceed();
    }, {once: true});
    prompt.showModal();
  }
  get('stay').addEventListener('click', () => get('discard').close('stay'));
  get('leave').addEventListener('click', () => get('discard').close('discard'));

  function closeEditor() {
    whenDiscarded(editDirty, 'Your unsaved edits to this job will be lost.', () => {
      editDirty = false;
      dialog.close();
    });
  }

  function commit(saved) {
    editDirty = false;
    dirty = true;
    dialog.close();
    render();
    if (saved) {
      const row = get('row-' + saved.id);
      row.querySelector('button').focus({preventScroll: true});
      row.scrollIntoView({block: 'nearest'});
    } else {
      get('summary').focus();
    }
  }

  editor.addEventListener('input', event => {
    editDirty = true;
    if (event.target !== dependency) validate(event.target);
  });
  // This editor uses local buttons. No form data needs to be submitted.
  for (const form of [editor, removal]) {
    form.addEventListener('submit', event => event.preventDefault());
  }
  owner.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    get('save').click();
  });
  get('save').addEventListener('click', () => {
    validate(draft);
    validate(owner);
    if (!editor.reportValidity()) return;
    if (editing && !editDirty) return dialog.close();
    const fields = {text: draft.value, owner: owner.value, link: dependency.value};
    const saved = editing || {id: 'job-' + (++serial)};
    Object.assign(saved, fields);
    if (!editing) jobs.push(saved);
    commit(saved);
  });
  get('add').addEventListener('click', () => openEditor(null));
  get('cancel').addEventListener('click', closeEditor);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (removal.hidden) closeEditor();
    else get('keep').click();
  });

  // Require an explicit new link for every direct child before deleting a job.
  get('remove').addEventListener('click', () => {
    const children = jobs.filter(job => job.link === editing.id);
    const names = children.map(job => label(job.id)).join(', ');
    get('dialog-title').textContent = 'Remove ' + label(editing.id) + '?';
    get('warning').textContent = 'This discards the job and any edits in this window.' +
      (children.length ? ' ' + names + (children.length === 1 ? ' depends' : ' depend') + ' on it.' : '');
    get('relink').hidden = get('replacement').disabled = !children.length;
    choices(get('replacement'), '');
    editor.hidden = true;
    removal.hidden = false;
    get('keep').focus();
  });
  get('keep').addEventListener('click', () => {
    showFields();
    get('remove').focus();
  });
  get('delete-job').addEventListener('click', () => {
    if (!removal.reportValidity()) return;
    jobs = jobs.filter(job => job !== editing);
    for (const job of jobs) {
      if (job.link === editing.id) job.link = get('replacement').value;
    }
    commit();
  });

  function download(version) {
    const facts = {[factId]: {value: get(version).value, source: source.value}};
    if (factId === 'stock') facts.art = exampleArt;
    const work = {};
    for (const {id, text, owner, link} of jobs) {
      work[id] = {text, owner, depends: link === 'none' ? [] : [link]};
    }
    const data = JSON.stringify({facts, work}, null, 2) + '\n';
    const file = document.createElement('a');
    file.href = URL.createObjectURL(new Blob([data], {type: 'application/json'}));
    file.download = version + '.json';
    document.body.append(file);
    file.click();
    file.remove();
    setTimeout(() => URL.revokeObjectURL(file.href), 30000);
    requested.add(version);
    const other = version === 'before' ? 'after.json' : 'before.json';
    get('status').textContent = requested.size === 2 ? 'Both downloads requested. Save them in the same folder.' :
      'Requested ' + file.download + '. Download ' + other + ' for this version.';
  }

  for (const field of [source, before, after]) {
    field.addEventListener('input', () => {
      dirty = true;
      render();
    });
  }
  get('export-before').addEventListener('click', () => download('before'));
  get('export-after').addEventListener('click', () => download('after'));
  const exitNote = 'This page keeps no saved copy. Export both files if you want to keep your changes.';
  for (const button of [get('reset'), get('sample')]) {
    button.addEventListener('click', () => {
      whenDiscarded(dirty, exitNote, () => {
        load(button === get('sample'));
        source.focus();
      });
    });
  }
  window.addEventListener('beforeunload', event => {
    if (!dirty && !editDirty) return;
    event.preventDefault();
    event.returnValue = true;
  });
  get('back').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!dirty) return;
    event.preventDefault();
    whenDiscarded(dirty, exitNote, () => {
      dirty = false;
      location.assign(get('back').href);
    });
  });

  load(true);
  document.querySelector('main').hidden = false;
})();
