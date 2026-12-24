# butam

butam checks SRT subtitle files for overlapping or broken cues: a small TypeScript CLI tool with no dependencies that exits non-zero when it finds any.

Parses SRT subtitle files and reports cues that overlap, end before they start, are out of sequence or malformed.

## Install

```sh
git clone https://github.com/gomyx/butam
cd butam
```

It needs Node.js 22.18 or newer, which runs TypeScript directly; the whole tool is `index.ts`.

## Usage

```sh
node index.ts sample.srt
```

Pass several files at once, or `-` to read standard input. From your own code:

```ts
import { readFileSync } from "node:fs";
import { check } from "./index.ts";

for (const f of check(readFileSync("sample.srt", "utf8"))) console.log(f.line, f.message);
```

## What it checks

- A cue that starts before the previous cue ends, or ends before it starts.
- A cue number that does not follow the previous one.
- A timing line that is not `HH:MM:SS,mmm --> HH:MM:SS,mmm`.

## Options

| Option | Effect |
|---|---|
| `--json` | print one JSON object per finding |
| `--quiet` | print nothing; only set the exit status |
| `--max N` | stop after N findings |

## Example

Running it on the `sample.srt` file in this repository prints:

```text
sample.srt:6: cue 2 starts 500 ms before the previous cue ends
sample.srt:9: cue 4 follows cue 2
sample.srt:10: cue 4 ends before it starts
sample.srt:14: cue 5 timing line is malformed
```

## Exit status

`0` when nothing is found, `1` when there are findings, `2` when a file cannot be read.

## Use in CI

Run `node index.ts <files>` as a build step. The job fails when butam finds overlapping or broken cues in your SRT subtitle files, and the log shows each file and line. Add `--json` if another tool reads the output.

## Design

- Findings are sorted by line, so two runs over the same input print the same report.
- Findings go to standard output and errors to standard error.
- No network access, no configuration file and no dependencies; flags only.

## FAQ

**Does it change my files?**
No. butam only reads its input and never writes to it.

**Can it check many files at once?**
Yes. Pass them all on the command line; the exit status covers the whole run.

## Background

SRT uses a comma before the milliseconds, while WebVTT uses a dot. Overlapping cues are shown stacked by some players and dropped by others. Cue numbers are meant to run 1, 2, 3 without gaps, but many players ignore them. Subtitle files edited by hand often have a cue whose end time was never updated.

## Limitations

It does not check reading speed or line length.

## License

MIT. See [LICENSE](LICENSE).
