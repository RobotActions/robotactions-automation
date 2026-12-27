import Page from './Page';

/**
 * Login screen of the WebdriverIO Native Demo App
 * (https://github.com/webdriverio/native-demo-app, package `com.wdiodemoapp`).
 *
 * Inputs and buttons use accessibility ID selectors (~id): contentDescription
 * on Android, accessibilityIdentifier on iOS. Validation messages and the
 * success dialog carry no id, so they are matched on their text.
 */
class LoginPage extends Page {
    get loginTab()       { return $('~Login'); }
    get loginScreen()    { return $('~Login-screen'); }
    get emailInput()     { return $('~input-email'); }
    get passwordInput()  { return $('~input-password'); }
    get submitButton()   { return $('~button-LOGIN'); }
    /** Switches between the Login and Sign up forms, which share one screen. */
    get loginModeButton()  { return $('~button-login-container'); }
    get signUpModeButton() { return $('~button-sign-up-container'); }
    get repeatPasswordInput() { return $('~input-repeat-password'); }
    get signUpButton()     { return $('~button-SIGN UP'); }
    /** Static heading above the form; tapping it moves focus off the inputs. */
    get formTitle()      { return this.byText('Login / Sign up Form'); }

    /** Native alert shown after a successful login: "Success" / "You are logged in!". */
    get successTitle()   { return this.byText('Success'); }
    get successMessage() { return this.byText('You are logged in!'); }
    /** Native alert after a successful sign-up: "Signed Up!" / "You successfully signed up!". */
    get signedUpTitle()  { return this.byText('Signed Up!'); }
    get successOkButton(){ return driver.isAndroid ? $('id=android:id/button1') : $('~OK'); }

    /** Inline validation message with exactly this text, e.g. "Please enter a valid email address". */
    validationMessage(text: string) { return this.byText(text); }

    async login(email: string, password: string): Promise<void> {
        await this.emailInput.setValue(email);
        await this.passwordInput.setValue(password);
        await this.submitButton.click();
    }

    async signUp(email: string, password: string, repeatPassword: string): Promise<void> {
        await this.emailInput.setValue(email);
        await this.passwordInput.setValue(password);
        await this.repeatPasswordInput.setValue(repeatPassword);
        await this.signUpButton.click();
    }

    /** Close the success alert so the next test starts on the login form. */
    async dismissSuccess(): Promise<void> {
        await this.successOkButton.click();
        await this.successOkButton.waitForExist({ reverse: true });
    }

    /** Open the Sign up form, emptied. */
    async openSignUp(): Promise<void> {
        await this.open();
        await this.signUpModeButton.click();
        await this.repeatPasswordInput.waitForDisplayed({ timeout: 15000 });
        await this.repeatPasswordInput.clearValue();
    }

    /** Open the Login tab and wait for the form. One session is shared by every
     *  test in a worker, so this also clears whatever the last test typed. */
    async open(): Promise<void> {
        await driver.activateApp(process.env.BUNDLE_ID || process.env.APP_PACKAGE || 'com.wdiodemoapp');
        // On iOS the keyboard left open by the previous test covers the tab bar.
        if (await driver.isKeyboardShown()) {
            await this.formTitle.click();
        }
        await this.loginTab.waitForDisplayed({ timeout: 30000 });
        await this.loginTab.click();
        // A sign-up scenario may have left the form in Sign up mode.
        await this.loginModeButton.waitForDisplayed({ timeout: 15000 });
        await this.loginModeButton.click();
        await this.emailInput.waitForDisplayed({ timeout: 15000 });
        await this.emailInput.clearValue();
        await this.passwordInput.clearValue();
    }

    private byText(text: string) {
        return driver.isAndroid
            ? $(`android=new UiSelector().text("${text}")`)
            : $(`-ios predicate string:label == "${text}"`);
    }
}

export default new LoginPage();
