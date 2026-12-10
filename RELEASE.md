> v2.0.2 ~ "The install wizard takes its own answers"

---
## Fixed
- `flb install-fleetbase` no longer stops with `Invalid environment "Development"` after you pick Development or Production. The wizard's lists answered with the text shown instead of the value behind it. ([fleetbase/fleetbase#806](https://github.com/fleetbase/fleetbase/issues/806))
- The same fault is fixed in the wizard's other lists: choosing an external MySQL server now asks for its details, and the mail driver and file storage choices ask for theirs and write the right driver to the configuration.

---
## Release
- `@fleetbase/installer` 0.1.1 carries the fix, and the CLI now requires it.

---
## Need help?
- [GitHub Discussions](https://github.com/fleetbase/fleetbase/discussions)
- [Discord](https://discord.gg/HnTqQ6zAVn)
