# What needs another review?

Run this from the project folder with Python 3.9 or newer. It uses only the standard library.

```sh
python3 tools/recheck.py demo
```

In the fictional print shop, the mill moves paper delivery from Friday to Monday. The courier booking and customer email never mention Friday. Both depend on the pickup promise.

```text
3 need review, 1 unaffected

stock -> pickup
stock -> pickup -> courier
stock -> pickup -> email
```

Check when the shop can finish printing before offering a new pickup time. Then revisit the booking and email. The artwork proof depends only on the artwork file, which stayed the same.

## Try your own job

1. Make a private folder named `my-files` beside the kit. In it, save the facts and drafts you last reviewed in a UTF-8 file called `before.json`. Use this small example or copy [the full print shop file](../examples/print-shop/before.json).

   ```json
   {
     "facts": {
       "hours": {"value": "Open until 5 pm", "source": "Store hours sign"}
     },
     "work": {
       "slot": {"text": "Offer the 4 pm pickup.", "owner": "Lee", "depends": ["hours"]},
       "reply": {"text": "Confirm the pickup time.", "owner": "Sam", "depends": ["slot"]}
     }
   }
   ```

2. Save a copy as `after.json`. Change `Open until 5 pm` to `Open until 3 pm`. Keep the drafts intact for the first comparison.
3. Run the command below. Lee should check the slot before Sam revisits the reply.

```sh
python3 tools/recheck.py ../my-files/before.json ../my-files/after.json
```

Use stable IDs beginning with a lowercase letter. The remaining characters can be lowercase letters, digits and single internal hyphens. Each ID belongs to one fact or work item and keeps its role across files.

Use exactly the fields shown. Both `facts` and `work` can be empty objects. Every text field takes a nonblank string. List each direct dependency once in `depends`. Use `[]` for independent work. Every reference must exist in its own file. To remove a fact, also update any references to it. Duplicate keys, missing references and cycles stop the comparison.

## Read the result

Changes to a value, source, draft text, owner or dependency list trigger a review of affected work. Dependency order is ignored. The report also lists additions and removals. A previous path shows a dependency that existed only in the earlier file.

| Exit | Meaning |
| --- | --- |
| 0 | The two files describe the same job, or the demo ran as expected. |
| 1 | Review the changes, even if a removal left no affected work. |
| 2 | Fix the input or command. The error goes to standard error. |

Add `--json` for a JSON object with four arrays.

| Field | Contents |
| --- | --- |
| `changes` | One entry per direct change with `id`, `kind` (`fact` or `work`), `status` (`added`, `removed` or `changed`), `before` and `after`. An absent record is `null`. |
| `review` | Current work in dependency order. Each entry has `id`, `owner`, `text`, `paths` and `previous_paths`. Each path lists IDs from a change to the affected item. A single ID means a direct edit or addition. Earlier paths absent from the current file appear in `previous_paths`. |
| `unaffected` | Current work IDs with no recorded change reaching them. |
| `unchanged_facts` | Current fact IDs with identical values and sources. |

## Limits

Recheck reads two files locally and prints to the terminal. Keep the output private if it contains sensitive details. It makes no network calls, edits or bookings. It can only trace links you supply. You still need to verify the source, dates and final wording. Keep the earlier file until you finish that review.

For very large jobs, split the files into smaller independent groups. Recheck stops if the expanded paths in either file exceed 100,000 ID occurrences.
