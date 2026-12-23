---
description: Diagnose this project's Commet integration and propose a fix for each problem
argument-hint: "[symptom]"
disable-model-invocation: true
disallowed-tools: mcp__plugin_commet_commet__api_create_api_key, mcp__plugin_commet_commet__api_create_webhook_endpoint
---

Use the `commet-doctor` skill on this project.

Context from the person: $ARGUMENTS

Diagnose without changing Commet. Without project and terminal access, call only `get_current_organization` and stop after reporting the connection.
