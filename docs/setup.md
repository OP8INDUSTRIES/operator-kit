# Set up TITAN Personal

On your computer, open [OP8 Industries’ operator-kit repository on GitHub](https://github.com/OP8INDUSTRIES/operator-kit). Choose **Code → Download ZIP**. Extract the whole folder and double-click **START-HERE.html** to open the TITAN Personal dashboard. All the files below come from that same folder.

## Pick your starting point

- **Use a free chat.** Open **START-HERE.html**. Choose **Add preference**, type “Give me the short answer first” and click **Save preference**. Choose **Share context**, check the preview and click **Copy for chat**. Paste it into the new conversation. Your chats don’t sync automatically.
- **Organize things yourself.** Open **START-HERE.html → Board**. Choose **New project**, name it and choose **Add task**. You can edit, move, reorder and finish tasks by hand. Each project has its own board. No AI account required.
- **Let an AI app read your notes and suggest changes.** Our [folder walkthrough](../README.md#let-an-agent-help-maintain-your-notes) uses one paid plan you already have, like ChatGPT Plus for Codex or Claude Pro for Claude Code. Choose the app under **My dashboard**. Sign in through the provider’s app and use its normal plan allowance. No API key required.
- **Use an AI on your computer.** You can paste into any local chat. To ask a model directly from this dashboard, follow [the Ollama and LM Studio guide](local-ai.md). This doesn’t require a paid plan.
- **Just getting started?** Follow [our desktop walkthrough](https://op8.ai/learn/#agents) to install an app, give it a project folder and check its permissions.

## Use it with an existing chat

Open **START-HERE.html** in the extracted folder on your computer. Choose **Bring in notes** on the blank dashboard, or go to **Preferences → Bring in notes from a chat**. Click **Copy request** and paste the question into a chat you want to keep working on. It asks your current AI what it can see about your preferences and the current project. Read the response and paste back only what you’re comfortable keeping. Click **Choose what to keep**. Everything starts unchecked. Check the lines you want and click **Save selected**. If you’re starting fresh, you can use **Set up my name and first project** to add a preference and a project together.

Choose **Share context**. Read the preview and leave out individual notes. Click **Copy for chat** and paste the message into a new chat. Try switching between two tools you already use. Ask the new one to help you continue. If the old project has nothing to do with your new task, choose **New project** first and pick the preferences to carry.

To focus on one task, choose **Use in chat** on its card. The preview starts with that task alone. Add any preferences or project notes the AI needs. If you start with **Share context** instead, no tasks are selected. Choosing a task adds only that card.

A regular chat can suggest what to keep, but the dashboard cannot read your conversations or change your provider’s memory settings. To update a folder of notes from a terminal, see [the folder commands](context.md). For the optional first-app exercise, continue below.


## Start in the right folder

To build a first app, go back to the extracted folder and double-click **build-an-app.html**. Leave `assets` beside it. GitHub displays the code for an HTML file. The buttons work when you open the local file in your browser.

The guide and sample app work offline. Your AI service processes the instructions and files you share with it. Use made-up names for practice.

## First app without a terminal

1. Open the **My project** folder inside the kit you extracted. If you used Git, copy this folder outside the clone before editing. Git tracks the original `KEEP.txt`. Work in the copy.
2. Read `START.md` and `KEEP.txt`. For Mac or Windows setup, choose **No, show me how** in the guide. Open only **My project** in your AI app. Click **Copy first message** in the guide and send it in that chat. It asks the AI to build a list of people you owe a reply. Wait for the AI to finish, then check that **Replies.html** appears beside **START.md** in **My project**. If it’s missing, ask the AI what stopped it before you continue.
3. Double-click the new `My project/Replies.html`. The file named `Replies.html` beside the guide is the finished example. It has its own list.
4. Add “Send the samples” and “Confirm the room” for Sam. Mark only “Send the samples” **Replied**. In the guide, find **Give me an Undo button**. Paste that request into the same AI chat. Ask it to add an Undo button beside each completed reminder without losing the existing list. Wait for the edit to finish. Reopen the same file in the same browser and use **Undo** beside that reminder. Both should now be waiting, once each.

The browser keeps the reminders. A copy of the HTML file saves the app code. If your browser can’t save the list, test Undo in the open tab and leave the reload check marked unverified.

See the [ChatGPT desktop guide](https://learn.chatgpt.com/docs/app), [Codex access](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan), [approval options](https://learn.chatgpt.com/docs/agent-approvals-security) and [Claude Code desktop quickstart](https://code.claude.com/docs/en/desktop-quickstart). Labels can vary. If your workspace blocks local projects, use the fictional examples in DESK.html or ask your administrator about access.

## Optional project setup for all skills

For a separate practice exercise in a regular chat, try [the garage pickup test](fresh-session.md). It checks whether a new chat follows your instruction to confirm the final inspection before telling a customer their car is ready. You can skip this when building the reminder app.

The dashboard works on its own. Use this extra setup only if you want to try [the business exercises](../EXERCISES.md) in Codex or Claude Code. It gives the app eight sets of instructions called skills for tasks like checking an order, weighing a decision or drafting a reply.

From a terminal in the extracted folder, run one command. The parent directory must exist. Choose a new name outside the downloaded kit.

```sh
python3 tools/start.py codex ../my-desk
```

For Claude Code replace `codex` with `claude`. Windows users with the Python launcher can use `py`. Check Python with `python3 --version`. The tools require 3.9 or newer.

The installer copies eight skills, two checks, the sample files, guides, a blank rules file, a start page and a local Git ignore list. It does not add a startup command, install dependencies or change an existing project. Inspect the files before using them.

| Client | Example file inside the new project | Select |
| --- | --- | --- |
| [Codex](https://developers.openai.com/codex/skills/) | `.agents/skills/op8-orders/SKILL.md` | `$op8-orders` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/op8-orders/SKILL.md` | `/op8-orders` |

Open the **new folder** as the project. Start a fresh session. If a skill is missing, check that hidden folders survived extraction and that you have opened the right directory. Review your client's local project settings and organization policies. You can always open a single skill in the original `skills` folder and paste the instructions plus your example into a blank text chat. Compare the reply with the instructions you pasted. In the garage exercise a technician signs the key tag to confirm the final inspection. Check whether the assistant waits for that confirmation before inviting the customer to collect the car.

## Keep the work separate

Run a single project per business. Keep case notes separate from the small set of rules you mean to carry over. Review any proposed entry before saving it, especially its scope and end date. In a new session, ask which rule was read and which exception applies. When a decision depends on time, give the job's actual date, time and zone.

An ignore file can help keep local work out of ordinary Git adds. It cannot control what your provider, backup software, collaborators or other tools can read. Use fictional or appropriately de-identified material. Restrict connected tools in your client. The included Python checks need no account or network.

To update, create another empty project from the new kit. Read the changes and bring over only the rules you still want. You can retire an installation by closing the project and archiving that one folder after saving any work you need.

## Check the package

Run these from the original kit.

```sh
python3 -m unittest discover -s tests
python3 tools/recheck.py demo --json
python3 tools/reconcile.py demo --json
```

If you edit the skills or example data, refresh the offline guide with `python3 tools/pack.py` and run the tests again. The scenarios have specific teaching copy. Review it when changing the fixtures. The packaged demo data is a snapshot and the command-line tools read files at run time.

The optional browser checks use a temporary profile and sample notes. If you have Node, Playwright and Chromium installed, run `node tests/dashboard.cjs` and `node tests/board.cjs`. The local model tests in the Python suite use simulated responses on the loopback interface.
