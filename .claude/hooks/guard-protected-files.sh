#!/usr/bin/env bash
# PreToolUse(Write|Edit): block edits to byte-preserved (.gitattributes) and generated files.
f=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')
case "$f" in
  */packages/nlu/resources/rules-src/*|packages/nlu/resources/rules-src/*|\
  */packages/skills/resources/views/*|packages/skills/resources/views/*)
    echo "Blocked: $f is byte-preserved (.gitattributes -text -whitespace); its original bytes must not change." >&2; exit 2 ;;
  */docs/parity/evidence/*.log|docs/parity/evidence/*.log)
    echo "Blocked: $f is recorded parity evidence and must keep its original bytes." >&2; exit 2 ;;
  */scripts/robot-client/patch-ssm-wifi-check.cjs|scripts/robot-client/patch-ssm-wifi-check.cjs)
    echo "Blocked: $f is GENERATED. Edit scripts/robot-client-src/patch-ssm-wifi-check.cjs and run npm run build:robot-wifi-patcher." >&2; exit 2 ;;
esac
exit 0
