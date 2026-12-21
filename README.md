# TITAN Personal

**Switch AI without starting over.** Keep a copy of how you like to work, what you’ve decided and where to pick up. Choose what to bring into ChatGPT, Claude, Codex, Gemini or any tool that accepts text.

**Start here** · On GitHub, choose **Code → Download ZIP**. Extract the whole folder on your computer and double-click **START-HERE.html**. No terminal, OP8 account or API key required. On a phone? [Try a handoff in your browser](https://op8.ai/learn/#reply).

**Already work with agents?** [Connect a local folder](#let-an-agent-help-maintain-your-notes) or jump to the optional [Codex and Claude Code hooks](docs/reminders.md).

![TITAN Personal dashboard with fictional preferences, one selected project and a change waiting for review.](assets/preview.png)

[ChatGPT](https://help.openai.com/en/articles/8590148-memory-in-chatgpt) and [Claude](https://support.claude.com/en/articles/12123587-import-and-export-your-memory-from-claude) already have memory features. If your usual tool remembers what you need, you may be set. TITAN Personal is for when you want a record you can inspect, edit and take to a different tool.

## Bring something over today

1. **Use a conversation you already have.** Open **Bring in notes**. Copy the request into your current chat. It asks for a few useful preferences and project details the assistant can actually see. Paste back the lines you’re comfortable keeping. Review each one. Starting from scratch? Choose **Make it mine**.
2. **Open a different AI.** Click **Share context** and read the exact message. Leave out anything the next tool doesn’t need. Paste the result into the new chat or attach the text file. Ask where to continue.
3. **Correct it once.** If the new AI gives too much away, you might tell it “Give me one hint and wait.” Bring that suggestion back to **Review**, replace the old instruction and approve it. A pending suggestion stays out of your handoff.
4. **Try a different project.** Choose **New project**. Carry over the teaching preference. Leave the old project’s details behind. Check the preview before sending it.

You can keep using the memory in each app. The next AI may still use what it already knows. Check its response. The dashboard can’t force a model to follow a note or make a provider forget something.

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

- **Dashboard.** The page works offline and uses local browser storage when available. Return to the same file in the same browser. Save a private backup before moving the folder, clearing browser data, changing browsers or getting an updated kit. Earlier versions and pending changes are included in backups. Use **My dashboard → Open backup** to restore.
- **Connected folder.** Changes go to the selected files. Your browser notes stay separate. Use a single editor at a time. Reconnect after a refresh. Folder access depends on browser support. You can always use the text handoff.
- **AI service.** Nothing is sent automatically by the dashboard. Pasting, uploading or granting file access lets the provider process that information. Keep secrets, sensitive personal information and other people’s private details out of the kit. Plain files and browser storage are readable by others with access to the device.

[Desktop setup](https://op8.ai/learn/#setup) · [Optional first app, business skills and workshop](EXERCISES.md) · [Checks](docs/setup.md#check-the-package) · [Font license](assets/OFL.txt)

## Help us improve it

If this helped you switch tools, star the repository to find it again or [tell OP8 where the handoff broke](https://github.com/OP8INDUSTRIES/operator-kit/issues). Use a fictional example. Issues are public. Never upload your notes, backups or chat history.

Made by [OP8 Industries](https://op8.ai/). [Jake Schincariol’s Instagram Agent Skill](https://github.com/Jakeschincariol/instagram-agent-skill) inspired the original way we packaged the optional skill exercises. This repository contains OP8’s own consumer tools and examples.
