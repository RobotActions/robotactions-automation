import { currentPlatform } from '../platform';

/**
 * A TV has no touchscreen: everything goes through remote keys and the
 * element that currently holds focus. This wraps both TV platforms behind one
 * interface, so features/tv/ runs unchanged on Android TV and Apple TV.
 *
 *   Android TV  UiAutomator2 key events (KEYCODE_DPAD_*), focus from the
 *               view tree's focused flag
 *   Apple TV    XCUITest `mobile: pressButton` (the Siri Remote buttons),
 *               focus from the element tree's focused attribute
 */
export type RemoteKey = 'up' | 'down' | 'left' | 'right' | 'select' | 'back' | 'home' | 'playpause';

/** What the focused element looked like, enough to tell two of them apart. */
export interface FocusSnapshot {
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
}

export function sameFocus(a: FocusSnapshot, b: FocusSnapshot): boolean {
    return a.label === b.label && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export function describeFocus(f: FocusSnapshot): string {
    return `"${f.label}" at ${f.x},${f.y} ${f.width}x${f.height}`;
}

abstract class TvRemote {
    /** System Settings app id: package on Android TV, bundle id on tvOS. */
    abstract readonly settingsAppId: string;

    abstract press(key: RemoteKey): Promise<void>;
    abstract openApp(appId: string): Promise<void>;
    /** Opens the system Settings app. */
    abstract openSettings(): Promise<void>;
    abstract isInForeground(appId: string): Promise<boolean>;
    /** The element holding focus right now, or undefined if none does yet. */
    protected abstract focusedElement(): Promise<WebdriverIO.Element | undefined>;
    protected abstract labelOf(el: WebdriverIO.Element): Promise<string>;

    /** Leaves whatever app is open and lands on the home screen. */
    async goHome(): Promise<void> {
        await this.press('home');
    }

    async pressTimes(key: RemoteKey, times: number): Promise<void> {
        for (let i = 0; i < times; i++) await this.press(key);
    }

    /**
     * The element holding focus, waited for: right after a key press or an
     * app launch the focus engine may still be moving it.
     */
    async focus(timeout = 10000): Promise<FocusSnapshot> {
        let el: WebdriverIO.Element | undefined;
        await browser.waitUntil(async () => (el = await this.focusedElement()) !== undefined, {
            timeout,
            interval: 500,
            timeoutMsg: `No element holds focus after ${timeout} ms`,
        });
        const found = el as WebdriverIO.Element;
        const [location, size, label] = await Promise.all([found.getLocation(), found.getSize(), this.labelOf(found)]);
        return { label, x: location.x, y: location.y, width: size.width, height: size.height };
    }

    /**
     * Waits until focus has left `from`. Focus animates on both platforms,
     * so the tree can still report the old element for a moment after the
     * key press returns.
     */
    async focusMovedFrom(from: FocusSnapshot, timeout = 10000): Promise<FocusSnapshot> {
        let now = from;
        await browser.waitUntil(
            async () => {
                now = await this.focus();
                return !sameFocus(now, from);
            },
            { timeout, interval: 500, timeoutMsg: `Focus stayed on ${describeFocus(from)}` },
        );
        return now;
    }
}

const ANDROID_KEYCODES: Record<RemoteKey, number> = {
    up: 19,        // KEYCODE_DPAD_UP
    down: 20,      // KEYCODE_DPAD_DOWN
    left: 21,      // KEYCODE_DPAD_LEFT
    right: 22,     // KEYCODE_DPAD_RIGHT
    select: 23,    // KEYCODE_DPAD_CENTER
    back: 4,       // KEYCODE_BACK
    home: 3,       // KEYCODE_HOME
    playpause: 85, // KEYCODE_MEDIA_PLAY_PAUSE
};

class AndroidTvRemote extends TvRemote {
    readonly settingsAppId = 'com.android.tv.settings';

    async press(key: RemoteKey): Promise<void> {
        await driver.pressKeyCode(ANDROID_KEYCODES[key]);
    }

    async openApp(appId: string): Promise<void> {
        await driver.activateApp(appId);
    }

    async openSettings(): Promise<void> {
        // TV Settings has no launcher entry, so activateApp cannot resolve an
        // activity for it ("Unable to resolve the launchable activity"). The
        // system settings intent opens it on every Android TV build.
        await driver.execute('mobile: startActivity', { action: 'android.settings.SETTINGS' });
    }

    async isInForeground(appId: string): Promise<boolean> {
        return (await driver.getCurrentPackage()) === appId;
    }

    protected async focusedElement(): Promise<WebdriverIO.Element | undefined> {
        const el = await $('android=new UiSelector().focused(true)');
        return (await el.isExisting()) ? (el as unknown as WebdriverIO.Element) : undefined;
    }

    protected async labelOf(el: WebdriverIO.Element): Promise<string> {
        // Launcher cards often carry only a content-desc; list rows carry text.
        // A focused Settings row is a bare container whose title sits in a
        // child TextView. UiAutomator2 returns a missing attribute as "null".
        const clean = (v: string | null) => (v && v !== 'null' ? v : '');
        const [text, desc, id] = await Promise.all([
            el.getAttribute('text'),
            el.getAttribute('content-desc'),
            el.getAttribute('resource-id'),
        ]).then((vals) => vals.map(clean));
        if (text || desc) return text || desc;
        const child = el.$('.//android.widget.TextView');
        const childText = (await child.isExisting()) ? clean(await child.getText()) : '';
        return childText || id || '(unlabelled)';
    }
}

// Siri Remote button names accepted by `mobile: pressButton`. tvOS has no
// separate Back: Menu is Back, and Home leaves the app.
const TVOS_BUTTONS: Record<RemoteKey, string> = {
    up: 'up',
    down: 'down',
    left: 'left',
    right: 'right',
    select: 'select',
    back: 'menu',
    home: 'home',
    playpause: 'playpause',
};

// XCUITest `mobile: queryAppState`: 4 = running in the foreground.
const RUNNING_IN_FOREGROUND = 4;

// The tvOS home screen (the app grid).
const HOME_SCREEN_BUNDLE_ID = 'com.apple.HeadBoard';
// The system shell. It hosts the "Who's watching?" profile picker and the
// screensaver, and is reported as the active app while either is up.
const SYSTEM_SHELL_BUNDLE_ID = 'com.apple.PineBoard';

class AppleTvRemote extends TvRemote {
    readonly settingsAppId = 'com.apple.TVSettings';

    async press(key: RemoteKey): Promise<void> {
        await driver.execute('mobile: pressButton', { name: TVOS_BUTTONS[key] });
        if (key === 'home') await this.leaveToHomeScreen();
    }

    /**
     * Gets from wherever the TV is to the home screen. Home alone does not:
     *
     *   - On tvOS 27.2.1 (measured 2026-12-02) the XCUITest `home` and `menu`
     *     presses reach the TV but do not leave an open app.
     *   - The Home button can be set to open the TV app instead of the home
     *     screen (Settings > Remotes and Devices > Home Button).
     *   - Waking from the screensaver, or with several profiles, Home stops at
     *     the "Who's watching?" picker. While it is up, the D-pad moves only
     *     between profiles and app launches time out.
     *
     * So: close whatever app is in front with terminateApp, as a viewer would
     * from the app switcher, and pick the focused profile at the picker (never
     * Add Profile), until the home screen is in front.
     */
    private async leaveToHomeScreen(): Promise<void> {
        for (let attempt = 0; attempt < 5; attempt++) {
            await browser.pause(1000);
            const { bundleId } = (await driver.execute('mobile: activeAppInfo', {})) as { bundleId?: string };
            if (bundleId === HOME_SCREEN_BUNDLE_ID) return;
            if (bundleId === SYSTEM_SHELL_BUNDLE_ID) {
                await this.passProfilePicker();
            } else if (bundleId) {
                console.log(`[tv] closing ${bundleId}`);
                await driver.execute('mobile: terminateApp', { bundleId });
            }
        }
        throw new Error('Could not reach the tvOS home screen (com.apple.HeadBoard)');
    }

    /** Selects the focused profile when the profile picker is up; otherwise waits it out. */
    private async passProfilePicker(): Promise<void> {
        const addProfile = await $('~Add Profile');
        if (!(await addProfile.isDisplayed().catch(() => false))) return;
        const focused = await this.focus();
        if (focused.label === 'Add Profile') {
            await driver.execute('mobile: pressButton', { name: 'left' });
        }
        await driver.execute('mobile: pressButton', { name: 'select' });
        await addProfile.waitForDisplayed({ timeout: 5000, reverse: true }).catch(() => undefined);
    }

    async openApp(appId: string): Promise<void> {
        // activateApp on an app that is already in front hangs for 120 s on
        // tvOS 27.2.1, so skip the call when there is nothing to do.
        if (await this.isInForeground(appId)) return;
        await driver.execute('mobile: activateApp', { bundleId: appId });
    }

    async openSettings(): Promise<void> {
        await this.openApp(this.settingsAppId);
    }

    async isInForeground(appId: string): Promise<boolean> {
        return (await driver.execute('mobile: queryAppState', { bundleId: appId })) === RUNNING_IN_FOREGROUND;
    }

    protected async focusedElement(): Promise<WebdriverIO.Element | undefined> {
        // A focused cell, its focused descendants and full-screen containers
        // around them can all report focus. The smallest one with a size is
        // the element the viewer sees highlighted.
        const all = await $$('//*[@focused="true"]');
        let best: WebdriverIO.Element | undefined;
        let bestArea = Infinity;
        for (const el of all) {
            const { width, height } = await el.getSize();
            const area = width * height;
            if (area > 0 && area < bestArea) {
                best = el as unknown as WebdriverIO.Element;
                bestArea = area;
            }
        }
        return best;
    }

    protected async labelOf(el: WebdriverIO.Element): Promise<string> {
        const [label, name] = await Promise.all([el.getAttribute('label'), el.getAttribute('name')]);
        return label || name || '(unlabelled)';
    }
}

let remote: TvRemote | undefined;

/** The remote for the current PLATFORM (androidtv or tvos). */
export function tv(): TvRemote {
    if (remote) return remote;
    const platform = currentPlatform();
    if (platform === 'androidtv') remote = new AndroidTvRemote();
    else if (platform === 'tvos') remote = new AppleTvRemote();
    else throw new Error(`The TV suite runs on PLATFORM=androidtv or tvos, not ${platform}`);
    return remote;
}
