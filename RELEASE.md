> v2.0.1 ~ "flb install-fleetbase is back"

---
## Fixed
- `flb install-fleetbase` installs Fleetbase again. In 2.0.0 it only printed a pointer to `npx @fleetbase/installer` and exited with an error, which broke the documented install: `npm install -g @fleetbase/cli && flb install-fleetbase`.
- The wizard itself is the `@fleetbase/installer` package, now a dependency of the CLI. `flb install-fleetbase` takes the same flags (`--directory`, `--environment`, `--host`, `--app-name`, `--non-interactive`), and `npx @fleetbase/installer` still runs it without the CLI.

---
## Release
- `@fleetbase/installer` is published before `@fleetbase/cli`, to npm and to GitHub Packages, so the CLI never points at a version that is not there.

---
## Need help?
- [GitHub Discussions](https://github.com/fleetbase/fleetbase/discussions)
- [Discord](https://discord.gg/HnTqQ6zAVn)
