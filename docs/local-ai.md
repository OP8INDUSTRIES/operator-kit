# Ask your local AI about one task

Give a model on your computer one task to work on while keeping the rest of your board private.

**Already have a local chat app?** Open **START-HERE.html** in the kit, choose **Board** and click **Use in chat** on a task. Check the preview and click **Copy for chat**. Paste it into your local chat app and ask your question. You can stop there.

To ask a model **inside TITAN Personal**, use the launcher below. You need a computer that can run your chosen model, one model app and [Python 3.9 or newer](https://www.python.org/downloads/). The launcher uses Python’s standard library. This route doesn’t use a paid plan, model credits or an API key.

## Before switching

In your current dashboard, choose **My dashboard → Save a private backup**. Keep it somewhere private. A backup contains all your projects, tasks, earlier versions and pending changes.

Keep the backup handy. The launcher opens a separate dashboard. You’ll bring your work over after it opens.

## Choose a model app

### Ollama

1. Install [Ollama](https://ollama.com/download). Start with a small chat model marked for local use. Download it and ask a short question in Ollama. If it fails to load or your computer slows to a crawl, try a smaller model before continuing.
2. For local-only operation, [disable cloud features](https://docs.ollama.com/faq#how-do-i-disable-ollama-cloud-features) and restart Ollama. In the `.ollama` folder in your home directory, set `"disable_ollama_cloud": true` in `server.json`, keeping any other settings intact. If the file is new, use `{"disable_ollama_cloud": true}`. Restart Ollama after saving. This turns off cloud models and web search for that server. Look for `Ollama cloud disabled: true` in the [Ollama logs](https://docs.ollama.com/troubleshooting). Leave the app running at its usual address, `127.0.0.1:11434`.
3. Later, choose **Find models** in TITAN. It lists compatible chat models installed on your computer. If yours is missing, check that you have a local version that can answer questions. Cloud models and models for search alone won’t appear.

### LM Studio

1. In [LM Studio](https://lmstudio.ai/), download and **load** a chat model on this computer. Try a question in LM Studio to confirm the model is ready.
2. Turn off [LM Link](https://lmstudio.ai/docs/developer/core/lmlink). When it’s on, a request to this computer can be handled by a different one.
3. In **Developer**, [start the local server](https://lmstudio.ai/docs/developer/core/server). Keep network sharing off and use the default `127.0.0.1:1234`. If your setup requires an API token, keep your settings. Use **Copy for chat** in the TITAN task preview, then paste into LM Studio’s chat.

## Open the dashboard

In the extracted kit, open **Open local AI.command** on Mac or **Open local AI.bat** on Windows. If you prefer a terminal, open one in the kit folder and run the command for your system after checking the script.

```sh
python3 tools/local_ai.py
```

On Windows with the Python launcher, use `py -3 tools\local_ai.py`. If your computer blocks the file, keep your protections in place. You can always open **START-HERE.html** directly and copy your notes by hand.

Leave the terminal window open. The launcher opens **http://127.0.0.1:8765/START-HERE.html** in your browser. Use that same browser and address when you return. If you chose a different port with `--port`, use the address printed in the terminal instead.

**Already have a backup?** In the dashboard the launcher just opened, choose **My dashboard → Open backup** and select your file. Opening it replaces what’s in that window. Save a backup of any existing work there first. Keep using this window for local AI. Changes don’t sync back to the dashboard you opened from the HTML file.

## Try it with one task

1. Open **Board**. Choose a project and press **Use in chat** on one task. You can also start from **Share context** with no task selected.
2. Choose **Ollama** or **LM Studio**. Leave out anything you don’t want to send. For LM Studio, confirm that LM Link is off and the model is loaded on this computer.
3. Click **Find models**. This checks the available models without sending your notes. Choose a model. Check the preview, type a question and choose **Ask on this computer**.
4. Read the answer carefully. Small models can miss simple details. Edit the part worth keeping, choose **Review a note** and decide where it belongs. The answer does not update your notes or move a task on its own.
5. To stop the launcher, press **Ctrl+C** in its terminal. You can close the model app separately.

Each question starts fresh. To keep a decision, write a short project note or approve a suggestion. The dashboard does not save the conversation. Your model app may log requests. Use trusted local software and check its settings before sharing anything sensitive. TITAN can’t verify where another program ultimately processes a request.

## If it doesn’t work

- **No Find models button?** Return to the browser window the launcher opened. The ordinary HTML file offers the copy-and-paste route.
- **Empty list?** Test the model in its own app. Check that the model server is running at the default address, then click **Find models** again. In LM Studio, load the model first. TITAN checks the file type for you. The supported formats are GGUF for Ollama and GGUF or MLX for LM Studio.
- **Slow or confused answer?** Try a shorter question and just one task. If you checked **Ask the AI to suggest a useful update** in the preview, uncheck it. Pick a different model if needed.
- **Blank dashboard?** Check the browser and address. Reopen your previous copy and save a private backup before switching.
- **Address already in use?** Return to the launcher you started earlier or stop that copy with **Ctrl+C**. Changing ports also changes which dashboard you see.

[OP8 setup guide](https://op8.ai/learn/#local)
