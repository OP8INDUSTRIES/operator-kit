// TITAN Personal. Only the folder chosen in this tab, never a background sync.
(() => {
  'use strict';
  const files = { profile: 'PROFILE.md', project: 'PROJECT.md', pending: 'REVIEW.md' };
  const headings = { profile: '# My preferences', project: '# This project', pending: '# Pending changes' };
  const keys = Object.keys(files); // File approvals come before clearing the suggestion.
  const maxBytes = 1024 * 1024;
  const changed = 'The folder changed. Reload it before saving.';
  const cliReview =
    'A command-line review is open. Use python3 tools/context.py approve or discard in that folder, then reload.';
  class Notice extends Error {}
  let linked = null;
  let revision = 0;
  let generation = 0;
  let busy = false;

  const available = () =>
    window.isSecureContext !== false && typeof window.showDirectoryPicker === 'function';
  function disconnect() {
    linked = null;
    generation++;
  }

  function verifyLine(s) {
    if (
      typeof s !== 'string' ||
      !s ||
      s.length > 900 ||
      s.trim() !== s ||
      /[\u0000-\u001f\u007f-\u009f\u2028\u2029\ud800-\udfff]/u.test(s)
    ) {
      throw new Notice('Use a single line of plain text, up to 900 characters, for each note.');
    }
    // A plain URL is fine. Do not interpret embedded links, images or HTML as notes.
    if (/\[[^\]]*\]\s*[([]|\[\[|^\[[^\]]+\]:|<(?:[a-z/!][^>]*|\?[^>]*)>/i.test(s)) {
      throw new Notice(
        'Please remove HTML or Markdown links from the note. You can use a plain web address.',
      );
    }
    return s;
  }

  function parse(key, raw, cli) {
    const lines = raw.replace(/^\ufeff/, '').split(/\r?\n/);
    const badFile = () =>
      new Notice(
        'Check ' +
          files[key] +
          '. Keep its original heading and one plain note per dash. Your file was left alone.',
      );
    if (lines.shift() !== headings[key]) throw badFile();
    const content = lines.filter((line) => line !== '');
    if (!content.length) {
      if (key === 'pending' && cli) throw new Notice(cliReview);
      return key === 'pending' ? null : [];
    }
    const bullet = (line) => {
      if (!line.startsWith('- ')) throw badFile();
      return verifyLine(line.slice(2));
    };
    if (key !== 'pending') return content.map(bullet);
    const match = /^Suggested for (PROFILE|PROJECT)\.md(?: on \d{4}-\d{2}-\d{2})?$/.exec(content[0]);
    if (!match || content.length !== 2) {
      throw new Notice(
        'Keep one suggestion in REVIEW.md. Use “Suggested for PROFILE.md” or “Suggested for PROJECT.md” above a single dash note.',
      );
    }
    return { target: match[1].toLowerCase(), text: bullet(content[1]), cli };
  }

  function encode(key, value, original) {
    const before = parse(key, original, false);
    let lines;
    if (key !== 'pending') {
      if (!Array.isArray(value)) throw new Notice('Check your list of notes before saving.');
      if (JSON.stringify(before) === JSON.stringify(value)) return original;
      lines = Array.from(value, (text) => '- ' + verifyLine(text));
    } else if (value === null) {
      if (!before) return original;
      lines = [];
    } else {
      if (!value || !['profile', 'project'].includes(value.target))
        throw new Notice('Choose preferences or this project.');
      if (before && before.target === value.target && before.text === value.text) return original;
      lines = ['Suggested for ' + files[value.target], '', '- ' + verifyLine(value.text)];
    }
    let text = headings[key] + '\n' + (lines.length ? '\n' + lines.join('\n') + '\n' : '');
    if (original.startsWith('\ufeff')) text = '\ufeff' + text;
    if (original.includes('\r\n')) text = text.replace(/\n/g, '\r\n');
    if (new Blob([text]).size > maxBytes)
      throw new Notice(files[key] + ' is too large. Split it into smaller files before saving.');
    return text;
  }

  async function getText(dir, key) {
    const handle = await dir.getFileHandle(files[key]);
    const file = await handle.getFile();
    if (file.size > maxBytes) throw new Notice(files[key] + ' is over 1 MB. Use a smaller copy.');
    const bytes = await file.arrayBuffer();
    try {
      return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      throw new Notice('Save ' + files[key] + ' as UTF-8 plain text and try again.');
    }
  }

  async function inspect(dir) {
    const raw = {};
    for (const key of keys) raw[key] = await getText(dir, key);
    // Check only for the CLI marker. Never read its contents.
    try {
      await dir.getFileHandle('.context-pending.json');
      raw.cli = true;
    } catch (e) {
      if (e.name !== 'NotFoundError') throw e;
      raw.cli = false;
    }
    return raw;
  }

  const same = (a, b) => a.cli === b.cli && keys.every((k) => a[k] === b[k]);
  function publish(dir, raw) {
    const snapshot = { name: dir.name };
    for (const key of keys) snapshot[key] = parse(key, raw[key], raw.cli);
    // A revision is an opaque tab-local token, never a copy of a user's text.
    if (!linked || linked.dir !== dir || !same(linked.raw, raw)) {
      linked = { dir, raw, rev: String(++revision) };
    }
    return { ...snapshot, rev: linked.rev };
  }

  async function guarded(work) {
    if (busy) throw new Notice('Wait for the current folder action to finish.');
    busy = true;
    const ticket = generation;
    const check = () => {
      if (ticket !== generation) throw new Notice('Folder disconnected. Choose it again to continue.');
    };
    try {
      return await work(check);
    } catch (e) {
      if (e instanceof Notice) throw e;
      if (e.name === 'AbortError') throw new Notice('Folder access was cancelled.');
      if (e.name === 'NotFoundError' || e.name === 'TypeMismatchError') {
        throw new Notice('Choose a copy that contains PROFILE.md, PROJECT.md and REVIEW.md.');
      }
      if (e.name === 'NoModificationAllowedError')
        throw new Notice('A file is busy. Close the other editor and reload.');
      throw new Notice(
        'Couldn’t access the notes. Choose your copy again and allow access to that folder.',
      );
    } finally {
      busy = false;
    }
  }

  function connect() {
    return guarded(async (check) => {
      if (!available())
        throw new Notice(
          'This browser can’t link folders. Copy your notes or try a supported desktop browser.',
        );
      const dir = await window.showDirectoryPicker({ mode: 'readwrite' });
      check();
      // A picker exposes the folder name, not its location on disk.
      if (dir.name.trim().toLowerCase() === 'personal context') {
        throw new Notice(
          'Copy “Personal context” outside the kit, rename the copy “My AI” and choose that folder.',
        );
      }
      const raw = await inspect(dir);
      check();
      return publish(dir, raw);
    });
  }

  function read() {
    return guarded(async (check) => {
      if (!linked) throw new Notice('Choose a folder first.');
      const dir = linked.dir;
      try {
        const raw = await inspect(dir);
        check();
        return publish(dir, raw);
      } catch (error) {
        disconnect();
        throw error;
      }
    });
  }

  async function abandon(stream) {
    try {
      await stream.abort();
    } catch {
      /* Already closed or discarded. */
    }
  }

  // Browsers commit one file on close. Pre-stage all edits and check the source
  // again before each close. Native editors do not participate in browser locks.
  async function commit(dir, original, next, check) {
    const pending = new Map();
    const expected = { ...original };
    const saved = [];
    try {
      for (const key of keys) {
        if (original[key] === next[key]) continue;
        check();
        const file = await dir.getFileHandle(files[key]);
        const stream = await file.createWritable({ mode: 'exclusive' });
        pending.set(key, stream);
        await stream.write(next[key]);
      }
      for (const [key, stream] of pending) {
        if (!same(expected, await inspect(dir))) throw new Notice(changed);
        check();
        await stream.close();
        saved.push(key);
        pending.delete(key);
        expected[key] = next[key];
      }
      if (!same(next, await inspect(dir))) throw new Notice(changed);
      check();
    } catch (error) {
      for (const stream of pending.values()) await abandon(stream);
      if (!saved.length) throw error;
      // Undo only our own writes, never replace a later edit from another tool.
      try {
        for (const key of saved.reverse()) {
          check();
          const file = await dir.getFileHandle(files[key]);
          const stream = await file.createWritable({ mode: 'exclusive' });
          try {
            await stream.write(original[key]);
            const now = await inspect(dir);
            if (now.cli || now[key] !== next[key]) throw new Notice(changed);
            check();
            await stream.close();
          } catch (failure) {
            await abandon(stream);
            throw failure;
          }
        }
      } catch {
        disconnect();
        throw new Notice(
          'Only part of the update may have been saved. Check the three notes in your folder and reconnect.',
        );
      }
      throw new Notice(
        'The update stopped. Our earlier edits were rolled back. Reload the folder before trying again.',
      );
    }
  }

  function write(previousRev, data) {
    return guarded(async (check) => {
      if (!linked) throw new Notice('Choose a folder first.');
      const { dir, raw, rev } = linked;
      if (previousRev !== rev) throw new Notice(changed);
      if (raw.cli) throw new Notice(cliReview);
      const next = { cli: false };
      for (const key of keys) next[key] = encode(key, data?.[key], raw[key]);
      let current;
      try {
        current = await inspect(dir);
      } catch (error) {
        disconnect();
        throw error;
      }
      if (!same(raw, current)) throw new Notice(changed);
      check();
      await commit(dir, raw, next, check);
      check();
      return publish(dir, next);
    });
  }

  window.FolderBridge = Object.freeze({ available, connect, read, write, disconnect });
})();
