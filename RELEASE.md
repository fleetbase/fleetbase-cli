> v2.2.0 ~ "flb init for the window UI"

---
## New

- **`flb init` scaffolds a window UI extension.** The [starter extension](https://github.com/fleetbase/starter-extension) is now a small working module for Fleetbase v0.10.0: an items list with record sheets, a settings page, permissions, a migration and a dashboard widget. `flb init` gives all of it your extension's name: the model and its table, the routes, the permission names, the settings, the translation keys and the tests. ([#36](https://github.com/fleetbase/fleetbase-cli/pull/36))

---
## Changed

- **New extensions declare compatibility with Fleetbase v0.10.0**: console `>=0.10.0 <1.0.0` and api `^2.1` (were `>=0.9.0 <1.0.0` and `^2.0`). `--console` and `--api` still set your own ranges.

---
## Upgrading

- `npm install --global @fleetbase/cli@latest`. Existing extensions are not changed.
- For an extension that has to run on Fleetbase 0.9, scaffold it with `@fleetbase/cli@2.1.0` and a copy of the starter from before the window UI (`--template <directory>`).

---
## Need help?
- [GitHub Discussions](https://github.com/fleetbase/fleetbase/discussions)
- [Discord](https://discord.gg/HnTqQ6zAVn)
