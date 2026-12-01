import DemoAppPage from './DemoAppPage';

/** Forms tab: a text input that echoes what was typed, a switch, a dropdown
 *  and two buttons, one of which is disabled. */
class FormsPage extends DemoAppPage {
    get screen()         { return $('~Forms-screen'); }
    get textInput()      { return $('~text-input'); }
    get typedResult()    { return $('~input-text-result'); }
    get switch()         { return $('~switch'); }
    get switchText()     { return $('~switch-text'); }
    get dropdown()       { return $('~Dropdown'); }
    get activeButton()   { return $('~button-Active'); }
    get inactiveButton() { return $('~button-Inactive'); }

    async open(): Promise<void> {
        await this.openTab('Forms');
        await this.screen.waitForDisplayed({ timeout: 15000 });
    }

    /**
     * Type into the input, retrying if a character is lost. XCUITest types
     * faster than the app's controlled input re-renders, and on an iPhone 11
     * one in a few runs dropped a letter ("Hllo" for "Hello").
     */
    async type(text: string, attempts = 3): Promise<void> {
        for (let i = 0; i < attempts; i++) {
            await this.textInput.clearValue();
            await this.textInput.setValue(text);
            if ((await this.typedResult.getText()) === text) break;
        }
        await this.dismissKeyboard();
    }

    /** Pick a dropdown option from Android's native list. On iOS the v2.2.0
     *  build's dropdown does not open (see forms.feature). */
    async selectOption(option: string): Promise<void> {
        await this.dropdown.click();
        const item = $(`android=new UiSelector().className("android.widget.CheckedTextView").text("${option}")`);
        await item.waitForDisplayed({ timeout: 10000 });
        await item.click();
    }

    /** The dropdown field, showing the option it currently holds. */
    selectedOption(option: string) {
        return $(`android=new UiSelector().className("android.widget.EditText").text("${option}")`);
    }
}

export default new FormsPage();
