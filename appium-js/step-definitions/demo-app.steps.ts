import { DataTable, Given, When, Then } from '@cucumber/cucumber';
import NavigationPage from '../pageobjects/NavigationPage';
import FormsPage from '../pageobjects/FormsPage';
import SwipePage from '../pageobjects/SwipePage';
import DragPage from '../pageobjects/DragPage';
import DataPage from '../pageobjects/DataPage';

/**
 * Steps for the WebdriverIO Native Demo App's screens other than Login
 * (see login.steps.ts): navigation, Forms, Swipe, Drag and Data.
 */

// ─── Navigation ─────────────────────────────────────────────────────────

When('I open the {string} tab', async (tab: 'Home' | 'Webview' | 'Login' | 'Forms' | 'Swipe' | 'Drag') => {
    await NavigationPage.openTab(tab);
});

Then('I should see the {string} screen', async (tab: string) => {
    await expect(NavigationPage.screen(tab)).toBeDisplayed({ wait: 15000 });
});

Then('the app should expose a web context', async () => {
    const context = await NavigationPage.waitForWebContext();
    expect(context).toMatch(/^WEBVIEW/);
});

// ─── Forms ──────────────────────────────────────────────────────────────

Given('I am on the forms screen', async () => {
    await FormsPage.open();
});

When('I type {string} in the input field', async (text: string) => {
    await FormsPage.type(text);
});

Then('the typed text should read {string}', async (text: string) => {
    await expect(FormsPage.typedResult).toHaveText(text);
});

// The switch keeps its state for as long as the app runs, so the scenario
// reads the label first and checks that it flipped rather than assuming OFF.
let switchLabelBefore = '';

When('I toggle the switch', async () => {
    switchLabelBefore = await FormsPage.switchText.getText();
    await FormsPage.switch.click();
});

Then('the switch label should have flipped', async () => {
    const expected = switchLabelBefore.endsWith('ON')
        ? 'Click to turn the switch OFF'
        : 'Click to turn the switch ON';
    await expect(FormsPage.switchText).toHaveText(expected);
});

When('I select {string} from the dropdown', async (option: string) => {
    await FormsPage.selectOption(option);
});

Then('the dropdown should show {string}', async (option: string) => {
    await expect(FormsPage.selectedOption(option)).toBeExisting({ wait: 5000 });
});

When('I tap the {string} button', async (label: 'Active' | 'Inactive') => {
    const button = label === 'Active' ? FormsPage.activeButton : FormsPage.inactiveButton;
    await FormsPage.scrollTo(button);
    await button.click();
});

Then('I should see an alert {string}', async (message: string) => {
    await expect(FormsPage.byText(message)).toBeDisplayed({ wait: 10000 });
});

Then('I close the alert with {string}', async (button: 'OK' | 'Cancel' | 'Ask me later') => {
    await FormsPage.alertButton(button).click();
    await expect(FormsPage.alertButton(button)).not.toBeExisting({ wait: 5000 });
});

Then('no alert should open', async () => {
    // A disabled button gives no feedback; give an alert time to appear.
    await browser.pause(2000);
    await expect(FormsPage.alertButton('OK')).not.toBeExisting();
});

// ─── Swipe ──────────────────────────────────────────────────────────────

Given('I am on the swipe screen', async () => {
    await SwipePage.open();
});

When('I swipe the carousel left', async () => {
    await SwipePage.swipeCarouselLeft();
});

// Waits for each card before the next swipe: a swipe that lands while the
// carousel is still settling is dropped.
Then('each swipe left should bring the next card to the front:', async (table: DataTable) => {
    for (const [title] of table.raw()) {
        await SwipePage.swipeCarouselLeft();
        await browser.waitUntil(() => SwipePage.isCardInFront(title), {
            timeout: 10000,
            timeoutMsg: `the "${title}" card never came to the front`,
        });
    }
});

Then('the {string} card should be in front', async (title: string) => {
    await browser.waitUntil(() => SwipePage.isCardInFront(title), {
        timeout: 10000,
        timeoutMsg: `the "${title}" card never came to the front`,
    });
});

When('I scroll down until the WebdriverIO logo is visible', async () => {
    await SwipePage.scrollTo(SwipePage.hiddenLogo, 12);
});

Then('I should see the text {string}', async (text: string) => {
    await expect(SwipePage.byText(text)).toBeDisplayed({ wait: 5000 });
});

// ─── Drag ───────────────────────────────────────────────────────────────

Given('I am on the drag screen', async () => {
    await DragPage.open();
});

When('I drag piece {string} into its slot', async (id: string) => {
    await DragPage.dragPieceToZone(id);
});

Then('piece {string} should no longer be waiting', async (id: string) => {
    await browser.waitUntil(async () => !(await DragPage.isPieceWaiting(id)), {
        timeout: 5000,
        timeoutMsg: `piece "${id}" is still below the board`,
    });
});

When('I drag every piece into its slot', async () => {
    for (const id of DragPage.PIECES) {
        await DragPage.dragPieceToZone(id);
    }
});

Then('I should see the puzzle completed', async () => {
    await expect(DragPage.congrats).toBeDisplayed({ wait: 10000 });
});

Then('I restart the puzzle', async () => {
    await DragPage.retryButton.click();
    await expect(DragPage.piece('l1')).toBeDisplayed({ wait: 10000 });
});

// ─── Data ───────────────────────────────────────────────────────────────

type Store = 'memory' | 'async';
// Unique per run, so a value left on disk by an earlier run can't pass the test.
const saved: Partial<Record<Store, string>> = {};

Given('I am on the data management screen', async () => {
    await DataPage.open();
});

When('I save a unique value to the {string} store', async (store: Store) => {
    saved[store] = `${store}-${Date.now()}`;
    await DataPage.save(store, saved[store]!);
});

Then('the {string} store should show that value', async (store: Store) => {
    expect(await DataPage.readoutText(store)).toBe(saved[store]);
});

Then('the {string} store should show its value', async (store: Store) => {
    expect(await DataPage.readoutText(store)).toBe(saved[store]);
});

When('I restart the app and reopen the data management screen', async () => {
    await DataPage.restartApp();
    await DataPage.open();
});

Then('the {string} store should be empty', async (store: Store) => {
    expect(await DataPage.readoutText(store)).toBe(DataPage.EMPTY[store]);
});

Then('I clear the {string} store', async (store: Store) => {
    await DataPage.clear(store);
});
