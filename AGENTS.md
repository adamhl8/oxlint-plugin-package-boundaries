# AGENTS.md

## Rule options

- oxlint checks a JS plugin rule's options against `meta.schema` with AJV when it loads the config, before it lints any file, and fills in `meta.defaultOptions`. A rule with no `meta.schema` refuses any option.
- Put every check the schema can express in the schema, and accept AJV's wording for those errors. Check by hand only what it can't express clearly, like `no-index-imports` requiring each `allow` entry to be an index module.
- `context.options` is typed as plain JSON, so a rule casts its first element to its options interface once, with the schema as the reason.
