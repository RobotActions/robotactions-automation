@swipe
Feature: Swipe gestures
  As a user of the WebdriverIO Native Demo App
  I want the Swipe screen to follow my finger
  So that horizontal and vertical gestures are covered on a real device

  Background:
    Given I am on the swipe screen

  @smoke
  Scenario: Swipe the carousel to the next card
    Then the "Fully Open Source" card should be in front
    When I swipe the carousel left
    Then the "Great community" card should be in front

  Scenario: Swipe through every card
    Then each swipe left should bring the next card to the front:
      | Great community |
      | JS.Foundation   |
      | Support Videos  |
      | Extendable      |
      | Compatible      |

  Scenario: Scroll down to find the hidden logo
    When I scroll down until the WebdriverIO logo is visible
    Then I should see the text "You found me!!!"
