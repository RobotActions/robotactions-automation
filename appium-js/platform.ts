import { suiteName } from './ra-report';

/**
 * What a run targets. PLATFORM in .env (or the shell) picks it for
 * `npm test`; the wdio.<platform>.conf.ts files pin one each.
 *
 *   android        native app on a real Android device (features/*.feature)
 *   ios            native app on a real iOS device     (features/*.feature)
 *   web            desktop browser on a grid node       (features/web/)
 *   mobileweb      Chrome on a real Android device      (features/mobileweb/)
 *   ios-mobileweb  Safari on a real iOS device          (features/mobileweb/)
 *   androidtv      Android TV / Google TV device        (features/tv/)
 *   tvos           Apple TV                             (features/tv/)
 */
export type Platform = 'android' | 'ios' | 'web' | 'mobileweb' | 'ios-mobileweb' | 'androidtv' | 'tvos';

const PLATFORMS: readonly Platform[] = ['android', 'ios', 'web', 'mobileweb', 'ios-mobileweb', 'androidtv', 'tvos'];

export function currentPlatform(): Platform {
    const raw = (process.env.PLATFORM || 'android').toLowerCase();
    if (!(PLATFORMS as readonly string[]).includes(raw)) {
        throw new Error(`PLATFORM=${raw} is not one of: ${PLATFORMS.join(', ')}`);
    }
    return raw as Platform;
}

/** True for every platform that drives a browser rather than a native app. */
export function isBrowserPlatform(platform: Platform = currentPlatform()): boolean {
    return platform === 'web' || platform === 'mobileweb' || platform === 'ios-mobileweb';
}

/** Site the browser suites open. */
export function baseUrl(fallback = 'https://robotactions.com'): string {
    return process.env.BASE_URL || fallback;
}

/** True for the TV platforms, which are driven with remote keys, not touch. */
export function isTvPlatform(platform: Platform = currentPlatform()): boolean {
    return platform === 'androidtv' || platform === 'tvos';
}

/** Device class the grid must match. Android and Android TV share one
 *  platformName, and iPads share iOS with iPhones, so a request without it
 *  can land on a TV or a tablet. DEVICE_CLASS overrides the default. */
export function deviceClass(defaultClass: string): string {
    return process.env.DEVICE_CLASS || defaultClass;
}

/** A W3C capability set as sent to the grid. */
export type Capability = Record<string, unknown>;

/** Feature files each platform runs. Native-app features sit at the top of
 *  features/; the browser suites live in their own folders. */
export function specsFor(platform: Platform): string[] {
    if (platform === 'web') return ['./features/web/*.feature'];
    if (platform === 'mobileweb' || platform === 'ios-mobileweb') return ['./features/mobileweb/*.feature'];
    if (isTvPlatform(platform)) return ['./features/tv/*.feature'];
    return ['./features/*.feature'];
}

/**
 * Desktop window size, set by launch flag. A grid node's browser otherwise
 * opens at its small default size, so the site renders its tablet layout.
 * A flag is used rather than maximizeWindow() after launch: the first
 * in-session command can race the grid registering the session's route.
 * WINDOW_SIZE overrides the default, as "width,height".
 */
function desktopWindowOptions(browserName: string): Capability {
    const [width, height] = (process.env.WINDOW_SIZE || '1920,1080').split(',').map((n) => n.trim());
    switch (browserName.toLowerCase()) {
        case 'firefox':
            return { 'moz:firefoxOptions': { args: [`--width=${width}`, `--height=${height}`] } };
        case 'microsoftedge':
            return { 'ms:edgeOptions': { args: [`--window-size=${width},${height}`] } };
        default:
            return { 'goog:chromeOptions': { args: [`--window-size=${width},${height}`] } };
    }
}

/**
 * Capabilities for the browser platforms. The native-app capabilities stay in
 * wdio.conf.ts.
 *
 * The device browsers are requested with `appium:browserName`, not W3C
 * `browserName`: the grid's device nodes advertise only their native slot, so
 * a plain `browserName: chrome` request on a phone matches nothing and queues
 * until the client times out. Appium then opens the browser inside the
 * native session.
 */
export function browserCapability(platform: 'web' | 'mobileweb' | 'ios-mobileweb'): Capability {
    const common = { 'ra:testsuite': suiteName() };
    if (platform === 'web') {
        const browserName = process.env.BROWSER || 'chrome';
        return {
            browserName,
            ...desktopWindowOptions(browserName),
            ...common,
        };
    }
    if (platform === 'mobileweb') {
        return {
            platformName: 'Android',
            'appium:automationName': 'UiAutomator2',
            'appium:browserName': 'chrome',
            'appium:deviceClass': deviceClass('Phone'),
            'appium:newCommandTimeout': 180,
            ...common,
        };
    }
    return {
        platformName: 'iOS',
        'appium:automationName': 'XCUITest',
        'appium:browserName': 'safari',
        'appium:deviceClass': deviceClass('iPhone'),
        'appium:newCommandTimeout': 180,
        ...common,
    };
}
