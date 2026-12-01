@drag
Feature: Drag and drop
  As a user of the WebdriverIO Native Demo App
  I want to drag puzzle pieces into place
  So that press-move-release gestures are covered on a real device

  Background:
    Given I am on the drag screen

  @smoke
  Scenario: Drop one piece into its slot
    When I drag piece "l1" into its slot
    Then piece "l1" should no longer be waiting

  Scenario: Complete the puzzle
    When I drag every piece into its slot
    Then I should see the puzzle completed
    And I restart the puzzle
