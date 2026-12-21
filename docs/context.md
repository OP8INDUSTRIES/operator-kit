# Take your preferences to a new project

You can use the kit without a terminal. Open **START-HERE.html** on your computer for the guided version. These optional commands do the same everyday jobs with local text files. They use Python 3.9 or newer. If you have the Windows Python launcher, use `py` in place of `python3`.

## Start a folder outside the kit

In a terminal in the kit folder, run these commands.

```sh
python3 "Personal context/tools/context.py" init ../my-ai
cd ../my-ai
```

This makes a new, blank **my-ai** folder beside the kit. Choose another name if that folder already exists. Use a private location, away from shared drives and code repositories. The Git ignore file helps keep these files out of version control. Anyone with folder access can still read them.

Use **my-ai** in any assistant that can open a folder. Ask it to read **START.md** first. If your assistant only takes text, try the copy-and-paste steps below.

## Teach it something useful

Imagine you’re learning guitar. You like examples before explanations. That preference can travel with you. Your current practice plan belongs to this project alone.

```sh
python3 tools/context.py propose profile "Show me an example before explaining the theory."
```

Open **REVIEW.md**. Check both the wording and where the note will go. If it looks right, run the next command yourself.

```sh
python3 tools/context.py approve
```

Try a project note the same way.

```sh
python3 tools/context.py propose project "I can play the verse. Help me practise the chorus next."
```

Read **REVIEW.md** again. If you want to keep that note, run `python3 tools/context.py approve`. To drop a pending suggestion, run `python3 tools/context.py discard`. To remove the most recent line added by this tool after approval, run `python3 tools/context.py undo`. Undo works only while the approved file is unchanged and no suggestion is waiting.

To type a note without putting its text in your shell command history, omit the quoted text. The tool will prompt you for it. Use short, plain sentences. Keep passwords, personal records and other people’s details out of these files.

## Switch assistants

For the same project, open the same folder in your next assistant. If you’re switching from a chat in one app to a chat in another, run this command.

```sh
python3 tools/context.py show --project
```

Read the result, remove anything you don’t want to share and paste the rest into the new chat. Ask “Where should I pick up?” It should know about the chorus. To share only your preferences, leave off `--project`.

The commands never contact your AI provider. Whatever you paste or allow an app to read is subject to that app’s settings. Its own memory may also affect the answer. The files give you a separate record you can inspect and edit.

## Start a different project

Suppose you want help learning to draw. Check **PROFILE.md** first. Anything in it will carry over.

```sh
python3 tools/context.py new ../drawing
cd ../drawing
python3 tools/context.py show --project
```

Look for your preference about examples. The guitar lesson should be absent. The new folder has a separate copy of **PROFILE.md** and blank **PROJECT.md** and **REVIEW.md** files. It also has the same setup instructions and tools. Keep **START.md**, the assistant instruction files and the tools free of project details. Any edits you make to those templates travel with them.

Changes to one copy won’t silently change another. For the same project, continue using one folder. For a different project, run `new` from the folder with your latest preferences. [Optional session reminders](reminders.md) are enabled separately for each folder.

## Keep the files easy to review

- **PROFILE.md** and **PROJECT.md** use their original headings and one line per note, beginning with a dash and a space. You can edit them yourself to replace outdated instructions. Use plain text without embedded links or HTML.
- A suggestion written directly by an assistant in **REVIEW.md** is a manual review. Open the guided version to accept or discard it. You can also edit the appropriate file by hand, then leave only `# Pending changes` in **REVIEW.md**.
- A suggestion staged by `propose` needs this tool’s `approve` or `discard`. The hidden `.context-pending.json` and `.context-undo.json` files store checks for later edits. Keep them private. They contain no extra copy of the notes.
- If the destination changed before approval, read the latest wording and discard the old proposal before trying again. If **REVIEW.md** itself changed, review both files manually. After saving the wording you want, clear **REVIEW.md** back to its heading and remove only the stale `.context-pending.json` in that folder.
- Work in one editor at a time. Reload the browser guide after a command changes a file. If a command was interrupted and left `.context-writing`, check your notes first and remove that empty marker only after confirming that no other command is running.
