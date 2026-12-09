import { test, expect } from '@playwright/test';
import path from 'path';

// Get the absolute path to yahtzee.html
const yahtzeePath = 'file://' + path.resolve(__dirname, '..', 'yahtzee.html');

test.describe('Yahtzee Game - Basic Tests', () => {
  
  test('should load the game successfully', async ({ page }) => {
    await page.goto(yahtzeePath);
    
    // Check title
    await expect(page).toHaveTitle('Yahtzee Game');
    
    // Check main heading
    await expect(page.locator('h1')).toContainText('YAHTZEE');
    
    // Check round info is displayed
    await expect(page.locator('.round-info')).toContainText('Round 1/13');
  });

  test('should display scorecard with all categories', async ({ page }) => {
    await page.goto(yahtzeePath);
    
    // Check upper section categories
    await expect(page.locator('#upperSection')).toContainText('Aces (1s)');
    await expect(page.locator('#upperSection')).toContainText('Twos (2s)');
    await expect(page.locator('#upperSection')).toContainText('Sixes (6s)');
    
    // Check lower section categories
    await expect(page.locator('#lowerSection')).toContainText('Three of a Kind');
    await expect(page.locator('#lowerSection')).toContainText('Yahtzee');
    await expect(page.locator('#lowerSection')).toContainText('Chance');
    
    // Check initial totals
    await expect(page.locator('#grandTotal')).toContainText('0');
  });

  test('should display 5 empty dice with emoticons', async ({ page }) => {
    await page.goto(yahtzeePath);
    
    // Wait for emoticon animation to complete
    await page.waitForTimeout(1500);
    
    // Check that we have 5 dice
    const diceWrappers = page.locator('.die-wrapper');
    await expect(diceWrappers).toHaveCount(5);
    
    // Check position labels
    for (let i = 1; i <= 5; i++) {
      await expect(page.locator('.die-label').nth(i - 1)).toContainText(`Pos ${i}`);
    }
  });

  test('should roll dice when clicking Roll Dice button', async ({ page }) => {
    await page.goto(yahtzeePath);
    
    // Wait for initial animation
    await page.waitForTimeout(1500);
    
    // Click Roll Dice button
    await page.click('#rollBtn');
    
    // Wait for roll animation
    await page.waitForTimeout(1000);
    
    // Check that roll info is updated
    await expect(page.locator('#diceInfo')).toContainText('Roll 1/8');
    
    // Check that Choose Category button is now enabled
    await expect(page.locator('#scoreBtn')).toBeEnabled();
    
    // Check roll history shows first roll
    const firstRoll = page.locator('.history-item').first();
    await expect(firstRoll).not.toContainText('---');
  });

  test('should hold/unhold dice when clicked', async ({ page }) => {
    await page.goto(yahtzeePath);
    await page.waitForTimeout(1500);
    
    // First roll
    await page.click('#rollBtn');
    await page.waitForTimeout(1000);
    
    // Click first die to hold it
    const firstDie = page.locator('.die').first();
    await firstDie.click();
    
    // Check if die has 'held' class (green background)
    await expect(firstDie).toHaveCSS('background-color', 'rgb(144, 238, 144)');
    
    // Click again to unhold
    await firstDie.click();
    
    // Should be white again
    await expect(firstDie).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  });

  test('should disable Roll button after 8 rolls', async ({ page }) => {
    await page.goto(yahtzeePath);
    await page.waitForTimeout(1500);
    
    // Roll 8 times
    for (let i = 0; i < 8; i++) {
      await page.click('#rollBtn');
      await page.waitForTimeout(1000);
    }
    
    // Roll button should be disabled
    await expect(page.locator('#rollBtn')).toBeDisabled();
    
    // All dice should be gray
    const firstDie = page.locator('.die').first();
    await expect(firstDie).toHaveCSS('background-color', 'rgb(211, 211, 211)');
  });

  test('should show scoring modal with available options', async ({ page }) => {
    await page.goto(yahtzeePath);
    await page.waitForTimeout(1500);
    
    // Roll once
    await page.click('#rollBtn');
    await page.waitForTimeout(1000);
    
    // Click Choose Category
    await page.click('#scoreBtn');
    
    // Modal should be visible
    const modal = page.locator('#scoringModal');
    await expect(modal).toHaveClass(/active/);
    
    // Should show modal title
    await expect(page.locator('.modal-title')).toContainText('AVAILABLE SCORING OPTIONS');
    
    // Should have scoring options
    const options = page.locator('.option-item');
    await expect(options.first()).toBeVisible();
  });

  test('should display 0 points in gray color', async ({ page }) => {
    await page.goto(yahtzeePath);
    await page.waitForTimeout(1500);
    
    // Roll once
    await page.click('#rollBtn');
    await page.waitForTimeout(1000);
    
    // Open scoring modal
    await page.click('#scoreBtn');
    
    // Find an option with 0 points
    const zeroPointOption = page.locator('.option-item:has-text("0 points") .option-score');
    
    if (await zeroPointOption.count() > 0) {
      // Check that 0 points is displayed in gray
      await expect(zeroPointOption.first()).toHaveCSS('color', 'rgb(153, 153, 153)');
    }
  });

  test('should close modal when clicking outside', async ({ page }) => {
    await page.goto(yahtzeePath);
    await page.waitForTimeout(1500);
    
    // Roll and open modal
    await page.click('#rollBtn');
    await page.waitForTimeout(1000);
    await page.click('#scoreBtn');
    
    // Modal should be visible
    const modal = page.locator('#scoringModal');
    await expect(modal).toHaveClass(/active/);
    
    // Click outside (on the modal backdrop)
    await modal.click({ position: { x: 10, y: 10 } });
    
    // Modal should be closed
    await expect(modal).not.toHaveClass(/active/);
  });

  test('should advance to next round after scoring', async ({ page }) => {
    await page.goto(yahtzeePath);
    await page.waitForTimeout(1500);
    
    // Roll once
    await page.click('#rollBtn');
    await page.waitForTimeout(1000);
    
    // Open scoring modal and select a category
    await page.click('#scoreBtn');
    
    // Click first available option
    const firstOption = page.locator('.option-item').first();
    await firstOption.click();
    
    // Confirm the selection in the alert
    page.on('dialog', dialog => dialog.accept());
    await firstOption.click();
    
    // Wait for next round animation
    await page.waitForTimeout(1500);
    
    // Should be on round 2
    await expect(page.locator('.round-info')).toContainText('Round 2/13');
    
    // Roll count should reset
    await expect(page.locator('#diceInfo')).toContainText('Click "Roll Dice" to start!');
  });
});
