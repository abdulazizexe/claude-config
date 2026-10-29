# claude-config

Personal Claude Code setup: fixes and tweaks for plugins and settings.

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
