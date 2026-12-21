# OP8 Operator Kit

**Keep what you teach AI.** If you’ve ever had to tell a new chat “we don’t do it that way here,” this free kit is for you. Turn the correction into a note you can reuse. Then give the next chat a job where it has to know when the rule applies.

**Already use Codex or Claude Code?** Clone this repo, copy **My project** outside it, and open only that copy in your desktop app. [Skip to the first message](#build-your-first-app) or [install all eight skills in a new project](#install-in-a-new-project).

```sh
git clone https://github.com/OP8INDUSTRIES/operator-kit.git
```

**Never built software?** On this GitHub page, click the green **Code** button, choose **Download ZIP** and extract the folder on your computer. Double-click **START-HERE.html** and choose **No, show me how**. It walks you through installing the app and choosing what to let it do. [Read the setup guide](docs/setup.md).

**On your phone?** [Try a customer reply in any chat](docs/fresh-session.md). A customer wants to collect their car. The repair is done, but can they head over? Compare the reply before and after giving AI the garage’s rule. Then try someone who just needs a spare part.

## Build your first app

Make a little list of people you owe a reply. In your copy of **My project**, read the two notes and paste this into Codex or Claude Code.

```text
Read START.md in this folder and build my first version. Explain how I can try it.
```

Double-click the **Replies.html** it makes. Add “Send the samples” and “Confirm the room” for Sam. Mark only the first one **Replied**. Imagine you clicked it by mistake.

```text
Put an Undo button beside each reminder in Replied. It should return only that reminder to Waiting on me. Keep the list I already have. Explain how I can test the change.
```

Reopen the file in the same browser and click **Undo** beside the reminder. You should see both promises to Sam waiting, once each. Record that check in **KEEP.txt** and ask a fresh chat to check the app against it. Give the new chat just your reviewed project folder. Use made-up names.

Want to see it first? Open **Replies.html** beside **START-HERE.html**. That finished example works offline and has its own list.

![The starter guide with the quick path and optional desktop setup.](assets/preview.png)

## Already have a job in mind?

Open **DESK.html** to choose a skill, edit a fictional request and copy it into a chat. For an example, open **Business rule**, choose **Try example** and inspect the note. Save it as text. Open a new copy of the page, select the business and job, load the note, review it and tick the approval box to include it. Changing the request turns the rule off again. A new chat only gets what you give it.

Try **trace.html** to find the customer promises affected by a late delivery. You can also open the extracted kit as a project and use this example.

```text
Read skills/op8-change/SKILL.md and use it on this example.
Our paper arrives Monday instead of Friday. We have a Friday pickup promise,
a courier booking draft for pickup day, a customer note saying “meet the driver”
and a separate artwork proof. What would you reopen, in what order, and why?
What can I tell the buyer now? Draft only. Don’t contact anyone.
```

Only one draft says Friday. The pickup, courier and buyer note all depend on the paper. The artwork can stand. Monday is the paper delivery date. We still need the print slot to promise pickup.

## Install in a new project

Choose one command from the extracted folder. You need Python 3.9 or newer and your own assistant. On Windows, use `py` in place of `python3`.

**Codex**

```sh
python3 tools/start.py codex ../my-desk
```

**Claude Code**

```sh
python3 tools/start.py claude ../my-desk
```

Open the new `my-desk` folder in a fresh session, read `START.md` and try `$op8-change` in Codex or `/op8-change` in Claude Code. The installer copies the skills, tools and examples into a **new** folder. It leaves global settings alone and refuses to merge with an existing folder. Use a separate desk for each business. [Setup and troubleshooting](docs/setup.md)

## Pick the job

Each link opens the complete skill. You can also use one at a time in a text chat.

| Skill | Give it | Get back |
| --- | --- | --- |
| [op8-today](skills/op8-today/SKILL.md) | A noisy list of deadlines and updates | The decision that has to come first and the last useful time to make it |
| [op8-decide](skills/op8-decide/SKILL.md) | A question and incomplete evidence | A recommendation and the fact that would reverse it |
| [op8-orders](skills/op8-orders/SKILL.md) | Two exports or a sheet and an inbox | A list by order, holds with reasons and a packing brief |
| [op8-draft](skills/op8-draft/SKILL.md) | A customer question and the current facts | A reply with a separate check on each promise |
| [op8-check](skills/op8-check/SKILL.md) | A draft and the original sources in a fresh session | The most consequential unsupported claim and a correction |
| [op8-change](skills/op8-change/SKILL.md) | An earlier plan and a new fact | The work to reopen, in order, and what can stand |
| [op8-rule](skills/op8-rule/SKILL.md) | One correction you keep making | A proposed rule and a case where it must stop applying |
| [op8-handoff](skills/op8-handoff/SKILL.md) | A job in progress and the next person's role | A short brief with the first check, owner and stop condition |

## Two checks you can run without AI

From the kit or installed project, run either command with Python. Both read local files, use the standard library and print results.

```sh
python3 tools/reconcile.py demo
python3 tools/recheck.py demo
```

| Check | Result on the included files | Try your own |
| --- | --- | --- |
| [Compare two CSV files](docs/reconcile.md) | One clean match and seven findings. A repeated ID could be a legitimate split. | Choose an ID column and the fields that must match. |
| [Trace a change](docs/recheck.md) | Three drafts need review. One is unaffected. | Open `trace.html` or compare two JSON files. Only recorded dependencies can be traced. |

For your own files, both tools return exit code `1` when something needs attention and `2` on invalid input. A clean comparison cannot establish that the original records were right.

## Give the next session one rule

Start with a case you understand. Ask the assistant to defend a recommendation against its source. Correct it, decide whether the correction is reusable, then keep only the wording you approve in the project's `OP8-RULES.md`.

Try [the fresh-session challenge](docs/fresh-session.md). A useful rule changes the answer in one case and leaves an exception alone. For the three-agent Codex exercise, open [the workshop](workshop/README.md). It includes the researcher, builder, independent reviewer, worked handoff and seven-day practice plan.

## Help improve the kit

If the kit helped, you can star this repository to find it again. [Tell us what tripped you up](https://github.com/OP8INDUSTRIES/operator-kit/issues) or suggest a job you’d like to try. Issues are public. Use a fictional example and leave out real conversations, customer details and project files.

## What stays with you

This is an independent teaching kit from [OP8 Industries](https://op8.ai/). You can use it without an OP8 account or a connection to our systems.

The browser exercises use fictional cases and packaged results. Running a skill in a chat uses your provider, settings and usage allowance. Start with fictional data and keep records out of this repository. These instructions ask for drafts and review. Your assistant's permissions still apply. Keep sending, spending and sign-off under your control.

The idea of packaging small skills with runnable checks was inspired by [Jake Schincariol’s Instagram Agent Skill](https://github.com/Jakeschincariol/instagram-agent-skill). OP8 wrote the business exercises, skills and checks here.

[How to verify the kit](docs/setup.md#check-the-package) · [Learn with OP8](https://op8.ai/learn/) · [Archivo font license](assets/OFL.txt)
