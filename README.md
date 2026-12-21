# TITAN Personal

**Switch AI without starting over.** You’ve told ChatGPT how you like to work. Now you want to try Claude.

TITAN Personal saves your preferences and project notes on your computer. Type them in or bring them over from a conversation. Choose what to copy, then paste it into your next chat. Your chats don’t sync automatically.

**Start here** · On GitHub, choose **Code → Download ZIP**. Extract the whole folder on your computer and double-click **START-HERE.html**. No terminal, OP8 account or API key required. On a phone? [Try the phone demo](https://op8.ai/learn/#reply).

**Do I need a paid AI plan?** You can paste notes into a free chat, use the project board by hand or [run a local model](docs/local-ai.md) without a subscription. Want an AI app to suggest edits to the project notes you keep in a folder? Our optional [desktop walkthrough](https://op8.ai/learn/#agents) uses one paid plan you already have, like ChatGPT Plus for Codex or Claude Pro for Claude Code. Sign in through your usual app. Your plan’s limits apply.

**Already work with agents?** [Connect a local folder](#let-an-agent-help-maintain-your-notes) or enable optional [Codex and Claude Code hooks](docs/reminders.md). If you use Ollama or LM Studio, [ask your model inside TITAN](docs/local-ai.md).

## What are you tired of telling your AI?

1. In TITAN, choose **Add preference** and type something you often tell your AI, like “Give me the short answer first.” Click **Save preference**.
2. Choose **Share context** and pick the app you want to use. Check the preview and leave out anything the next chat doesn’t need.
3. Click **Copy for chat** and paste it above your next question. Try ChatGPT, Claude, Gemini or another AI you use.

**Have a conversation worth keeping?** Choose **Bring in notes** on the blank dashboard, or go to **Preferences → Bring in notes from a chat**. Click **Copy request** and paste it into that conversation. Read the reply and paste the useful lines back into TITAN. Click **Choose what to keep**, check each line you want and click **Save selected**.

![TITAN Personal dashboard with fictional preferences, one selected project and a change waiting for review.](assets/preview.png)

[ChatGPT](https://help.openai.com/en/articles/8590148-memory-in-chatgpt) and [Claude](https://support.claude.com/en/articles/12123587-import-and-export-your-memory-from-claude) already have memory features. If your usual tool remembers what you need, you may be set. TITAN Personal is for when you want a record you can inspect, edit and take to a different tool.

## Run a project by hand

Open **Board**. Choose **New project**, give it a name and add a task. Open the task to change it. Drag it into **In progress** or choose **Move** and pick a column. Check it off when it’s done. You can reorder tasks with the arrows and undo changes in **History**.

### Give your next AI one task

In TITAN Personal, open **Board** and choose **Use in chat** on the task you want help with. The preview starts with that task alone. Add any preferences or project notes the AI needs. Click **Copy for chat** and paste the message into the app you want to use next.

If you start with **Share context** instead, no tasks are selected. Choosing a task adds only that card. Folder agents can’t see your board through this feature.

![A project board with editable tasks, move controls and Use in chat on each card.](assets/board.png)

## Keep a correction for next time

Suppose you have a Spanish project with notes about vocabulary. Your AI tutor keeps giving you the answer. You’d prefer a hint so you can try.

1. In TITAN’s menu, choose **Review → Paste a suggestion**. Type “When I’m learning, give me one hint and wait for me to try.”
2. Choose **My preferences**, then **Review first**. Leave **Add a new note** selected or choose the earlier instruction to replace. Click **Approve change**. A pending suggestion stays out of the preview.
3. Choose **Share context** and read the preview. Click **Copy for chat** and paste it above your next Spanish question, or use **Save as text** and attach the file.

Want the same kind of help when you learn guitar? Choose **New project**, name it Guitar and keep the hint preference checked in **Preferences to carry**. You can now copy that preference into a guitar chat. Your Spanish vocabulary notes stay with the Spanish project.

You can keep using the memory in each app. The next AI may still use what it already knows. Check its response. The dashboard can’t force a model to follow a note or make a provider forget something.

## Let an agent help maintain your notes

For ordinary chats, just paste your notes into the app you already use. You can skip this section. You don’t need Codex or Claude Code to copy and paste. Use a folder when you want your AI app to read project notes and suggest edits to them.

**How to sign in for the folder walkthrough**

Use [your ChatGPT account in Codex](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan) or [your Claude subscription in Claude Code](https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-max-or-ultra-plan). Choose your subscription when the app asks how to sign in. The dashboard doesn’t connect to billing, read chat history or include API credits. Some tools, including Codex, also offer limited free access.

**Never built software?** [See where to click](https://op8.ai/learn/#agents) or open **Get started** on your dashboard. A normal chat only needs the text you copy. You can skip folder access.

1. In the TITAN Personal kit, copy the **Personal context** folder into Documents and rename your copy **My AI**. Keep your copy outside the repository. Check the files before you give an app access.
2. Double-click **START-HERE.html** in the kit. In TITAN’s menu, select the project whose notes you want to use. If you only want preferences, skip the project selection.
3. In a supported desktop browser, choose **Connect folder → Choose folder** and pick **My AI**. If its notes are blank, TITAN offers to copy your saved preferences and the current project’s notes. Project notes start unchecked. Check only what you want and click **Save selected notes**.
4. Open **My AI** as the project in Codex, Claude Code or another file-aware assistant. Give access only to the folder you’ve checked. Start with this message.

```text
Read START.md and use my approved preferences and project notes. Ask where I want to pick up. When I correct something worth keeping, propose a short update in REVIEW.md. Leave my approved notes alone.
```

After the agent finishes, choose **Reload folder** in TITAN. Review any change. Keep it in this project, make it a general preference, replace an earlier note or discard it. If an assistant skips the instructions, ask it to read **START.md**.

**Which copy do I edit?** While the folder is connected, your edits go into **My AI**. Open that same folder in your next AI app. When you come back to TITAN, reconnect **My AI** to keep working on those notes. **Exit folder** returns you to the separate notes saved in your browser. The two copies don’t sync.

The folder uses **PROFILE.md** for shared preferences, **PROJECT.md** for one project and **REVIEW.md** for a suggested change. **AGENTS.md**, **CLAUDE.md** and **GEMINI.md** point assistants to the same instructions. These files don’t restrict access. An agent can read files you grant it access to, including pending notes. Check permissions and actual changes.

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

[Desktop setup](https://op8.ai/learn/#setup) · [Checks](docs/setup.md#check-the-package) · [Font license](assets/OFL.txt)

## Optional exercises

You can switch AI tools without doing any exercises. If you want to practise with fictional examples, [build a first app, try a business task or run a workshop](EXERCISES.md).

## Help us improve it

If this helped you switch tools, star the repository to find it again or [tell OP8 where the handoff broke](https://github.com/OP8INDUSTRIES/operator-kit/issues). Use a fictional example. Issues are public. Never upload your notes, backups or chat history.

Made by [OP8 Industries](https://op8.ai/). [Jake Schincariol’s Instagram Agent Skill](https://github.com/Jakeschincariol/instagram-agent-skill) inspired how we packaged the optional business exercises. This repository contains OP8’s own consumer tools and examples.
