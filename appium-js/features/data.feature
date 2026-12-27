@data
Feature: Data across app restarts
  As a user of the WebdriverIO Native Demo App
  I want saved data to survive a restart and in-memory data not to
  So that app lifecycle control (terminate, relaunch) is covered on a real device

  # The Data screen is opened from the Menu. "memory" is plain app state;
  # "async" is written to an on-disk table.

  Background:
    Given I am on the data management screen

  @smoke
  Scenario: A saved value is shown on screen
    When I save a unique value to the "memory" store
    Then the "memory" store should show that value

  Scenario: Disk data survives a restart, memory does not
    When I save a unique value to the "memory" store
    And I save a unique value to the "async" store
    And I restart the app and reopen the data management screen
    Then the "memory" store should be empty
    And the "async" store should show its value
    And I clear the "async" store
