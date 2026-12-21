# TITAN Personal

**Switch AI without starting over.** Keep your preferences, project notes and a board of what’s next on your computer. Choose what to take into ChatGPT, Claude, Codex, Gemini or your own local model.

**Start here** · On GitHub, choose **Code → Download ZIP**. Extract the whole folder on your computer and double-click **START-HERE.html**. No terminal, OP8 account or API key required. On a phone? [Try a handoff in your browser](https://op8.ai/learn/#reply).

**Do I need a paid AI plan?** You can open the dashboard, use the board and [run a local model](docs/local-ai.md) without a subscription. Our [desktop walkthrough](https://op8.ai/learn/#agents) shows you how to give Codex or Claude Code a folder of notes. For that walkthrough, use one existing paid plan, such as ChatGPT Plus or Claude Pro. Sign in through your usual app. Your plan’s limits apply.

**Already work with agents?** [Connect a local folder](#let-an-agent-help-maintain-your-notes) or enable optional [Codex and Claude Code hooks](docs/reminders.md). If you use Ollama or LM Studio, [ask your model inside TITAN](docs/local-ai.md).

![TITAN Personal dashboard with fictional preferences, one selected project and a change waiting for review.](assets/preview.png)

[ChatGPT](https://help.openai.com/en/articles/8590148-memory-in-chatgpt) and [Claude](https://support.claude.com/en/articles/12123587-import-and-export-your-memory-from-claude) already have memory features. If your usual tool remembers what you need, you may be set. TITAN Personal is for when you want a record you can inspect, edit and take to a different tool.

## Run a project by hand

Open **Board**. Choose **New project**, give it a name and add a task. Open the task to change it. Drag it into **In progress** or choose **Move** and pick a column. Check it off when it’s done. You can reorder tasks with the arrows and undo changes in **History**.

When you want help, press **Use in chat** on a task. That starts with just that task. Add a preference or project note if it’s useful. **Share context** leaves the entire board out until you choose a task. Folder agents can’t see your board through this feature.

![A project board with editable tasks, move controls and Use in chat on each card.](assets/board.png)

## Bring something over today

1. **Use a conversation you already have.** Open **Bring in notes**. Copy the request into your current chat. It asks for a few useful preferences and project details the assistant can actually see. Paste back the lines you’re comfortable keeping. Review each one. Starting from scratch? Choose **Make it mine**.
2. **Choose the AI you’re going to.** Click **Share context**, pick the app you want to use next and read the message. Set your favourite destination in **My dashboard** if you like. Leave out anything the next tool doesn’t need. Paste the result into the new chat or attach the text file. Ask where to continue.
3. **Correct it once.** If the new AI gives too much away, you might tell it “Give me one hint and wait.” In TITAN, choose **Review → Paste a suggestion**. Type the correction or paste a line from your chat. Choose **My preferences**, then **Review first**. Leave **Add a new note** selected for a first correction, or choose the earlier instruction to replace. Click **Approve change**. A pending suggestion stays out of your handoff.
4. **Try a different project.** Choose **New project**. In **Preferences to carry**, leave the hint rule checked and uncheck anything you don’t need. The old project’s notes and tasks stay behind. Check the preview before sending it.

You can keep using the memory in each app. The next AI may still use what it already knows. Check its response. The dashboard can’t force a model to follow a note or make a provider forget something.

### Where to sign in

Use [your ChatGPT account in Codex](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan) or [your Claude subscription in Claude Code](https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-max-or-ultra-plan). Choose your subscription when the app asks how to sign in. The dashboard doesn’t connect to billing, read chat history or include API credits. Some tools, including Codex, also offer limited free access.

**Never built software?** [See where to click](https://op8.ai/learn/#agents) or open **Get started** on your dashboard. A normal chat only needs the text you copy. You can skip folder access.

## Let an agent help maintain your notes

Copy the **Personal context** folder outside this repository. Rename the copy **My AI** or give it a project name. Keep the blank kit and your own copy separate.

1. Choose **Connect folder** in the dashboard and open that copy in a supported desktop browser. If it’s empty, choose which notes to bring. Project details start unchecked. You can also edit the plain files yourself.
2. Open the same copy as the project in Codex, Claude Code or another file-aware assistant. Give access only to the folder you’ve checked. Start with this message.

```text
Read START.md and use my approved preferences and project notes. Ask where I want to pick up. When I correct something worth keeping, propose a short update in REVIEW.md. Leave my approved notes alone.
```

3. After the agent finishes, **Reload folder**. Review any change. Keep it in this project, make it a general preference, replace an earlier note or discard it. Open the same folder in your next tool. If an assistant skips the instructions, ask it to read **START.md**.

The folder uses **PROFILE.md** for shared preferences, **PROJECT.md** for one project and **REVIEW.md** for a suggested change. **AGENTS.md**, **CLAUDE.md** and **GEMINI.md** point assistants to the same instructions. These are instructions, not access controls. A folder-aware agent can read files you grant it access to, including pending notes. Check permissions and actual changes.

### Optional terminal setup

Run from the kit folder with Python 3.9 or newer. On Windows, use the Python launcher `py` if available.

```sh
python3 "Personal context/tools/context.py" init ../my-ai
cd ../my-ai
python3 tools/context.py show --project
```

From this copy, `python3 tools/context.py new ../another-project` starts a separate project with your approved preferences and blank project notes. It does not keep copies synchronized. [How to propose, approve and undo a change](docs/context.md)

[Optional project reminders](docs/reminders.md) ask supported agents to read the notes at startup and flag a pending suggestion at the end. They are off by default. They don’t read chat transcripts or approve anything for you.

## Where your work lives

- **Dashboard.** The page works offline and uses local browser storage when available. Return to the same file in the same browser. Choose **My dashboard → Save a private backup** before moving the folder, clearing browser data, changing browsers or getting an updated kit. The optional [Open local AI launcher](docs/local-ai.md) in the kit lets you ask a model inside TITAN. It opens a separate dashboard, so take a backup there too. Boards, earlier versions and pending changes are included in backups. Use **My dashboard → Open backup** to restore.
- **Connected folder.** Changes go to the selected files. Your browser notes stay separate. Use a single editor at a time. Reconnect after a refresh. Folder access depends on browser support. You can always use the text handoff.
- **AI service.** Nothing is sent automatically by the dashboard. **Ask on this computer** sends the preview and your question to your chosen local engine. Check your model app’s settings and logs. Pasting, uploading or granting file access lets the provider process that information. Keep secrets, sensitive personal information and other people’s private details out of the kit. Plain files and browser storage are readable by others with access to the device.

[Desktop setup](https://op8.ai/learn/#setup) · [Optional first app, business skills and workshop](EXERCISES.md) · [Checks](docs/setup.md#check-the-package) · [Font license](assets/OFL.txt)

## Help us improve it

If this helped you switch tools, star the repository to find it again or [tell OP8 where the handoff broke](https://github.com/OP8INDUSTRIES/operator-kit/issues). Use a fictional example. Issues are public. Never upload your notes, backups or chat history.

Made by [OP8 Industries](https://op8.ai/). [Jake Schincariol’s Instagram Agent Skill](https://github.com/Jakeschincariol/instagram-agent-skill) inspired the original way we packaged the optional skill exercises. This repository contains OP8’s own consumer tools and examples.
