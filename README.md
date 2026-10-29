# claude-config

Personal Claude Code setup: fixes and tweaks for plugins and settings.

## New device setup

Plugins installed with `/plugin` and their settings live in that machine's
`~/.claude` and do not sync between devices (only the plugins synced from the
claude.ai account do). ECC is local configuration: never add it to a
project's `.claude/settings.json`, that would push it to teammates.

On each device, in Claude Code:

1. `/plugin marketplace add affaan-m/everything-claude-code`
2. `/plugin install ecc@ecc`
3. `/plugin configure ecc@ecc`, set `hook_profile` to `standard`
   (`minimal` for fewer gates; an unknown value falls back to `standard`)
4. `/reload-plugins`
5. Check the hooks: ask Claude to run `git commit --no-verify --dry-run -m x`.
   ECC must block it with `BLOCKED: --no-verify flag is not allowed`.

On Windows, if step 5 is not blocked or every hook shows
`hook_non_blocking_error`, apply the patch below:

```bash
git clone https://github.com/abdulazizexe/claude-config.git
node claude-config/ecc/patch_ecc_hooks.js --write
```

Then `/reload-plugins` and repeat step 5. On macOS/Linux the patch should not
be needed (untested); run it only if step 5 shows the same errors.

With the `standard` profile, GateGuard asks for facts before the first Bash
command and the first write of each file. Answer and retry. To turn only that
off, set `ECC_GATEGUARD=off` in the `env` of `~/.claude/settings.json`.

## Handoffs

Work-in-progress notes for continuing a session on another device; no
business figures, credentials or exports.

- [2026-10-29 smartup-service deploy + dashboard Track A](handoffs/2026-10-29-smartup.md)

## ecc/patch_ecc_hooks.js

Fixes the ECC plugin (`ecc@ecc`, affaan-m/everything-claude-code) hooks on Windows.

**Symptom:** every ECC hook fails with `hook_non_blocking_error` and

```
SyntaxError: missing ) after argument list
```

**Cause:** each hook command starts with an inline `node -e "…"` launcher. On
Windows the hook runner strips the backslashes in that command twice, so
`.replace(/\\/g,'/')` reaches Node as `.replace(/\/g,'/')` and the launcher no
longer parses. No ECC hook runs at all.

**Fix:** the script rewrites the two backslash spots, both in the WSL-only
branch of the launcher, without backslashes:

| Before | After |
|---|---|
| `/^([A-Za-z]):[\\/]/` | `/^([A-Za-z]):/` |
| `.replace(/\\/g,'/')` | `.split(String.fromCharCode(92)).join('/')` |

It checks that no backslash is left and that every launcher still parses
before it writes, and keeps the original as `hooks.json.orig`.

**When to rerun:** after every ECC plugin update, if the errors come back.

```bash
node ecc/patch_ecc_hooks.js           # dry run on every installed ECC version
node ecc/patch_ecc_hooks.js --write   # apply
```

Then run `/reload-plugins` in Claude Code.

**Check it works:** ask Claude to run `git commit --no-verify --dry-run -m test`.
ECC should block it with `BLOCKED: --no-verify flag is not allowed with git commit.`
