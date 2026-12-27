@login
Feature: User Login
  As a user of the WebdriverIO Native Demo App
  I want to log in from the Login screen
  So that I can confirm the form validates input and accepts good credentials

  # The demo app has no backend: any well-formed email with a password of at
  # least 8 characters logs in, and every check is client-side.

  Background:
    Given I am on the login page

  @smoke
  Scenario: Successful login with valid credentials
    When I login with email "test@webdriver.io" and password "Test1234!"
    Then I should see the login success message "You are logged in!"

  Scenario: Failed login with an invalid email
    When I enter email "not-an-email"
    And I enter password "Test1234!"
    And I click the login button
    Then I should see validation message "Please enter a valid email address"

  Scenario: Failed login with a short password
    When I enter email "test@webdriver.io"
    And I enter password "short"
    And I click the login button
    Then I should see validation message "Please enter at least 8 characters"

  Scenario: Failed login with empty fields
    When I click the login button
    Then I should see validation message "Please enter a valid email address"
    And I should see validation message "Please enter at least 8 characters"

  Scenario: Successful sign up
    Given I am on the sign up form
    When I sign up with email "new@webdriver.io", password "Test1234!" and repeat password "Test1234!"
    Then I should see the sign up success message "You successfully signed up!"

  Scenario: Sign up with passwords that do not match
    Given I am on the sign up form
    When I sign up with email "new@webdriver.io", password "Test1234!" and repeat password "Other1234!"
    Then I should see validation message "Please enter the same password"
