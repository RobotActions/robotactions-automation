import LoginPage from '../../pageobjects/LoginPage';

/**
 * Secondary: Regular Mocha tests (non-BDD), against the WebdriverIO Native
 * Demo App's Login screen. The app has no backend: any well-formed email with
 * a password of 8+ characters logs in, and the checks are client-side.
 * Run with: npm run test:regular
 */
describe('Login Screen', () => {
    beforeEach(async () => {
        await LoginPage.open();
    });

    it('should display login form', async () => {
        await expect(LoginPage.emailInput).toBeDisplayed();
        await expect(LoginPage.passwordInput).toBeDisplayed();
        await expect(LoginPage.submitButton).toBeDisplayed();
    });

    it('should login with valid credentials', async () => {
        await LoginPage.login('test@webdriver.io', 'Test1234!');
        await LoginPage.successTitle.waitForDisplayed({ timeout: 15000 });
        await expect(LoginPage.successMessage).toBeDisplayed();
        await LoginPage.dismissSuccess();
    });

    it('should reject an invalid email and a short password', async () => {
        await LoginPage.login('not-an-email', 'short');
        await expect(LoginPage.validationMessage('Please enter a valid email address')).toBeDisplayed();
        await expect(LoginPage.validationMessage('Please enter at least 8 characters')).toBeDisplayed();
    });

    it('should show errors for empty fields', async () => {
        await LoginPage.submitButton.click();
        await expect(LoginPage.validationMessage('Please enter a valid email address')).toBeDisplayed();
        await expect(LoginPage.validationMessage('Please enter at least 8 characters')).toBeDisplayed();
    });
});
