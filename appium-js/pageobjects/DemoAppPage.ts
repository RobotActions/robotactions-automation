import Page from './Page';

/**
 * Shared helpers for the screens of the WebdriverIO Native Demo App
 * (https://github.com/webdriverio/native-demo-app, v2.2.0).
 *
 * The app tags its elements with `testProperties(id)`: contentDescription on
 * Android, accessibilityIdentifier on iOS. Both are reached with `~id`.
 * Text without an id (alerts, carousel titles, readout captions) is matched
 * with `byText`.
 */
export default class DemoAppPage extends Page {
    /** Bottom tab bar entries, by their accessibility label. */
    tab(name: 'Home' | 'Webview' | 'Login' | 'Forms' | 'Swipe' | 'Drag' | 'Menu') {
        return $(`~${name}`);
    }

    get appId(): string {
        return process.env.BUNDLE_ID || process.env.APP_PACKAGE || 'com.wdiodemoapp';
    }

    /** Bring the app to the front and open one tab. Every test in a worker
     *  shares one session, so the app may be on any screen when this runs. */
    async openTab(name: Parameters<DemoAppPage['tab']>[0]): Promise<void> {
        await driver.activateApp(this.appId);
        await this.dismissKeyboard();
        await this.closeAlertIfShown();
        const tab = this.tab(name);
        await tab.waitForDisplayed({ timeout: 30000 });
        await tab.click();
    }

    /** Open a screen that only the Menu lists, e.g. `data-management`. */
    async openFromMenu(entry: string): Promise<void> {
        await this.openTab('Menu');
        const item = $(`~side-menu-item-${entry}`);
        await item.waitForDisplayed({ timeout: 10000 });
        await item.click();
    }

    /**
     * Close the on-screen keyboard. On iOS it covers the tab bar and the lower
     * half of a form, and XCUITest's hideKeyboard needs a key the app does not
     * offer. Tapping the screen above the form blurs the input, which closes it.
     */
    async dismissKeyboard(): Promise<void> {
        if (!(await driver.isKeyboardShown())) return;
        if (driver.isAndroid) {
            await driver.hideKeyboard();
            return;
        }
        const { width, height } = await driver.getWindowSize();
        await this.tapAt(width / 2, height * 0.12);
    }

    /** Native alert button. Android alerts put OK / Cancel / the third choice
     *  on fixed ids, upper-cased; iOS names each button after its title. */
    alertButton(text: 'OK' | 'Cancel' | 'Ask me later') {
        if (driver.isIOS) return $(`~${text}`);
        const id = { OK: 'button1', Cancel: 'button2', 'Ask me later': 'button3' }[text];
        return $(`id=android:id/${id}`);
    }

    /** A test that failed mid-alert leaves it open over the next test's screen. */
    async closeAlertIfShown(): Promise<void> {
        const ok = this.alertButton('OK');
        if (await ok.isExisting()) await ok.click();
    }

    /** Element whose visible text is exactly `text`. `ignoreCase` covers titles
     *  the app upper-cases with a style on one platform and not the other. */
    byText(text: string, { ignoreCase = false } = {}) {
        if (driver.isAndroid) {
            return ignoreCase
                ? $(`android=new UiSelector().textMatches("(?i)${escapeRegex(text)}")`)
                : $(`android=new UiSelector().text("${text}")`);
        }
        const op = ignoreCase ? '==[c]' : '==';
        return $(`-ios predicate string:label ${op} "${text}" OR value ${op} "${text}"`);
    }

    /**
     * Scroll the screen until `element` is fully on it. Android keeps
     * off-screen nodes in the tree with zero bounds, so a click on one misses
     * until it has been scrolled in. UiScrollable does not help: it finds the
     * node already present and stops without scrolling.
     */
    async scrollTo(element: ChainablePromiseElement, maxSwipes = 10): Promise<void> {
        for (let i = 0; i < maxSwipes; i++) {
            if (await this.isOnScreen(element)) return;
            await this.scrollDown();
        }
        if (!(await this.isOnScreen(element))) {
            throw new Error(`element still off screen after ${maxSwipes} swipes: ${String(await element.selector)}`);
        }
    }

    /** Displayed, non-empty, and above the tab bar (the bottom ~14% of the window). */
    async isOnScreen(element: ChainablePromiseElement): Promise<boolean> {
        if (!(await element.isExisting()) || !(await element.isDisplayed())) return false;
        const { y } = await element.getLocation();
        const { width, height } = await element.getSize();
        const window = await driver.getWindowSize();
        return width > 0 && height > 0 && y >= 0 && y + height <= window.height * 0.86;
    }

    /** One upward swipe through the middle of the screen: reveals content
     *  below. Screens with a horizontal carousel override it, because a
     *  vertical swipe that starts on the carousel does not scroll the page. */
    async scrollDown(): Promise<void> {
        const { width, height } = await driver.getWindowSize();
        await this.drag({ x: width / 2, y: height * 0.7 }, { x: width / 2, y: height * 0.35 }, 0);
    }

    /** Centre of an element, in the coordinates W3C actions take. */
    async centerOf(element: ChainablePromiseElement): Promise<{ x: number; y: number }> {
        const { x, y } = await element.getLocation();
        const { width, height } = await element.getSize();
        return { x: x + width / 2, y: y + height / 2 };
    }

    async tapAt(x: number, y: number): Promise<void> {
        await driver.performActions([{
            type: 'pointer',
            id: 'finger1',
            parameters: { pointerType: 'touch' },
            actions: [
                { type: 'pointerMove', duration: 0, x: Math.round(x), y: Math.round(y) },
                { type: 'pointerDown', button: 0 },
                { type: 'pause', duration: 80 },
                { type: 'pointerUp', button: 0 },
            ],
        }]);
        await driver.releaseActions();
    }

    /** Press, move and release. The hold before moving lets a drag-and-drop
     *  handler claim the touch instead of the scroll view around it. */
    async drag(from: { x: number; y: number }, to: { x: number; y: number }, holdMs = 100): Promise<void> {
        await driver.performActions([{
            type: 'pointer',
            id: 'finger1',
            parameters: { pointerType: 'touch' },
            actions: [
                { type: 'pointerMove', duration: 0, x: Math.round(from.x), y: Math.round(from.y) },
                { type: 'pointerDown', button: 0 },
                { type: 'pause', duration: holdMs },
                { type: 'pointerMove', duration: 600, x: Math.round(to.x), y: Math.round(to.y) },
                { type: 'pause', duration: 100 },
                { type: 'pointerUp', button: 0 },
            ],
        }]);
        await driver.releaseActions();
    }

    /** Kill the app and start it again: in-memory state is lost, disk survives. */
    async restartApp(): Promise<void> {
        await driver.terminateApp(this.appId);
        await driver.activateApp(this.appId);
    }
}

type ChainablePromiseElement = ReturnType<typeof $>;

/** Escape regex characters as one-character classes (`.` becomes `[.]`).
 *  Backslash escapes do not survive the UiSelector string parser. */
function escapeRegex(text: string): string {
    return text.replace(/[.*+?$(){}|]/g, '[$&]');
}
