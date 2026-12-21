# Use an AI model that runs on your own computer

Try asking for help with a task while you’re offline. Even desktop apps can use the cloud, so first check where the model runs.

TITAN Personal is a dashboard for your tasks and notes. Get the [free kit from OP8 Industries on GitHub](https://github.com/OP8INDUSTRIES/operator-kit). Extract the folder, open **START-HERE.html** and choose **Board**. If it’s empty, choose **New project** and add a task. Use made-up details for your first test.

If you’re new to local AI, start with [LM Studio](#lm-studio). If you use Ollama, skip to the [Ollama instructions](#ollama). You only need one app. Try a made-up task until you’re sure where your model runs.

## LM Studio

Install [LM Studio](https://lmstudio.ai/). In its model search, download a small chat model and load it on this computer. Keep [LM Link](https://lmstudio.ai/docs/developer/core/lmlink) off. That feature lets another computer answer your question.

Once the model has downloaded, try a quick check. If it’s convenient to go offline, disconnect this computer from the internet and any other network. Open a fresh chat in LM Studio and ask a made-up question. If you get an answer while offline, you know it can answer on this computer.

This check can’t tell you what the app logs or sends when you reconnect. Leave sensitive details out. If you can’t confirm it works offline, stop here. Keep testing with made-up questions in LM Studio until it works. Once it answers offline, skip the Ollama section and go straight to [Copy one task](#copy-one-task).

## Ollama

Install [Ollama](https://ollama.com/download) and download a local chat model. If you’re comfortable editing a settings file, you can [turn off Ollama’s cloud models and web search](https://docs.ollama.com/faq#how-do-i-disable-ollama-cloud-features). Otherwise, use the LM Studio steps above.

On a Mac, open Finder, choose **Go → Go to Folder** and enter `~/.ollama`. On Windows, enter `%USERPROFILE%\.ollama` in the File Explorer address bar.

Open `server.json` in a plain text editor. If the file doesn’t exist, create it with this single line.

```json
{"disable_ollama_cloud": true}
```

If you already have a settings file, keep the other settings and set `disable_ollama_cloud` to `true`. If you’re unsure how to edit it, leave the file alone and use the LM Studio option.

Restart Ollama. On a Mac, use **Go to Folder** to open `~/.ollama/logs`. On Windows, enter `%LOCALAPPDATA%\Ollama` in File Explorer. Open [server.log](https://docs.ollama.com/troubleshooting) and look for `Ollama cloud disabled: true` from the latest restart. If you can’t confirm it, keep private notes out.

## Copy one task

In TITAN Personal, select **Use in chat** on the task. Read the preview and select **Copy for chat**. Paste it into the chat in your model app and ask your question. You can use this method every time.

## Optional · Ask inside TITAN Personal

If you prefer to type your question in the dashboard, use the launcher in the kit. You’ll need [Python 3.9 or newer](https://www.python.org/downloads/) and one of the model apps above. The launcher uses Python’s standard library. This route doesn’t require a paid plan, model credits or an API key.

## Before switching

In your current dashboard, choose **My dashboard → Save a private backup**. Keep it somewhere private. A backup contains all your projects, tasks, earlier versions and pending changes.

Keep the backup handy. The launcher opens a separate dashboard. You’ll bring your work over after it opens.

## Prepare the model app you chose

- **LM Studio** · Keep LM Link off and load a model on this computer. Under **Developer → Server Settings**, check whether the server [requires authentication](https://lmstudio.ai/docs/developer/core/authentication). If so, leave it on and use [Copy one task](#copy-one-task) instead. Otherwise, [start the local server](https://lmstudio.ai/docs/developer/core/server). Keep network sharing off and use the default `127.0.0.1:1234`.
- **Ollama** · Leave Ollama running at its usual address, `127.0.0.1:11434`. Test the model with a short question in Ollama. If it fails to load or your computer slows to a crawl, try a smaller model. TITAN lists compatible chat models installed on this computer. Cloud models and models for search alone won’t appear.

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
