---
description: Check the Commet MCP connection, the CLI session and this project, and say what is missing
disable-model-invocation: true
disallowed-tools: mcp__plugin_commet_commet__api_*
---

Use the `commet-setup` skill, starting with its "Check what is connected" section.

Context from the person: $ARGUMENTS

Run only the read-only connection checks. In chat call only `get_current_organization`. Stop after reporting what is missing.
