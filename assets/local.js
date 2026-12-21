/* Only an explicitly launched dashboard can talk to the model on this computer. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const marker = document.querySelector('meta[name="titan-local"]')?.content;
  const available = Boolean(marker && location.protocol === 'http:' && location.hostname === '127.0.0.1');
  const clients = Object.freeze([
    'ChatGPT',
    'Claude',
    'Codex',
    'Claude Code',
    'Gemini',
    'Another AI',
    'Ollama',
    'LM Studio',
  ]);
  const options = (choice) =>
    clients.map((c) => '<option' + (c === choice ? ' selected' : '') + '>' + c + '</option>').join('');
  const isLocal = (c) => c === 'Ollama' || c === 'LM Studio';
  const tip = (c) => {
    if (isLocal(c))
      return available
        ? 'Review the preview, then ask a model running on this computer below.'
        : 'Paste the preview into your local chat, or use the launcher to ask here.';
    if (c === 'Claude Code' || c === 'Codex')
      return (
        'Open ' +
        c +
        ' with your existing subscription. Paste into a new session. For files, open only your chosen project folder.'
      );
    return (
      'Copy the preview and paste it into ' +
      (c === 'Another AI' ? 'your usual chat' : c) +
      '. You stay signed in through your own app.'
    );
  };
  function guide() {
    return `<p>Choose a chat model that fits your computer and try it in your model app first.</p>
    <p><b>Ollama</b> · Start the app with an installed local model. For local-only use, turn off cloud features and restart Ollama. See <b>docs/local-ai.md</b> for instructions.</p>
    <p><b>LM Studio</b> · Turn off LM Link. Load the model on this computer, then go to Developer and start the local server. Leave local network access off.</p>
    ${available ? '<p>The launcher is running. In <b>Share context</b>, choose the app, then <b>Find models</b>.</p>' : '<p>Save a private backup first. With Python 3.9 or newer installed, open <b>Open local AI.command</b> on Mac or <b>Open local AI.bat</b> on Windows from this kit. Or run <code>python3 tools/local_ai.py</code> in the kit folder.</p><p>Leave the terminal open. This opens a separate dashboard. Use <b>My dashboard → Open backup</b> to bring your projects over. Then use <b>Share context → Find models</b> with your model app selected.</p>'}
    <p>Keep personal details out of test prompts. Your model app can keep its own logs. See <b>docs/local-ai.md</b> in the kit for setup help.</p>`;
  }
  let session = null;
  function reset() {
    session?.request?.abort();
    session = null;
  }
  async function request(s, path, payload) {
    const controller = (s.request = new AbortController());
    const timer = setTimeout(() => controller.abort(), 210000);
    try {
      const response = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Titan-Local': marker },
        body: JSON.stringify(payload),
        signal: controller.signal,
        redirect: 'error',
        mode: 'same-origin',
        // Keep the origin on local POSTs in WebKit. Nothing is referred to another site.
        referrerPolicy: 'same-origin',
        cache: 'no-store',
        credentials: 'omit',
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Check that the local model is ready.');
      return result;
    } catch (err) {
      if (err.name === 'AbortError')
        throw Error('The model took too long. Try fewer notes or a smaller model.');
      if (err.name === 'TypeError' || err.name === 'SyntaxError')
        throw Error('The launcher isn’t responding. Start it again, then reload this page.');
      throw err;
    } finally {
      clearTimeout(timer);
      if (s.request === controller) s.request = null;
    }
  }
  function update(client, context, stage) {
    const host = $('aiAction');
    if (session && session.client === client && session.host === host && session.context === context)
      return;
    const question = session?.client === client ? $('localQuestion')?.value : '';
    const models = session?.client === client ? session.models : [];
    const selection = $('localModel')?.value;
    const confirmed = session?.client === client && $('localConfirm')?.checked;
    reset();
    host.replaceChildren();
    if (!isLocal(client)) {
      const url = {
        ChatGPT: 'https://chatgpt.com/',
        Claude: 'https://claude.ai/new',
        Gemini: 'https://gemini.google.com/app',
      }[client];
      if (url) {
        const link = document.createElement('a');
        link.href = url;
        link.rel = 'noreferrer noopener';
        link.target = '_blank';
        link.className = 'chatLink';
        link.textContent = 'Open ' + client + ' in a new tab ↗';
        host.append(link);
      }
      return;
    }
    if (!available) {
      host.innerHTML =
        '<details open><summary>Ask here with a local model</summary>' + guide() + '</details>';
      return;
    }
    const lm = client === 'LM Studio';
    const s = (session = { client, context, host, models });
    const provider = lm ? 'lmstudio' : 'ollama';
    host.innerHTML = `<div class="localBox"><h3>Ask ${client} here</h3>
      ${lm ? '<label class="tick"><input id="localConfirm" type="checkbox"><span>LM Link is off and my model is loaded on this computer.</span></label>' : '<p class="caption">Choose an installed model. For local-only use, turn off Ollama cloud features first.</p>'}
      <div class="group"><button type="button" id="findModels">Find models</button></div>
      <div id="modelForm" hidden><label for="localModel">Model on this computer</label><select id="localModel"></select>
      <label for="localQuestion">What would you like to ask?</label><textarea id="localQuestion" rows="3" maxlength="4000" autocomplete="off" placeholder="Where should I pick up?"></textarea>
      <p id="localScope" class="caption">${context ? 'Only the preview and your question go to the model.' : 'No notes selected. Only your question goes to the model.'} Your model app may keep logs.</p>
      <button type="button" id="askLocal" class="primary">Ask on this computer</button></div>
      <div id="localStatus" role="status" aria-live="polite"></div>
      <div id="answerBox" hidden><h3>Model answer</h3><pre id="localAnswer"></pre>
      <p class="caption">Check the answer. It disappears when you change the context or close this window.</p>
      <label for="localDraft">A note to keep (optional)</label><textarea id="localDraft" rows="2" maxlength="900" autocomplete="off" placeholder="Write or paste the part worth keeping."></textarea>
      <button type="button" id="localReview">Review a note</button>
      <p id="draftError" role="alert"></p></div></div>`;
    const status = $('localStatus'),
      find = $('findModels'),
      model = $('localModel'),
      ask = $('askLocal');
    const consent = $('localConfirm');
    if (consent) consent.checked = Boolean(confirmed);
    $('localQuestion').value = question || '';
    const ready = () => !lm || consent.checked;
    function enable(busy = false) {
      if (consent) consent.disabled = busy;
      find.disabled = busy || !ready();
      ask.disabled = busy || !ready() || !model.value || !$('localQuestion').value.trim();
      model.disabled = busy;
      $('localQuestion').disabled = busy;
    }
    function displayModels(list, selected) {
      s.models = list;
      model.replaceChildren();
      for (const id of list) model.add(new Option(id, id));
      if (list.includes(selected)) model.value = selected;
      $('modelForm').hidden = !list.length;
      enable();
    }
    function clearAnswer() {
      $('answerBox').hidden = true;
      $('localAnswer').textContent = '';
      $('localDraft').value = '';
      $('draftError').textContent = '';
      status.textContent = '';
    }
    if (consent)
      consent.onchange = () => {
        clearAnswer();
        displayModels([]);
      };
    $('localQuestion').oninput = () => enable();
    model.onchange = () => {
      clearAnswer();
      enable();
    };
    displayModels(models, selection);
    async function run(listing) {
      if (!ready() || s !== session || s.request || (listing ? find : ask).disabled) return;
      clearAnswer();
      if (listing) displayModels([]);
      enable(true);
      status.textContent = listing ? 'Looking for available models…' : 'Waiting for your model…';
      try {
        const result = listing
          ? await request(s, '/local/models', { provider })
          : await request(s, '/local/ask', {
              provider,
              model: model.value,
              context,
              question: $('localQuestion').value.trim(),
            });
        if (s !== session || !host.isConnected || !$('panel').open) return;
        status.textContent = '';
        if (listing) {
          displayModels(result.models);
          if (!result.models.length)
            status.textContent =
              'No chat model found. ' +
              (lm
                ? 'Load a model in LM Studio and start its local server.'
                : 'Install and run a local chat model in Ollama.') +
              ' Then try again.';
        } else {
          $('localAnswer').textContent = result.answer;
          $('answerBox').hidden = false;
          if (result.answer.length <= 900) $('localDraft').value = result.answer;
          $('answerBox').scrollIntoView({ block: 'nearest' });
        }
      } catch (err) {
        if (s === session) status.textContent = err.message;
      } finally {
        if (s === session) enable();
      }
    }
    find.onclick = () => run(true);
    ask.onclick = () => run(false);
    $('localReview').onclick = () => {
      if (s !== session) return;
      const draft = $('localDraft').value.trim();
      if (!draft) {
        $('draftError').textContent = 'Choose a short note to review first.';
        return;
      }
      try {
        stage(draft);
      } catch (err) {
        $('draftError').textContent = err.message;
      }
    };
  }
  window.TitanLocal = Object.freeze({ clients, options, available, isLocal, tip, guide, reset, update });
})();
