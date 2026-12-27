import 'dotenv/config';
import { createResultTracker, projectPath, reportTestId, reportTestName, suiteName, testIdFor } from './ra-report';
import {
    type Capability, type Platform, baseUrl, browserCapability, currentPlatform, deviceClass,
    isBrowserPlatform, isTvPlatform, specsFor,
} from './platform';
import * as path from 'node:path';

// android | ios (native app), web (desktop browser), mobileweb (Chrome on an
// Android device) or ios-mobileweb (Safari on an iOS device). See platform.ts.
const platform: Platform = currentPlatform();

// Android and Android TV/Chromecast share one Appium platformName
// ("Android"), and the iOS fleet can hold an iPad alongside the iPhones — so
// a request with no class filter can be handed a TV or a tablet instead of a
// phone. appium:deviceClass is what the grid's slot matcher enforces (every
// slot advertises one: "Phone", "iPhone", "iPad", "TV", "AppleTV"). Default
// per-platform below; DEVICE_CLASS overrides it either way (platform.ts).

// One session per worker for the whole run of feature files it's handed —
// tracked here so the verdict survives across every scenario. See
// ra-report.ts for why this isn't reported per-scenario.
const resultTracker = createResultTracker();

// Android capability
const androidCapability = {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    // Both deviceName and udid are optional for the grid: PLATFORM alone is
    // enough and it auto-distributes to any free Android node. Pinning a
    // device therefore sends udid ONLY.
    //
    // deviceName must not be set to the UDID. The grid matches it against the
    // node's stereotype, which carries the model name (e.g. "SM-N986W"), so
    // sending the UDID there can never match and the request is refused with
    // "No nodes support the capabilities in the request" — even when the UDID
    // itself is perfectly valid.
    ...(process.env.DEVICE_UDID ? { 'appium:udid': process.env.DEVICE_UDID } : {}),
    // Only pin an app when provided — omitting it lets a session start without
    // launching one (device-level smoke), and avoids failing on a placeholder
    // package that is not installed.
    ...(process.env.APP_PACKAGE ? { 'appium:appPackage': process.env.APP_PACKAGE } : {}),
    ...(process.env.APP_ACTIVITY ? { 'appium:appActivity': process.env.APP_ACTIVITY } : {}),
    'appium:deviceClass': deviceClass('Phone'),
    'appium:noReset': true,
    // As on iOS: with noReset the UiAutomator2 driver leaves the app under
    // test running when the session ends. Terminate it explicitly; noReset
    // still keeps the app installed and its data intact.
    'appium:shouldTerminateApp': true,
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 120,
    // App install: set APP_PATH to .apk file path or URL for auto-install
    ...(process.env.APP_PATH ? { 'appium:app': process.env.APP_PATH } : {}),
    // Test-suite label surfaced to the grid as sessions.test_suite, driving
    // the dashboard's Test Suite filter + per-suite rollup. Previously only
    // read by the unrelated wdio.grid-smoke.conf.ts — every session from
    // this config (and from wdio.mocha.conf.ts, which inherits this
    // capability set) recorded testSuite: null regardless of RA_TESTSUITE.
    'ra:testsuite': suiteName(),
};

// iOS capability
const iosCapability = {
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    // As with Android: pin a device only when asked, so the grid can
    // auto-distribute to any free iOS node otherwise.
    // As with Android: udid only. deviceName is optional and matching it
    // against the UDID never succeeds.
    ...(process.env.DEVICE_UDID ? { 'appium:udid': process.env.DEVICE_UDID } : {}),
    // Only pin a bundleId when provided — omitting it lets a session start
    // without launching an app (device-level smoke), and avoids the
    // "App with bundle identifier 'com.example.app' unknown" failure.
    ...(process.env.BUNDLE_ID ? { 'appium:bundleId': process.env.BUNDLE_ID } : {}),
    'appium:deviceClass': deviceClass('iPhone'),
    'appium:noReset': true,
    // With noReset the XCUITest driver defaults shouldTerminateApp to false, so
    // the app under test stays in the foreground after the session ends and the
    // next user of the device finds it open. Ask for termination explicitly;
    // noReset still keeps the app installed and its data intact.
    'appium:shouldTerminateApp': true,
    'appium:newCommandTimeout': 120,
    'appium:wdaLaunchTimeout': 120000,
    'appium:wdaConnectionTimeout': 120000,
    // App install: set APP_PATH to .ipa/.app file path or URL for auto-install
    ...(process.env.APP_PATH ? { 'appium:app': process.env.APP_PATH } : {}),
    // iOS 17+/18+: build-at-session-start is unreliable on these devices. Set
    // USE_PREINSTALLED_RUNNER=true to use a runner already installed on the device
    // instead. Install it once beforehand.
    ...(process.env.USE_PREINSTALLED_RUNNER === 'true'
        ? {
              'appium:usePreinstalledWDA': true,
              'appium:updatedWDABundleId':
                  process.env.IOS_RUNNER_BUNDLE_ID || 'com.facebook.WebDriverAgentRunner',
          }
        : {}),
    // Optional: attach to a runner you launched yourself, so Appium neither
    // builds one nor manages its own connection.
    ...(process.env.IOS_RUNNER_URL ? { 'appium:webDriverAgentUrl': process.env.IOS_RUNNER_URL } : {}),
    // See androidCapability above for why this is here.
    'ra:testsuite': suiteName(),
};

// Android TV / Google TV (e.g. Chromecast with Google TV). Same driver as a
// phone; only the device class differs, which is what keeps a phone run off
// the TV and this run off the phones. The TV suite starts on the launcher and
// opens system Settings, so the phone app settings in .env (APP_PACKAGE,
// APP_ACTIVITY, APP_PATH) are left out: a phone APK is no use on a TV.
const { 'appium:appPackage': _appPackage, 'appium:appActivity': _appActivity, 'appium:app': _app, ...androidBase } =
    androidCapability as Capability;
const androidTvCapability = {
    ...androidBase,
    'appium:deviceClass': deviceClass('TV'),
    // A TV has no runtime-permission dialogs worth granting, and granting
    // them needs an installed app.
    'appium:autoGrantPermissions': false,
};

// Apple TV. The XCUITest driver drives tvOS when platformName is tvOS: it
// switches to the tvOS runner and to remote-button input. The grid lists the
// Apple TV in the iOS fleet, so the class filter is what selects it.
// TVOS_PLATFORM_NAME=iOS covers a grid that only matches platformName iOS.
// As on Android TV, the phone app from .env (BUNDLE_ID, APP_PATH) is dropped.
const { 'appium:bundleId': _bundleId, 'appium:app': _iosApp, ...iosBase } = iosCapability as Capability;
const tvosCapability = {
    ...iosBase,
    platformName: process.env.TVOS_PLATFORM_NAME || 'tvOS',
    'appium:deviceClass': deviceClass('AppleTV'),
};

/** Capability for a platform: the native-app ones above, or a browser one. */
export function capabilityFor(p: Platform): Capability {
    if (p === 'ios') return iosCapability;
    if (p === 'android') return androidCapability;
    if (p === 'androidtv') return androidTvCapability;
    if (p === 'tvos') return tvosCapability;
    return browserCapability(p);
}

/** Tag filter for a platform. With no app configured the native-app features
 *  (login, …) can only fail: they would drive a placeholder package. Run the
 *  device-level smoke alone until APP_PACKAGE / BUNDLE_ID / APP_PATH is set.
 *  Browser platforms need no app. A CLI --cucumberOpts.tagExpression still
 *  overrides this. */
export function tagExpressionFor(p: Platform): string {
    // The TV suite drives the home screen and the system Settings app.
    if (isBrowserPlatform(p) || isTvPlatform(p)) return '';
    return process.env.APP_PACKAGE || process.env.BUNDLE_ID || process.env.APP_PATH ? '' : '@device';
}

// GRID_HOST may include port (e.g. "localhost:5555")
const gridHost = process.env.GRID_HOST || 'localhost:5555';
const [hostname, portStr] = gridHost.split(':');
const port = parseInt(portStr || '5555', 10);

export const config = {
    runner: 'local' as const,

    specs: specsFor(platform),
    exclude: [],

    maxInstances: 1,

    capabilities: [capabilityFor(platform)],

    // Browser suites open paths relative to this (BASE_URL overrides).
    baseUrl: baseUrl(),

    // Appium server connection
    protocol: 'http' as const,
    hostname: hostname,
    port: port,
    path: '/wd/hub',
    headers: {
        ...(process.env.AUTH_TOKEN ? { Authorization: `Bearer ${process.env.AUTH_TOKEN}` } : {}),
    },

    // webdriver logs every command's RESULT at info level and only shortens
    // screenshots, so a getPageSource() call prints the whole XML tree (hundreds
    // of lines per call). Mask the XML body in logs; the value the test receives
    // is unchanged. No commas in the regex: WebdriverIO splits this string on them.
    maskingPatterns: '/RESULT (<\\?xml[\\s\\S]*)/',

    framework: 'cucumber',
    cucumberOpts: {
        require: [
            './step-definitions/**/*.ts',
        ],
        backtrace: false,
        dryRun: false,
        failFast: false,
        snippets: true,
        source: true,
        strict: false,
        tagExpression: tagExpressionFor(platform),
        // Device browsers are slower than native steps: a mobile page load
        // plus hydration can take most of a minute on an older handset.
        timeout: isBrowserPlatform(platform) ? 180000 : 60000,
        ignoreUndefinedDefinitions: false,
    },

    reporters: [
        // Spec reporter that labels devices by friendly model name (see ra-spec-reporter.mjs).
        path.join(__dirname, 'ra-spec-reporter.mjs'),
        ['junit', {
            outputDir: './test-results',
            outputFileFormat: ({ cid }: { cid: string }) => `results-${cid}.xml`,
        }],
        ['html-nice', {
            outputDir: './reports/html',
            filename: 'report.html',
            reportTitle: 'Test Report',
            showInBrowser: false,
            collapseTests: false,
        }],
    ],

    waitforTimeout: 15000,
    connectionRetryTimeout: 180000,
    connectionRetryCount: 3,

    afterStep: async function (_step: unknown, _scenario: unknown, result: { passed: boolean }) {
        if (!result.passed) {
            await browser.takeScreenshot();
        }
    },

    /**
     * Names the session after whichever scenario is currently running and
     * tags it with that scenario's test id. The id hashes the step texts as
     * well as the name: every row of a Scenario Outline shares one name, and
     * only the substituted steps tell the rows apart.
     */
    beforeScenario: async function (world: { pickle: { uri: string; name: string; steps: readonly { text: string }[] } }) {
        const { uri, name, steps } = world.pickle;
        await reportTestName(name);
        await reportTestId(testIdFor(`${projectPath(uri)}::${name}::${steps.map((s) => s.text).join('|')}`));
    },

    /** Records this scenario's outcome; the aggregate verdict reports once in `after`. */
    afterScenario: async function (_world: unknown, result: { passed: boolean; error?: unknown }) {
        resultTracker.record(!!(result && result.passed), result && result.error);
    },

    /** Reports the whole session's verdict — the one hook every framework calls. */
    after: async function () {
        await resultTracker.report();
    },
};
