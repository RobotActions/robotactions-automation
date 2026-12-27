# Appium + WebdriverIO + Cucumber Template

BDD test automation using WebdriverIO, Appium, and Cucumber. One project covers three kinds of run:

| Run | Target | Features |
|-----|--------|----------|
| Native app | Your app on a real Android or iOS device | `features/*.feature` |
| Mobile web | Chrome on a real Android device, Safari on a real iOS device | `features/mobileweb/` |
| Desktop web | A desktop browser on a grid node | `features/web/` |
| TV | Android TV / Google TV, or Apple TV, driven by remote keys | `features/tv/` |

The browser suites drive robotactions.com out of the box (`BASE_URL` changes the site).

> **Running this against a RobotActions grid?** You need two things from your account: the
> **grid URL** and an **auth token**. Put them in `.env` (see `.env.example`) — never in a
> committed file. Connection details, auth, reporting results back to the dashboard and a
> troubleshooting table live in
> [**docs/connecting-to-the-grid.md**](../docs/connecting-to-the-grid.md).
>
> Every run goes through a grid (or, for the device runs, a locally attached device with
> Appium running). There is no local-browser fallback.


## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure your device
cp .env.example .env
# Edit .env with your device UDID, app package / bundle ID, and Appium server address

# 3. Start an Appium server (if not using a remote grid)
npx appium

# 4. Run BDD tests (Cucumber)
npm test

# 5. Run regular Mocha tests
npm run test:regular
```

## Project Structure

```
appium-js/
├── features/                    # Cucumber feature files
│   ├── login.feature            # Native app: login and sign-up
│   ├── navigation.feature       # Native app: every tab opens its screen; Webview exposes a web context
│   ├── forms.feature            # Native app: text input, switch, dropdown, alert buttons
│   ├── swipe.feature            # Native app: carousel swipes, scroll to a hidden element
│   ├── drag.feature             # Native app: drag-and-drop puzzle
│   ├── data.feature             # Native app: in-memory vs on-disk data across an app restart
│   ├── smoke.feature            # Native: device-level smoke (@device, no app needed)
│   ├── mobileweb/               # Mobile web: robotactions.com in the device browser
│   ├── tv/                      # TV: remote navigation on Android TV and Apple TV
│   └── web/                     # Desktop web: robotactions.com in a grid browser
├── pageobjects/                 # Page object models
│   ├── Page.ts                  # Base page with mobile helpers (tap, swipe, typeText)
│   ├── DemoAppPage.ts           # Demo app helpers: tabs, alerts, scrolling, drag, restart
│   ├── LoginPage.ts             # Login / Sign up screen
│   ├── NavigationPage.ts        # Tab bar, screens, web context
│   ├── FormsPage.ts / SwipePage.ts / DragPage.ts / DataPage.ts
│   ├── RobotActionsMobileWebPage.ts  # robotactions.com on a phone
│   └── TvRemote.ts              # Remote keys and focus for Android TV and Apple TV
├── step-definitions/            # Cucumber glue code
│   ├── hooks.ts                 # Before/After hooks, app launch guard
│   ├── login.steps.ts           # Login and sign-up steps
│   ├── demo-app.steps.ts        # Navigation, Forms, Swipe, Drag, Data steps
│   ├── smoke.steps.ts           # Device smoke steps
│   ├── tv.steps.ts              # TV remote and focus steps
│   ├── robotactions-mobileweb.steps.ts
│   └── robotactions-web.steps.ts
├── test/
│   └── specs/
│       └── login.spec.ts        # Regular Mocha tests
├── platform.ts                  # PLATFORM → capabilities + feature folder
├── wdio.conf.ts                 # Primary Cucumber/BDD config (follows PLATFORM)
├── wdio.web.conf.ts             # Pinned: desktop browser
├── wdio.mobileweb.conf.ts       # Pinned: Chrome on Android
├── wdio.ios-mobileweb.conf.ts   # Pinned: Safari on iOS
├── wdio.grid-smoke.conf.ts      # Device-level grid smoke
├── wdio.mocha.conf.ts           # Secondary Mocha config (native app)
├── tsconfig.json
├── .env.example
└── package.json
```

## Configuration

All device and server settings are controlled via environment variables (set in `.env`).

| Variable        | Default              | Description                                      |
|-----------------|----------------------|--------------------------------------------------|
| `PLATFORM`      | `android`            | What `npm test` runs: `android` / `ios` (native app), `mobileweb` (Chrome on Android), `ios-mobileweb` (Safari on iOS), `web` (desktop browser), `androidtv` / `tvos` (TV remote suite) |
| `BASE_URL`      | `https://robotactions.com` | Site the desktop-web suite opens |
| `BROWSER`       | `chrome`             | Desktop browser for `web` (`chrome`, `firefox`, `MicrosoftEdge`: whatever your grid's browser nodes offer) |
| `WINDOW_SIZE`   | `1920,1080`          | Desktop browser window size for `web`, set by launch flag |
| `DEVICE_UDID`   | `emulator-5554`      | ADB serial (Android) or device UDID (iOS)        |
| `APP_PACKAGE`   | `com.example.app`    | Android app package name                         |
| `APP_ACTIVITY`  | `.MainActivity`      | Android launch activity                          |
| `BUNDLE_ID`     | `com.example.app`    | iOS app bundle ID                                |
| `APP_PATH`      | _(empty)_            | Path or URL to .apk/.ipa — auto-installs before tests |
| `GRID_HOST`     | `localhost:5555`     | Grid endpoint `host:port`. A standalone Appium server instead listens on `:4723`. |
| `AUTH_TOKEN`    | _(empty)_            | Bearer token for authenticated grid endpoints    |
| `RA_TESTSUITE`  | `appium-js`          | Test-suite label surfaced to the grid (`ra:testsuite`) |
| `TVOS_PLATFORM_NAME` | `tvOS` | `platformName` sent for `tvos`. Set `iOS` if your grid lists its Apple TV only under iOS |
| `DEVICE_CLASS`  | `Phone` (android) / `iPhone` (ios) / `TV` (androidtv) / `AppleTV` (tvos) | Narrow the grid's choice by class (`Phone`, `iPhone`, `iPad`, `TV`, `AppleTV`…). Android and Android TV/Chromecast share one Appium `platformName`, so without this a plain `android` run could land on a Chromecast. |

## Reporting results to the grid

Both `npm test` (Cucumber) and `npm run test:regular` (Mocha) report the session's
test name and pass/fail verdict back to the grid via `ra-report.ts` — see
[docs/connecting-to-the-grid.md](../docs/connecting-to-the-grid.md#reporting-passfail-back-to-the-dashboard)
for the wire contract. A worker runs every scenario/test in its spec file(s) over one
shared session, so the verdict is tracked across the whole run and reported once, at
the end, with the first failure's reason — a later pass never erases an earlier
failure. Reporting is best-effort and never fails the run.

## Commands

| Command              | Description                          |
|----------------------|--------------------------------------|
| `npm test`           | Run the Cucumber features for `PLATFORM`. For `android` / `ios` with no `APP_PACKAGE` / `BUNDLE_ID` / `APP_PATH` set, only the `@device` smoke runs; set one to include the app features |
| `npm run test:web`   | Desktop browser on a grid node, robotactions.com (`BROWSER` picks the browser) |
| `npm run test:mobileweb` | Chrome on a real Android phone, robotactions.com |
| `npm run test:mobileweb:ios` | Safari on a real iPhone, robotactions.com |
| `npm run test:androidtv` | TV remote suite on an Android TV / Google TV device |
| `npm run test:tvos` | TV remote suite on an Apple TV |
| `npm run test:regular` | Run Mocha specs in `test/specs/` (native app) |
| `npm run test:grid-smoke` | Device-level smoke across Android and iOS slots, no app needed |
| `npm run test:debug` | Run with Node inspector attached     |

The pinned `test:web` / `test:mobileweb*` scripts ignore `PLATFORM`, so they work whatever
`.env` says.

### Platforms

| `PLATFORM` | Runs on | Features | Pinned script |
|------------|---------|----------|---------------|
| `android` | Native app on a real Android phone | `features/*.feature` | `npm test` with `PLATFORM=android` |
| `ios` | Native app on a real iPhone | `features/*.feature` | `npm test` with `PLATFORM=ios` |
| `mobileweb` | Chrome on a real Android phone | `features/mobileweb/` | `npm run test:mobileweb` |
| `ios-mobileweb` | Safari on a real iPhone | `features/mobileweb/` | `npm run test:mobileweb:ios` |
| `web` | Desktop browser on a grid node (`BROWSER`) | `features/web/` | `npm run test:web` |
| `androidtv` | Android TV / Google TV (Chromecast) | `features/tv/` | `npm run test:androidtv` |
| `tvos` | Apple TV | `features/tv/` | `npm run test:tvos` |

Any variable set in the shell wins over `.env`, so a platform can be picked per run
without editing the file, e.g. `PLATFORM=ios npm test`.

### Tags

| Tag | Where | Selects |
|-----|-------|---------|
| `@smoke` | Every suite | A quick tier: one scenario per demo-app area, the whole device smoke, the mobile-web and desktop-web smoke scenarios |
| `@device` | `smoke.feature` | Device-level checks that need no app. The only tag that runs when no app is configured |
| `@login` | `login.feature` | Login and sign-up |
| `@navigation` | `navigation.feature` | Tabs and the web context |
| `@forms` | `forms.feature` | Input, switch, dropdown, buttons |
| `@swipe` | `swipe.feature` | Carousel and scrolling |
| `@drag` | `drag.feature` | Drag and drop |
| `@data` | `data.feature` | Data across app restarts |
| `@android-only` | `forms.feature` (dropdown) | Skipped on iOS by `step-definitions/hooks.ts` |
| `@ios-only` | _(none yet)_ | Skipped on Android by `step-definitions/hooks.ts` |
| `@mobileweb` | `features/mobileweb/` | The device-browser suite |
| `@sanity` | `features/mobileweb/` | The deeper mobile-web checks beyond `@smoke` |
| `@robotactions` | `features/web/` | The desktop-web suite |
| `@tv` | `features/tv/` | The TV remote suite (`androidtv`, `tvos`) |

`smoke.feature` is tagged `@smoke` as well as `@device`, so `@smoke` on a native platform
also runs the device checks. Use `'@smoke and not @device'` for the app scenarios alone.

### CLI recipes

```bash
# Native app, platform from .env
npm test

# Pick the platform for one run
PLATFORM=android npm test
PLATFORM=ios BUNDLE_ID=com.ra.rds.wdiodemoapp APP_PATH=ra-app://<library id> npm test

# One area, or several, by tag (Cucumber tag expressions: and / or / not, parentheses)
npm test -- --cucumberOpts.tagExpression='@swipe'
npm test -- --cucumberOpts.tagExpression='@forms or @drag'
npm test -- --cucumberOpts.tagExpression='@smoke and not @device'
npm test -- --cucumberOpts.tagExpression='not @android-only'

# One feature file
npm test -- --spec features/login.feature

# Pin one device (UDID from the grid's /status, see .env.example)
DEVICE_UDID=<your-iphone-udid> PLATFORM=ios npm test -- --spec features/swipe.feature

# Browsers
npm run test:web
BROWSER=firefox WINDOW_SIZE=1440,900 npm run test:web
npm run test:mobileweb -- --cucumberOpts.tagExpression='@smoke'
npm run test:mobileweb:ios -- --cucumberOpts.tagExpression='@sanity'

# TV: remote navigation on the home screen and in Settings, no app needed
npm run test:androidtv
npm run test:tvos -- --cucumberOpts.tagExpression='@smoke'

# Mocha specs, filtered by test title
npm run test:regular -- --mochaOpts.grep='login'

# Device-level smoke across Android and iOS, no app needed
npm run test:grid-smoke
```

A `tagExpression` given on the command line replaces the default filter, including the
`@device`-only filter used when no app is configured.

## VS Code

**Before the editor is useful, run `npm install` in this folder.** Node globals
(`process`, `require`) come from `@types/node`, a devDependency pinned in
`package-lock.json`. Until it is on disk TypeScript reports *"Cannot find name
'process'. Do you need to install type definitions for node?"* on every config and
step file, and the Testing view stays empty because the extensions cannot load the
run configs either.

Open this folder directly (not the repository root) so the extensions below bind to this
project's `node_modules` and configs. VS Code offers the recommended extensions on first
open — `.vscode/extensions.json` lists them:

| Extension | What it gives you |
|-----------|-------------------|
| `WebdriverIO.vscode-webdriverio` | Configs, features and scenarios in the Testing view; run/debug one scenario |
| `CucumberOpen.cucumber-official` | Step autocomplete and go-to-definition inside `.feature` files |

`webdriverio.configFilePattern` in `.vscode/settings.json` is scoped to this folder, so the
Testing view shows the configs here: the Cucumber suite (follows `PLATFORM`), the Mocha
specs, the device-level grid smoke, and one pinned config each for desktop web, Android
Chrome and iOS Safari. Environment comes from `.env` via `webdriverio.envFiles`
(`PLATFORM`, `GRID_HOST`, `AUTH_TOKEN`, slot counts); `overrideEnv` is left `false` so a
token exported in the shell still wins over the checked-out file.

A run still needs a reachable device or grid browser — the extension only replaces the command line, not
the Appium server or grid connection described below. Debugging a whole config is in
`.vscode/launch.json`; `autoAttachChildProcesses` is on, without which breakpoints in
`step-definitions/` never fire, because the local runner executes specs in worker
processes.

## Android Setup

1. Start an emulator or connect a physical device
2. Verify `adb devices` shows your device
3. Set `DEVICE_UDID` to the value shown by `adb devices`
4. Set `APP_PACKAGE` and `APP_ACTIVITY` for your target app

```env
PLATFORM=android
DEVICE_UDID=emulator-5554
APP_PACKAGE=com.mycompany.myapp
APP_ACTIVITY=.ui.activities.SplashActivity
GRID_HOST=localhost:5555
```

## TV Setup

`features/tv/` drives a TV the way a viewer does: remote keys and the element that holds
focus. A TV has no touchscreen, so taps and swipes do not apply. `pageobjects/TvRemote.ts`
maps one set of keys (`up`, `down`, `left`, `right`, `select`, `back`, `home`, `playpause`)
onto each platform:

| Platform | Keys | Focus | Settings app |
|----------|------|-------|--------------|
| `androidtv` | `pressKeyCode` (`KEYCODE_DPAD_*`, `BACK`, `HOME`) | `new UiSelector().focused(true)` | `com.android.tv.settings` |
| `tvos` | `mobile: pressButton` (`menu` stands in for `back`) | `//*[@focused="true"]` | `com.apple.TVSettings` |

The suite needs no app under test: it uses the home screen and the system Settings app.
To test your own TV app, open it with `tv().openApp('<package or bundle id>')` and reuse
the same steps.

### Environment variables

| Variable | Needed | `androidtv` | `tvos` |
|----------|--------|-------------|--------|
| `GRID_HOST` | Yes | Grid `host:port`, e.g. `grid.example.internal:5555` | same |
| `AUTH_TOKEN` | Yes, on an authenticated grid | Bearer token for the grid | same |
| `PLATFORM` | Only with `npm test` | `androidtv` | `tvos` |
| `DEVICE_CLASS` | No | Default `TV` | Default `AppleTV` |
| `DEVICE_UDID` | No | Pins one TV, e.g. `<your-android-tv-udid>` | Pins one Apple TV |
| `TVOS_PLATFORM_NAME` | No | — | Default `tvOS`. Set `iOS` if the grid lists its Apple TV only under iOS |
| `USE_PREINSTALLED_RUNNER`, `IOS_RUNNER_BUNDLE_ID`, `IOS_RUNNER_URL` | No | — | As for `ios` (see `.env.example`) |
| `RA_TESTSUITE` | No | Suite label on the dashboard, default `appium-js` | same |

`APP_PACKAGE`, `APP_ACTIVITY`, `BUNDLE_ID` and `APP_PATH` are ignored on both TV
platforms, so a `.env` set up for the phone demo app still works.

Minimal `.env` for a TV run:

```env
GRID_HOST=grid.example.internal:5555
AUTH_TOKEN=<your grid token>
# Optional: pin a device
# DEVICE_UDID=<your-android-tv-udid>
```

### CLI commands

```bash
# Whole TV suite
npm run test:androidtv
npm run test:tvos

# Same, through PLATFORM (what the npm scripts set)
PLATFORM=androidtv npm test
PLATFORM=tvos npm test

# Quick tier only (session + D-pad on the home screen)
npm run test:androidtv -- --cucumberOpts.tagExpression='@smoke'

# One scenario, by the line its "Scenario:" sits on
npm run test:tvos -- --spec features/tv/tv-remote.feature:45

# Pin one TV
DEVICE_UDID=<your-android-tv-udid> npm run test:androidtv
DEVICE_UDID=<your-apple-tv-udid> npm run test:tvos

# Keep a second grid's settings in their own file (gitignored: .env.*)
DOTENV_CONFIG_PATH=.env.box2 npm run test:tvos

# Which TV slots the grid offers (class, platform, device, udid)
curl -s -H "Authorization: Bearer $AUTH_TOKEN" http://$GRID_HOST/status \
  | jq -r '.value.nodes[].slots[].stereotype
           | select(."appium:deviceClass" == "TV" or ."appium:deviceClass" == "AppleTV")
           | "\(."appium:deviceClass") \(.platformName) \(."appium:deviceName") \(."appium:udid")"'
```

A variable set in the shell wins over the env file, so a run can override one value
without editing it. Leave `DEVICE_UDID` empty in the shell (`DEVICE_UDID= npm run …`) to
unpin a device that the env file pins.

**Home on Apple TV.** On tvOS 27.2.1 (measured 2026-12-02) the XCUITest `home` and
`menu` presses do not leave an open app, the Home button can be set to open the TV app,
and waking from the screensaver stops at the "Who's watching?" profile picker. So on
`tvos`, `home` also closes whatever app is in front with `mobile: terminateApp` and picks
the focused profile at the picker (never Add Profile), until the home screen
(`com.apple.HeadBoard`) is in front. `openApp` skips `mobile: activateApp` when the app is
already in front, because that call hangs for 120 s on the same build.

The grid must have a node whose slot advertises the TV's device class. A grid with only
phone and tablet slots answers `No nodes support the capabilities in the request`.

## iOS Setup

1. Connect a device or start a simulator
2. Ensure the iOS automation runner is built and signed for your team
3. Set `PLATFORM=ios`, `DEVICE_UDID`, and `BUNDLE_ID`

```env
PLATFORM=ios
DEVICE_UDID=00008101-001234567890001E
BUNDLE_ID=com.mycompany.myapp
GRID_HOST=localhost:5555
```

## Remote Grid

Point `GRID_HOST` at your grid and supply `AUTH_TOKEN`:

```env
GRID_HOST=my-grid.example.com:5555
AUTH_TOKEN=<your-grid-token>
```

## Selectors

Page objects use Appium accessibility IDs (`~id`) for cross-platform portability:

```typescript
get usernameInput() { return $('~username'); }
```

- **Android**: set `contentDescription` on the view
- **iOS**: set `accessibilityIdentifier` on the UIView

For platform-specific selectors, use `driver.isAndroid` / `driver.isIOS` inside the page object.

## App Install & Upload

### Demo app under test

The native-app features and `test/specs/login.spec.ts` drive the
[WebdriverIO Native Demo App](https://github.com/webdriverio/native-demo-app). The app has
no backend: any well-formed email with a password of 8+ characters logs in. No binary is
committed here.

| Feature | Covers |
|---------|--------|
| `login.feature` | Login, sign-up, and their validation messages |
| `navigation.feature` | Every tab opens its screen; the Webview tab exposes a `WEBVIEW` context |
| `forms.feature` | Typing, a switch, a dropdown, an alert from an active button, a disabled button |
| `swipe.feature` | Swiping a carousel card by card, scrolling down to a hidden element |
| `drag.feature` | Dragging one piece, and completing the nine-piece puzzle |
| `data.feature` | Terminating and relaunching the app: on-disk data survives, in-memory data does not |

Run one area with its tag, e.g. `npm test -- --cucumberOpts.tagExpression='@swipe'`;
`@smoke` picks one scenario per area. The dropdown scenario is tagged `@android-only`: in
the v2.2.0 build the dropdown does not open on iOS, so it is skipped there.

**Android**: the grid installs the published release straight from GitHub:

```env
APP_PATH=https://github.com/webdriverio/native-demo-app/releases/download/v2.2.0/android.wdio.native.app.v2.2.0.apk
APP_PACKAGE=com.wdiodemoapp
APP_ACTIVITY=.MainActivity
```

**iOS**: upstream only publishes a simulator build, so a real device needs one built from
source and signed for your devices. Build `v2.2.0` for `generic/platform=iOS` with your own
team and bundle id (on Xcode 27, raise the deployment target to 16.0), upload the `.ipa` to
your App Library, then:

```env
PLATFORM=ios
BUNDLE_ID=<the bundle id you signed>
APP_PATH=ra-app://<library id>
```

An App Library entry expires 48 hours after upload (`expiresAt` in the upload response and in
`app_list`); the signature itself lasts as long as its provisioning profile. Before a demo,
re-upload the same `.ipa` and update `APP_PATH`. Uploading under the same file name replaces the
old entry, so the old `ra-app://` id stops working.

### Auto-install via config

Set `APP_PATH` in `.env` to auto-install the app before test execution:

```env
# Local file
APP_PATH=/path/to/app-debug.apk

# Remote URL (Appium downloads it)
APP_PATH=https://builds.example.com/latest/app-debug.apk
```

### Programmatic install in tests

The base `Page` class provides app lifecycle helpers:

```typescript
import Page from '../pageobjects/Page';

const page = new Page();

// Install app from path or URL
await page.installApp('/sdcard/Download/app.apk');

// Check if installed
const installed = await page.isAppInstalled('com.example.app');

// Launch / terminate
await page.launchApp('com.example.app');
await page.terminateApp('com.example.app');

// Remove app
await page.removeApp('com.example.app');

// Push file to device (Android)
await page.pushFile('/sdcard/Download/test-data.json', base64Content);

// Pull file from device
const content = await page.pullFile('/sdcard/Download/results.json');
```
