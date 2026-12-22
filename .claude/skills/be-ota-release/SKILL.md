---
name: be-ota-release
description: Build, gate, sign and publish a robot BE (@be/be) OTA package. Use only when the user asks to build or publish a BE OTA.
disable-model-invocation: true
---

Release BE OTA version `$ARGUMENTS`.

Before doing anything, read the OTA section of `docs/RUNBOOK.md`, `docs/parity/BE-RELEASES.md`, `docs/OTA-RELEASE-SIGNING.md`, and the Robot OTA section of `AGENTS.md`. They take precedence over this skill.

1. **Base.** Build only from the complete, committed `be/` tree in `../jibo-be`. Never use an extracted parity tree, an installed robot tree, or a prior OTA payload as the base; the 11.0.2 OTA dropped 354 files that way. Never copy BE source or artifacts into Phoenix or push them to GitHub.
2. **Pack.**
   ```
   cd ../jibo-be && git status --porcelain   # must be clean
   python3 tools/pack.py be --out out/
   ```
3. **Gate.** The script pins the official archive's SHA. Ask the user where the archive is.
   ```
   cd ../phoenix
   python3 scripts/be_ota_integrity.py --official-base /path/to/jibo-be-11.0.1.tar.gz \
     --candidate ../jibo-be/out/be-<version>-jibo-io.tar --version <version>
   ```
   Compare the file counts, additions, and unresolved mains against the expected values in the runbook. **If the gate fails, stop.** Do not publish, even if SSM reports the skill as `running`.
4. **Sign.** The user keeps the private key offline. Have them run this, or run it only with a key path they give you:
   ```
   scripts/ota-release-kit.sh --manifest IN.json --data-dir DIR --out SIGNED.json \
     --key <private key> --official-base /path/to/jibo-be-11.0.1.tar.gz [--ids id1,id2]
   ```
   The kit runs the gate again, signs into a new manifest, and verifies it. It does not publish anything.
5. **Publish.** Make a reviewed catalog change with the signed rows:
   - If the entry was already offered, assign a **new update ID**. System Manager caches metadata by ID.
   - Align the exact OS and services dependencies in every filter (`""`, `fcs`, `eau`).
   - Deploy with `/deploy`.
6. **Verify on hardware**, then report the version, the gate output, the update IDs, and the hardware result to the user.
