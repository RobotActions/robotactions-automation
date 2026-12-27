import DemoAppPage from './DemoAppPage';

/** The tab bar, the screen each tab opens, and the Webview tab's web context. */
class NavigationPage extends DemoAppPage {
    /** Accessibility id of the screen each tab opens. The Webview tab has none:
     *  its content is a web page, checked through the web context instead. */
    readonly SCREENS: Record<string, string> = {
        Home: 'Home-screen',
        Login: 'Login-screen',
        Forms: 'Forms-screen',
        Swipe: 'Swipe-screen',
        Drag: 'Drag-drop-screen',
    };

    screen(tab: string) {
        const id = this.SCREENS[tab];
        if (!id) throw new Error(`No screen id known for the "${tab}" tab`);
        return $(`~${id}`);
    }

    /**
     * Wait until the app exposes a web context (WEBVIEW_… on Android, WEBVIEW_<pid>.<n>
     * on iOS). Listing contexts needs no browser driver, so this works on any grid
     * node; switching into the context is not done here.
     */
    async waitForWebContext(timeout = 30000): Promise<string> {
        let found = '';
        await driver.waitUntil(async () => {
            const contexts = (await driver.getContexts()) as unknown[];
            const names = contexts.map((c) => (typeof c === 'string' ? c : (c as { id: string }).id));
            found = names.find((n) => n.startsWith('WEBVIEW')) || '';
            return found !== '';
        }, { timeout, interval: 1000, timeoutMsg: `no WEBVIEW context appeared within ${timeout}ms` });
        return found;
    }
}

export default new NavigationPage();
