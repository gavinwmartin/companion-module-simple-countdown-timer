## Simple Countdown Timer

This module connects Bitfocus Companion to the [simple-countdown-timer-server](https://github.com/gavinwmartin/simple-countdown-timer-server). Configure the host and port of the server in the module settings (defaults to `127.0.0.1` and `3000`).

The module keeps a live WebSocket connection to the server, so the time-remaining variables and feedbacks update in real time and stay in sync with every display (browser, projector or OBS browser source).

### Actions

- **Start countdown / Pause countdown / Start-pause toggle / Stop countdown / Reset countdown**
- **Add / remove time** — add or remove minutes and seconds (use negative numbers to remove). Works while running, paused or idle.
- **Set duration** — set hours/minutes/seconds and optionally reset the timer to it.
- **Count down to a time of day** — switch to "to time" mode with a target such as `10:30`.
- **Set top message / Set bottom message** — change the text above or below the timer (leave empty to hide). Companion variables are supported.
- **Set custom text** — change the text of a custom text item (numbered as on the settings page) and/or show, hide or toggle it.
- **Show / hide logo** — show, hide or toggle the logo configured on the settings page.
- **Load preset** — apply a preset saved on the settings page, by name.
- **Toggle fullscreen** — browsers only allow true fullscreen from a click on the display itself, so when triggered remotely this hides the display's top bar instead.
- **Health check** — refresh the connection and the list of presets.

### Feedbacks

- **Connected / Disconnected** to the control server
- **Timer state** — idle, running, paused, stopped or finished
- **Alert active** — the countdown has passed Alert 1 or Alert 2 (configured on the settings page)
- **Logo visible**

### Variables

- `remaining` — time remaining as `HH:MM:SS`
- `remaining_short` — time remaining as `MM:SS` (hours shown only when needed)
- `remaining_hours`, `remaining_minutes`, `remaining_seconds`, `remaining_total_seconds`
- `state` — idle, running, paused, stopped or finished
- `alert_level` — `0` (none), `1` or `2`
- `message`, `sub_message` — the current top and bottom messages
- `logo_visible`, `connected`, `last_action`, `last_message`, `supported_actions`

### Presets

Ready-made buttons for transport controls, +/- time, quick durations, logo toggle and a live **Time remaining** button that changes colour when running, paused, in an alert or finished.
