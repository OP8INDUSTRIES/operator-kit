# The AI Industrialist • OP8 Live

## Start with one question

Extract the entire archive, then open START-HERE.html in a desktop browser. It builds prompts locally. No install, account or network is needed to read the kit. An AI run needs your own supported client and access. Usage limits and costs may apply. This is a practice exercise. It does not connect to TITAN or to any business.

1. Read the fictional workshop question. Decide what you would tell the organizer before asking a model.
2. Review the project instructions and configuration in team/. Open only that folder as a separate local project in Codex, away from other business folders. Keep the hidden .codex folder. If you understand and trust only this practice project, accept its project settings. Restart in a fresh session after a trust or file change. Do not install anything globally.
3. Check the parent session is read-only, with memory, web, apps and external tools off. Project defaults request these restrictions, but managed and parent settings can apply. A prompt cannot enforce privacy. Standard Codex model processing still uses your chosen provider. Use fictional data. If a tool, connector, prior context or custom global instruction could interfere, use a separate clean environment or the manual route.
4. Copy “Run the team” from the guide or prompts.md. Inspect the three subagent threads and each handoff. An answer with three labels alone does not demonstrate that three agents ran. If one is missing, use the manual route.
5. Keep results outside the workspace. Use example/worked-handoff.md after your own attempt. Review the decision and test the principle in a fresh business with fresh inputs.

## Save a local instruction for the next task

On your own copy of team/ for one business, edit AGENTS.md with a text editor. Append a single plain-language rule under “Approved local instructions” only after you review and accept it. Keep all working papers and past conversations outside the project. Start a new session in that project and run the standard prompt with a different question. The guide’s “Save a rule in this business” exercise has a complete test. Remove the rule when you are done. Start the new-company exercise from the untouched archive.

## Optional command line

If Codex CLI is already installed, open a terminal inside a reviewed copy of team/ and run `codex --sandbox read-only`. Confirm that the terminal is in that folder. Paste the prompt after checking your settings. Use `/subagents` to inspect the threads. No API keys belong in this folder. Some clients, administrators or project trust settings may restrict custom agents.

## Manual route

Use prompts.md or the guide’s “Separate chats” section. Start each role in a separate blank text chat with memory and tools off. Pass only the named items. Do not include the researcher's reasoning or an earlier review in the reviewer’s chat. This models the handoffs. It does not demonstrate automatic orchestration. If you have no AI access, take the three roles with two colleagues and compare against the example.

## Change one thing at a time

Use templates/business.md to choose the job. Use templates/decision.md to separate a private judgment from an approved instruction. Use templates/experiment.md to compare two reviews of the same promise. Use templates/seven-days.md to put one recurring job through a week of checks. These plain-text Markdown files work with an ordinary text editor.

## Configuration map

- team/AGENTS.md gives the coordinator its limits. See [Codex project instructions](https://developers.openai.com/codex/guides/agents-md/).
- team/.codex/config.toml requests local restrictions. Only reviewed, trusted projects should load project settings. See [Codex configuration basics](https://developers.openai.com/codex/config-basic/).
- team/.codex/agents/researcher.toml, builder.toml and reviewer.toml define the three named roles. Subagents inherit parent permissions. See [Codex subagents and custom agent format](https://developers.openai.com/codex/subagents/).
- If a role is missing, check that extraction preserved all three files, that you opened team/ itself, and that your client supports project-level custom agents. Start a new session or use the manual route. Do not weaken organization settings.

## Why these files exist

OP8’s [operating thesis](https://op8.ai/vision/) asks how a new business could inherit experience. This exercise makes one part testable. Can another team apply your judgment without receiving your first business’s records? The [event](https://op8.ai/events/the-ai-industrialist/) introduces the experiment. The kit contains no customer data, saved outcomes or automatic approval.
