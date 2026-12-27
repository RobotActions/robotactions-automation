@forms
Feature: Form components
  As a user of the WebdriverIO Native Demo App
  I want the Forms screen's controls to respond
  So that typing, toggling, picking and tapping all work on a real device

  Background:
    Given I am on the forms screen

  @smoke
  Scenario: Typed text is echoed back
    When I type "Hello from RobotActions" in the input field
    Then the typed text should read "Hello from RobotActions"

  Scenario: The switch toggles
    When I toggle the switch
    Then the switch label should have flipped

  # The dropdown does not open on iOS in the v2.2.0 build: a tap on it, by
  # element or by coordinate, changes nothing. Android only until that is fixed.
  @android-only
  Scenario: Pick an option from the dropdown
    When I select "Appium is awesome" from the dropdown
    Then the dropdown should show "Appium is awesome"

  Scenario: The active button opens an alert
    When I tap the "Active" button
    Then I should see an alert "This button is active"
    And I close the alert with "OK"

  Scenario: The inactive button does nothing
    When I tap the "Inactive" button
    Then no alert should open
