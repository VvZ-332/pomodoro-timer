# Pomodoro Timer

A beautiful desktop Pomodoro timer built with Electron.

## Features

- **Pomodoro Cycle** — 25min work → 5min short break ×4 → 15min long break, auto-loop
- **Progress Ring** — SVG circular countdown with smooth animation
- **Color Themes** — Red (work) / Green (short break) / Blue (long break)
- **Desktop Notifications** — System notification at the end of each session
- **Sound Alert** — Triple beep via Web Audio API (no external files needed)
- **Always on Top** — Keep the timer visible above other windows
- **Keyboard Shortcuts** — `Space` start/pause, `R` reset, `S` skip
- **Frameless Window** — Custom titlebar with drag support

## Getting Started

```bash
# Install dependencies
npm install

# Start the app
npm start
```

> **Note for users in China:** Set the Electron mirror before installing:
> ```powershell
> [Environment]::SetEnvironmentVariable('ELECTRON_MIRROR', 'https://npmmirror.com/mirrors/electron/', 'Process')
> npm install
> ```

## Tech Stack

- [Electron](https://www.electronjs.org/) — Desktop framework
- Vanilla HTML/CSS/JS — No frontend framework needed
- Web Audio API — Programmatic sound generation
- SVG — Progress ring rendering

## Project Structure

```
pomodoro-timer/
├── main.js              # Electron main process
├── preload.js           # Context bridge for IPC
├── renderer/
│   ├── index.html       # Main UI
│   ├── style.css        # Styles
│   └── app.js           # Timer logic & sound
└── assets/
    └── icon.svg         # App icon
```

## License

MIT
