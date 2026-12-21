# Ask for a reminder when you switch AI tools

If you already open the folder and ask your AI to read `START.md`, you can keep doing that. These optional reminders help when you forget. They work in local Codex and Claude Code sessions that support project hooks.

A hook is a command the app runs at a particular moment. This kit offers two.

- **When a session starts**, the app tells the assistant to read your instructions and approved notes. It asks the assistant to offer a short update when something lasting changes. The assistant still needs permission to read or edit files.
- **When a turn finishes**, the command checks whether `REVIEW.md` has anything beyond its heading. If so, it asks the app to show you a reminder. Some interfaces hide these messages. A reminder never starts another turn.

The commands ignore the conversation, send nothing over the network and leave all your notes alone. They don’t decide what to keep. The assistant itself can process the files you let it read under that provider’s settings. A local file can still be shared with a cloud AI.

## Turn them on for one folder

Use a private copy of **Personal context** outside this repository. Open a terminal **in the copy**, beside `START.md`. Read `tools/reminders.py` before enabling it. Hooks can run local code. Only trust a folder and script you recognize.

You need Python 3.9 or newer. On Windows use `py -3` in place of `python3`. For the Windows Codex commands, the Python launcher must be on your app’s path.

Choose the app you use. Run both commands if you use both apps in this folder.

```sh
python3 tools/reminders.py enable codex
python3 tools/reminders.py enable claude
```

- **Codex** creates its reminders in `.codex/hooks.json`. Open the copy as a trusted project. In the Codex terminal client, type `/hooks` to inspect both commands. Review and trust each one if it matches what you installed. Open a fresh session.
- **Claude Code** uses `.claude/settings.local.json`. Review the file and open the copy as a trusted workspace. Start a fresh session. Type `/hooks` in Claude Code’s terminal client to see the commands. Use a current release with support for command arguments in hook settings.

The installer leaves existing settings alone. If it reports a conflict, keep using your current setup and ask the assistant to read `START.md` directly. It never needs global hook settings.

## Check it with a made-up preference

Use a new copy with an empty review file. Run these commands in that copy.

```sh
python3 tools/context.py propose profile "Show a worked example before giving me the theory."
python3 tools/reminders.py status
```

Open `REVIEW.md` to see the suggestion. The status check should say a review is needed. It checks the local files only. To see whether the app runs the commands, inspect `/hooks` and start a fresh conversation in that folder. Ask “Which preferences have I approved here?” A pending suggestion should stay out of the answer. Look for the review reminder after the reply.

Discard this practice suggestion when you’re done.

```sh
python3 tools/context.py discard
```

If you want to keep it instead, use `python3 tools/context.py approve` **before** discarding it. Try a new conversation in another assistant with the same folder. Ask it to explain something new and check how it starts.

## Turn them off

Run the matching command and restart the app.

```sh
python3 tools/reminders.py disable codex
python3 tools/reminders.py disable claude
```

Disabling removes only an unchanged settings file created by this helper. It leaves your notes and the settings directory in place. Disable reminders before moving or renaming this folder or changing Python installations. The settings contain local paths. Keep them private. A new project needs its own opt-in.

Regular ChatGPT or Claude chats without folder access cannot run these commands. Paste only the text you want them to use and bring suggested changes back yourself. Built-in memory stays under each app’s own controls.

See the [Codex hook reference](https://learn.chatgpt.com/docs/hooks) and [Claude Code hook reference](https://code.claude.com/docs/en/hooks) for supported versions, trust controls and event details.
