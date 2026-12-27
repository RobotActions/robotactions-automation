@navigation
Feature: App navigation
  As a user of the WebdriverIO Native Demo App
  I want every tab to open its screen
  So that a broken route shows up before any screen-level test runs

  @smoke
  Scenario Outline: The <tab> tab opens its screen
    When I open the "<tab>" tab
    Then I should see the "<tab>" screen

    Examples:
      | tab   |
      | Home  |
      | Login |
      | Forms |
      | Swipe |
      | Drag  |

  # The Webview tab loads https://webdriver.io/ in an embedded browser. The app
  # turns on web debugging, so Appium lists it as a second, web context: the
  # handle a hybrid-app test switches into to drive the page with web locators.
  Scenario: The Webview tab exposes a web context
    When I open the "Webview" tab
    Then the app should expose a web context
