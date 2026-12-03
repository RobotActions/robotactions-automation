import DemoAppPage from './DemoAppPage';

/** Swipe tab: a horizontal carousel of cards, and a logo hidden below the fold. */
class SwipePage extends DemoAppPage {
    get screen()     { return $('~Swipe-screen'); }
    /** The carousel's testID is a bare resource-id on Android, not a content
     *  description. `id=` would prefix the app package, so match it exactly. */
    get carousel()   { return driver.isAndroid ? $('android=new UiSelector().resourceId("Carousel")') : $('~Carousel'); }
    get hiddenLogo() { return $('~WebdriverIO logo'); }

    /** Restarts the app first: the screen keeps its scroll position and
     *  gesture state for as long as the app runs, and every test shares it. */
    async open(): Promise<void> {
        await this.restartApp();
        await this.openTab('Swipe');
        await this.screen.waitForDisplayed({ timeout: 15000 });
    }

    /**
     * Scroll the page without touching the carousel: a vertical swipe that
     * starts on it does not move the page. Swipe in whichever band, above or
     * below the carousel, is taller.
     */
    async scrollDown(): Promise<void> {
        const { width, height } = await driver.getWindowSize();
        const bottom = height * 0.85; // the tab bar starts below this
        let from = height * 0.7;
        if (await this.isOnScreen(this.carousel)) {
            const { y } = await this.carousel.getLocation();
            const { height: h } = await this.carousel.getSize();
            const above = y - height * 0.1;
            const below = bottom - (y + h);
            from = above >= below ? y - 20 : bottom - 10;
        }
        const to = Math.max(height * 0.08, from - height * 0.35);
        await this.drag({ x: width / 2, y: from }, { x: width / 2, y: to }, 0);
    }

    /**
     * Swipe the carousel one card to the left, with the drivers' own swipe
     * gestures. A W3C pointer drag moved the carousel on most phones but not on
     * a Galaxy S21 Ultra (Android 15), where the same swipe by hand works.
     */
    async swipeCarouselLeft(): Promise<void> {
        const elementId = await this.carousel.elementId;
        if (driver.isAndroid) {
            await driver.execute('mobile: swipeGesture', { elementId, direction: 'left', percent: 0.75 });
        } else {
            await driver.execute('mobile: swipe', { elementId, direction: 'left' });
        }
    }

    /** True when the card with this title is the one in front: its title sits
     *  in the left half of the screen rather than peeking in from the right.
     *  The looping carousel can hold more than one copy of a card, so every
     *  match is checked. Titles are matched ignoring case: Android upper-cases
     *  them with a style. */
    async isCardInFront(title: string): Promise<boolean> {
        const { width } = await driver.getWindowSize();
        for (const el of await this.cardTitles(title)) {
            if (!(await el.isDisplayed())) continue;
            const { x } = await el.getLocation();
            const { width: w } = await el.getSize();
            if (w > 0 && x + w / 2 < width / 2) return true;
        }
        return false;
    }

    private async cardTitles(title: string) {
        const selector = driver.isAndroid
            ? `android=new UiSelector().textMatches("(?i)${title.split('.').join('[.]')}")`
            : `-ios predicate string:label ==[c] "${title}"`;
        return $$(selector);
    }
}

export default new SwipePage();
