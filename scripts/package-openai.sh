#!/usr/bin/env bash
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
revision=$(git rev-parse HEAD)
version=$(git show "$revision:plugin.json" | jq -er '.version')
package=$(mktemp -d)
archive="$package/commet-$version.zip"

git archive --format=zip -o "$archive" "$revision" plugin.json skills assets LICENSE
git show "$revision:mcp.json" | jq -e '
  .mcpServers.commet.extensions["com.openai"].auth = {
    type: "oauth",
    authorizationUrl: "https://commet.co/api/auth/oauth2/authorize",
    tokenUrl: "https://commet.co/api/auth/oauth2/token",
    registrationUrl: "https://commet.co/api/auth/oauth2/register",
    client: {mode: "dcr"},
    baseScopes: ["mcp:v2"]
  }
' > "$package/mcp.json"
(cd "$package" && zip -qX "$archive" mcp.json)
printf '%s\n' "$archive"
