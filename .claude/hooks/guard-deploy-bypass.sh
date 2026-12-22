#!/usr/bin/env bash
# PreToolUse(Bash): block commands that bypass scripts/deploy-native-release.sh (see AGENTS.md).
cmd=$(jq -r '.tool_input.command // empty')
if printf '%s' "$cmd" | grep -Eq '(systemctl|service)[^;&|]*\b(restart|stop|start|reload|kill|try-restart|reload-or-restart)\b[^;&|]*phoenix|(systemctl|service)[^;&|]*phoenix[^;&|]*\b(restart|stop|start|reload|kill)\b|\bln\b[^;&|]*-[a-zA-Z]*s[^;&|]*/current\b'; then
  echo "Blocked by AGENTS.md: deploy only via scripts/deploy-native-release.sh <commit> (no direct systemctl restart or manual current-symlink switch). Use /deploy." >&2
  exit 2
fi
exit 0
