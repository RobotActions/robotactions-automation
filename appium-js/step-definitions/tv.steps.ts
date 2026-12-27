import { Given, Then, When } from '@cucumber/cucumber';
import { type FocusSnapshot, type RemoteKey, describeFocus, sameFocus, tv } from '../pageobjects/TvRemote';

/**
 * Steps for features/tv/. Focus is the TV's only notion of "where am I":
 * each step that presses a key records the focus it started from, so the
 * Then steps can say whether the key actually moved it.
 */

const KEYS: readonly RemoteKey[] = ['up', 'down', 'left', 'right', 'select', 'back', 'home', 'playpause'];

// Per-scenario state. Cucumber runs a worker's scenarios one at a time, and
// the Background resets both before each scenario.
let startFocus: FocusSnapshot | undefined;
let focusBeforeLastKey: FocusSnapshot | undefined;

Given('the TV is on the home screen', async () => {
    await tv().goHome();
    startFocus = await tv().focus();
    focusBeforeLastKey = startFocus;
    console.log(`[tv] home screen, focus on ${describeFocus(startFocus)}`);
});

When('I press {string} on the remote', async (key: string) => {
    if (!(KEYS as readonly string[]).includes(key)) {
        throw new Error(`Unknown remote key "${key}". Use one of: ${KEYS.join(', ')}`);
    }
    focusBeforeLastKey = await tv().focus();
    await tv().press(key as RemoteKey);
});

When('I press the D-pad until focus moves', async () => {
    const from = await tv().focus();
    focusBeforeLastKey = from;
    for (const key of ['right', 'down', 'left', 'up'] as const) {
        await tv().press(key);
        const moved = await tv().focusMovedFrom(from, 3000).then(() => true, () => false);
        if (moved) {
            console.log(`[tv] "${key}" moved focus off ${describeFocus(from)}`);
            return;
        }
    }
    throw new Error(`No D-pad direction moved focus off ${describeFocus(from)}`);
});

Given('I note where focus is', async () => {
    startFocus = await tv().focus();
});

When('I open the Settings app', async () => {
    await tv().openSettings();
    await browser.waitUntil(() => tv().isInForeground(tv().settingsAppId), {
        timeout: 15000,
        timeoutMsg: `${tv().settingsAppId} did not come to the foreground`,
    });
});

Then('the screen is landscape', async () => {
    const { width, height } = await driver.getWindowSize();
    if (!(width > height)) {
        throw new Error(`A TV screen should be wider than it is tall, got ${width}x${height}`);
    }
    console.log(`[tv] screen ${width}x${height}`);
});

Then('an element holds focus', async () => {
    const focus = await tv().focus();
    console.log(`[tv] focus on ${describeFocus(focus)}`);
});

Then('focus moves to another element', async () => {
    if (!focusBeforeLastKey) throw new Error('No key was pressed before this step');
    const now = await tv().focusMovedFrom(focusBeforeLastKey);
    console.log(`[tv] focus moved ${describeFocus(focusBeforeLastKey)} -> ${describeFocus(now)}`);
});

Then('focus is back on the element it started on', async () => {
    if (!startFocus) throw new Error('The scenario did not record a starting focus');
    const expected = startFocus;
    let now = await tv().focus();
    await browser.waitUntil(
        async () => {
            now = await tv().focus();
            return sameFocus(now, expected);
        },
        { timeout: 10000, interval: 500, timeoutMsg: 'Focus did not return to its starting element' },
    ).catch(() => {
        throw new Error(`Focus is on ${describeFocus(now)}, expected ${describeFocus(expected)}`);
    });
});

Then('the Settings app is in the foreground', async () => {
    if (!(await tv().isInForeground(tv().settingsAppId))) {
        throw new Error(`${tv().settingsAppId} is not in the foreground`);
    }
});

Then('the Settings app is no longer in the foreground', async () => {
    await browser.waitUntil(async () => !(await tv().isInForeground(tv().settingsAppId)), {
        timeout: 10000,
        timeoutMsg: `${tv().settingsAppId} is still in the foreground`,
    });
});
