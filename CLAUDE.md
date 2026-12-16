<!-- adr-pointer:start -->
## Decisions from earlier builds

These are in `.claude/adr/`, index at `.claude/adr/README.md`.

Each one exists because a demo shipped broken and its own build reported
success at the same moment — a green suite, a clean deploy, a demo that
fails on the first click. Read the ones that apply BEFORE writing code;
they constrain the design, not the polish.

- `.claude/adr/0001-visitor-state-lives-with-the-visitor.md` — read it the demo remembers anything a visitor did: a booking, order, message, vote, draft, upload, counter, or who is signed in.

They are not optional and a passing test run does not override them: the
suite runs against one local dev server and is blind to most of what they
cover.
<!-- adr-pointer:end -->
