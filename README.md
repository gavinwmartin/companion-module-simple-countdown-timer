# companion-module-simple-countdown-timer

Bitfocus Companion module for [gavinwmartin/simple-countdown-timer](https://github.com/gavinwmartin/simple-countdown-timer-server).

This module connects to the countdown timer server to start, pause, reset and adjust the countdown, change the messages, custom text and logo, and load presets, with live time-remaining variables and feedbacks.

## Installing

1. Download `simple-countdown-timer-<version>.tgz` from the [Releases page](https://github.com/gavinwmartin/companion-module-simple-countdown-timer/releases).
2. In Companion 4, open the **Modules** tab and choose **Import module package**, then pick the downloaded `.tgz`.
   (Companion 3: extract the `.tgz` into a folder inside your Companion developer modules folder, set under **Settings → Advanced → Developer modules path**.)
3. Add a **Simple Countdown Timer** connection and set the host/port of the countdown server.

To upgrade, import the newer package the same way.

## Building

```bash
corepack enable
yarn install
yarn package
```

This writes `simple-countdown-timer-<version>.tgz`. Releases are built automatically by GitHub Actions: update the version in `package.json` and `companion/manifest.json`, commit, then push a tag such as `v1.2.0`.

See [HELP.md](./companion/HELP.md) and [LICENSE](./LICENSE) for usage and licensing details.
