# Did the right orders get packed?

Both sample exports total 20 units. Order `0101` calls for two units and its packing row shows five. Order `0102` has the reverse problem. The totals hide both mistakes.

Run this from your project folder with Python 3.9 or newer. It uses the standard library and reads files locally.

```sh
python3 tools/reconcile.py demo
```

You should see **1 clean match and 7 findings**. Start with `0103`. The order says `hold` and the packing export says `ready`. Check whether anyone cleared it for release. For `0104`, check whether the two packing rows represent a deliberate split.

## Check your own exports

Export the same time window from both systems as comma-separated UTF-8 CSV. Keep the original files. Choose a shared ID that occurs once in each file for each item. For multi-item orders, a shared line-item ID may work better.

Keep your exports in a separate folder named `my-files` beside the kit. Put the reference file first. Replace the filenames and column names below with yours. Match header spelling and case exactly.

```sh
python3 tools/reconcile.py ../my-files/first.csv ../my-files/second.csv --key order_id --compare qty,status
```

Read `A2  B3` as line 2 in the first file and line 3 in the second. The header starts on line 1. A quoted cell can span several lines, so the tool gives the physical line where each record starts.

| Finding | What to check |
| --- | --- |
| changed | The selected values differ. The arrow runs from A to B. |
| missing | An ID appears only in A. Check the second export's filters. |
| extra | An ID appears only in B. Check which order it belongs to. |
| ambiguous | An ID repeats. Check all listed lines before deciding how the rows relate. |
| blank key / blank value | An ID or selected cell is empty or contains only whitespace. Check the source record. |

One order can have several findings. The tool leaves repeated and blank IDs unmatched. It compares text exactly, so `007` and `7` are separate IDs, and `2.00` and `2` differ. It skips other columns. A clean result says only that the selected data agrees. Check the date range and row counts, especially with header-only files.

## Limits and automation

Both exports must fit in memory. Each needs a header with unique, nonblank names and the same number of cells on every row. Blank lines, missing columns and invalid CSV quoting can stop the run. The tool reads both CSVs and prints a report. It never writes files, contacts a service, combines quantities or approves an order. Treat the report as private if it contains real IDs or values.

Add `--json` to get the counts and full `issues` list. Each changed field lists the A value first. Exit code `0` means clean or a successful demo, `1` means review the findings, and `2` means the comparison could not run. Errors go to standard error.
