@tv
Feature: TV remote navigation
  As an automation engineer
  I want to drive a TV the way a viewer does, with the remote
  So that I can test TV apps on Android TV and Apple TV from one suite.

  # Runs with PLATFORM=androidtv (Android TV / Google TV) or PLATFORM=tvos
  # (Apple TV). There is no touchscreen: every step is a remote key press or a
  # check on the element that holds focus. pageobjects/TvRemote.ts maps the
  # keys onto each platform. No app under test is needed: the scenarios use
  # the home screen and the system Settings app, which every TV has.

  Background:
    Given the TV is on the home screen

  @smoke
  Scenario: The session lands on a TV
    Then the screen is landscape
    And an element holds focus

  # The home screen layout is the vendor's and changes with content: a row
  # can hold a single card, so no one direction is sure to move focus.
  @smoke
  Scenario: The D-pad moves focus on the home screen
    When I press the D-pad until focus moves
    Then focus moves to another element

  # Settings is a plain vertical list on both platforms, so exact moves are
  # predictable there.
  Scenario: Settings opens and its list follows the D-pad
    When I open the Settings app
    Then the Settings app is in the foreground
    And an element holds focus
    When I press "down" on the remote
    Then focus moves to another element

  Scenario: Down and back up in Settings returns focus to where it started
    Given I open the Settings app
    And I note where focus is
    When I press "down" on the remote
    Then focus moves to another element
    When I press "up" on the remote
    Then focus is back on the element it started on

  Scenario: Home leaves an app and returns to the home screen
    Given I open the Settings app
    When I press "home" on the remote
    Then the Settings app is no longer in the foreground
