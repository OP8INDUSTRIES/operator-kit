# Operator Kit

Try one job in this folder. Use fictional data. Your assistant may send what it reads to your model provider. The two Python checks work offline. Nothing here connects you to a business account.

## Try it

Open a new project session here. In Codex select `$op8-change`. In Claude Code type `/op8-change`. Add this message.

> A mill moved its paper delivery from Friday to Monday. We drafted Friday pickup, a courier booking for pickup day and a message telling the buyer to meet the courier. The artwork is approved separately. What needs another look? Give me a draft I can use. Don’t contact anyone.

You can also run `python3 tools/recheck.py demo` to see the same dependency check on two files. If a skill is missing, open its file directly and paste the instructions above your example in a clean chat. The leading dot hides both folders in many file browsers. Use the exact path from your new project.

- Codex uses `.agents/skills/op8-change/SKILL.md`
- Claude Code uses `.claude/skills/op8-change/SKILL.md`

Replace `op8-change` with any job in the table below. On a Mac, press Command + Shift + . in Finder to see hidden folders. On Windows, choose View → Show → Hidden items in File Explorer.

## Pick a job

| I need to… | Choose |
| --- | --- |
| Decide what deserves attention first | op8-today |
| Make a call with incomplete evidence | op8-decide |
| Compare a list of orders with a second record | op8-orders |
| Write a customer update without making a new promise | op8-draft |
| Catch the weakest claim in a proposed answer | op8-check |
| Find all the work a change touches | op8-change |
| Carry one correction into next week | op8-rule |
| Pass an unfinished job to a colleague | op8-handoff |

Use a separate, blank session for an independent check. Share just the original sources, any applicable rule and the draft. For one business, put only reviewed instructions in the Approved section of OP8-RULES.md. Check that your next session actually read them. A different company starts with an empty file.

## Hand it over

For an order run, start with `op8-orders`. If policy changes, use `op8-rule` to propose a correction and `op8-handoff` to prepare the next shift. Keep the current list in a dated file. A new case needs only the approved rule and new facts, including the time and zone if the rule has an effective date. Try it again with one exception.
