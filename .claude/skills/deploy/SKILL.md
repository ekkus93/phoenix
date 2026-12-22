---
name: deploy
description: Deploy a Phoenix commit to the server through the guarded native-release script. Use only when the user asks to deploy.
disable-model-invocation: true
---

Deploy commit `$ARGUMENTS` (default `origin/main`) to the Phoenix server.

First read `AGENTS.md` (Server deployments) and the deployment section of `docs/DEPLOYMENT.md`. They take precedence over this skill.

1. Confirm the target commit with the user, and confirm that `npm test` passed on it.
2. On the server checkout, run:
   ```
   cd /opt/phoenix && git pull --ff-only origin main
   sudo PHOENIX_RELEASE_ROOT=/opt/phoenix/releases \
     PHOENIX_CURRENT_LINK=/opt/phoenix/current \
     PHOENIX_SERVICE=phoenix \
     scripts/deploy-native-release.sh <commit>
   ```
   - Under sudo with NVM, also set `PHOENIX_NPM_BIN=<path to production npm>`.
   - Set `PHOENIX_DEPLOY_RUNTIME_DIR` if the launcher's runtime dir is not `/var/lib/phoenix/run`.
   - Stage only (no restart, `current` unchanged): `PHOENIX_DEPLOY_NO_RESTART=1`.
3. Before restarting, the script waits for active voice transactions and OTA transfers to finish. It then needs 60 seconds with no new Hub or OTA activity, and any new activity resets that minute. It times out after about an hour, and it rolls back on its own if health checks fail. Let it run.
4. If it reports a busy server, stale or missing activity state, or a timeout, stop and tell the user. Wait, or look into the cause. **Never** force the deploy, run `systemctl restart`, switch the `current` symlink by hand, or restart from a console.
5. Report the exact commit deployed, the script's output summary, and the health check result.
