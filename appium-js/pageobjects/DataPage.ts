import DemoAppPage from './DemoAppPage';

/**
 * Data management screen (Menu → Data): one value kept in memory and one
 * saved to disk. Restarting the app shows which survives.
 */
type Store = 'memory' | 'async';

class DataPage extends DemoAppPage {
    get screen() { return $('~DataManagement-screen'); }

    input(store: Store)       { return $(`~data-${store}-input`); }
    readout(store: Store)     { return $(`~data-${store}-readout`); }
    saveButton(store: Store)  { return $(`~button-data-${store}-save`); }
    clearButton(store: Store) { return $(`~button-data-${store}-clear`); }

    /** What a readout shows before anything is saved. */
    readonly EMPTY: Record<Store, string> = {
        memory: '— empty —',
        async: '— nothing saved yet —',
    };

    async open(): Promise<void> {
        await this.openFromMenu('data-management');
        await this.screen.waitForDisplayed({ timeout: 15000 });
    }

    async save(store: Store, value: string): Promise<void> {
        await this.scrollTo(this.input(store));
        await this.input(store).setValue(value);
        await this.dismissKeyboard();
        await this.scrollTo(this.saveButton(store));
        await this.saveButton(store).click();
    }

    async clear(store: Store): Promise<void> {
        await this.scrollTo(this.clearButton(store));
        await this.clearButton(store).click();
    }

    async readoutText(store: Store): Promise<string> {
        await this.scrollTo(this.readout(store));
        return this.readout(store).getText();
    }
}

export default new DataPage();
