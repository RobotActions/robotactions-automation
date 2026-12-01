import { Given, When, Then } from '@cucumber/cucumber';
import LoginPage from '../pageobjects/LoginPage';

Given('I am on the login page', async () => {
    await LoginPage.open();
});

When('I enter email {string}', async (email: string) => {
    await LoginPage.emailInput.setValue(email);
});

When('I enter password {string}', async (password: string) => {
    await LoginPage.passwordInput.setValue(password);
});

When('I click the login button', async () => {
    await LoginPage.submitButton.click();
});

When('I login with email {string} and password {string}', async (email: string, password: string) => {
    await LoginPage.login(email, password);
});

Then('I should see the login success message {string}', async (message: string) => {
    await LoginPage.successTitle.waitForDisplayed({ timeout: 15000 });
    await expect(LoginPage.validationMessage(message)).toBeDisplayed();
    // Close the alert so the next scenario, which shares this session, starts on the form.
    await LoginPage.dismissSuccess();
});

Then('I should see validation message {string}', async (message: string) => {
    await expect(LoginPage.validationMessage(message)).toBeDisplayed();
});

Given('I am on the sign up form', async () => {
    await LoginPage.openSignUp();
});

When('I sign up with email {string}, password {string} and repeat password {string}',
    async (email: string, password: string, repeat: string) => {
        await LoginPage.signUp(email, password, repeat);
    });

Then('I should see the sign up success message {string}', async (message: string) => {
    await LoginPage.signedUpTitle.waitForDisplayed({ timeout: 15000 });
    await expect(LoginPage.validationMessage(message)).toBeDisplayed();
    await LoginPage.dismissSuccess();
});
