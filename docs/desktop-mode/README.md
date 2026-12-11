# Desktop mode

A second look for the dashboard: a desktop with icons, folders, windows, a taskbar and a Start
menu, as on a PC, and a home screen on a phone. It is for the people in a household who use the
box like a computer rather than like a server panel.

![The desktop, Aurora look](screenshots/desktop.png)

Each account chooses for itself, in the top bar's settings: **Desktop mode** on or off. The
Classic dashboard stays the default and is not changed for an account that keeps it.

## What it has

- **Icons and folders.** Apps, links and tools as icons on a grid. Drag to arrange, drop an app
  on a folder to file it, double-click an app to open it, one click opens a folder, right-click
  for everything else. View → Auto arrange icons and Sort by work as on Windows. A stopped app
  is grey; an app with an update ready carries a blue arrow.
- **Windows.** Apps, Files, the Task Manager, the App Store, Terminal, Logs, Statistics and
  folders open in windows that move, resize,
  snap to a half of the screen, minimise to the taskbar and come back where they were left. An
  app that will not be shown in a frame opens in a tab instead, and its icon says so with a
  small arrow from then on. Each app and tool can be set to open in a window or on a tab.
- **Taskbar and Start.** One button per window, pinned apps, a clock with a calendar,
  notifications and a health light for the box. Start lists every app and tool, with search,
  and holds the account, the look and power.
- **This box.** A panel with CPU, memory, storage, network and temperatures, live.
- **Task Manager.** As on Windows: Processes (each app with its containers, the virtual machines
  and other containers, with CPU and memory, sorted and searchable, End task / Start / Restart),
  Performance (CPU, memory, storage and its disks, network, graphics cards, with graphs) and
  Details (every container and machine, its memory limit and how long it has run).
- **Managing apps.** Start, stop, restart, settings, logs, update and uninstall from an app's
  right-click menu, through the Classic dashboard's own dialogs, loaded only when used. What an
  account may do follows the existing roles: nothing new is allowed.
- **Three looks.** Aurora, Dusk and Daylight, each with its own drawn wallpaper; an own picture
  works too.
- **Phone.** A home screen with a dock and folders as sheets; a long press opens the menus.
- **On every device.** The layout is saved with the account's other settings on the box, so
  it follows the account to a new browser. Two devices never save over each other.

| | |
|---|---|
| ![The Task Manager, Dusk look](screenshots/task-manager.png) | ![The Task Manager's Performance page](screenshots/task-manager-performance.png) |
| ![Start](screenshots/start.png) | ![An app's menu: open it in a window or a tab, and manage it](screenshots/app-menu.png) |
| ![View: Auto arrange icons, as on Windows](screenshots/view-menu.png) | ![Daylight look](screenshots/daylight.png) |

<p align="center"><img src="screenshots/phone.png" alt="On a phone" width="300"></p>

## Light on the box and on the device

- The box runs nothing more: Desktop mode is part of the dashboard's files.
- The desktop's code is about 39 KB gzipped and loads only for an account that uses it. The
  Classic dashboard does not load it.
- In a browser it uses a little less memory than the Classic dashboard and does no work while
  idle.
- Blur and animation turn off by themselves on a device with 2 GB of memory or less, or one that
  asks for reduced motion or transparency, and from Start → Fewer effects on any device.

## How it fits into the dashboard

All of it lives in `src/desktop/`. The rest of the dashboard changes in a few places only:

| File | Change |
|---|---|
| `src/views/Home.vue` | shows the desktop for an account that chose it |
| `src/components/TopBar.vue` | the Desktop mode switch in the settings |
| `src/App.vue`, `src/store/` | the footer bars make way for the taskbar |
| `src/components/BrandBar.vue` | the footer on one line, so it fits under a taskbar |
| `src/router/index.js` | the desktop's saved copy is forgotten at sign-out |
| `src/assets/lang/` | English and French texts (other languages show English) |

A build can make Desktop mode the default for accounts that never chose:
`VUE_APP_DEFAULT_DASHBOARD=desktop pnpm build`.

## Trying it

```sh
pnpm install
pnpm dev:mock
```

Then sign in and turn on **Desktop mode** in the top bar's settings.

## Tests

`pnpm exec vitest run src/desktop` runs its tests; the whole suite, lint and the build pass
with it.
