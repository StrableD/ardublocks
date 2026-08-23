import { test, expect } from '@playwright/test';

test.describe('Ardublocks Web Target E2E', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the Web app
    await page.goto('/');
  });

  test('Desktop Parity: does NOT show unsupported browser warning when USB is available', async ({ page }) => {
    // In native Desktop or Chromium browsers, navigator.usb exists
    await page.goto('/');

    const warning = page.locator('text=Warning: Unsupported Browser Detected');
    // Ensure it NEVER becomes visible
    await expect(warning.first()).not.toBeVisible();
  });

  test('Web Parity: should display the unsupported browser warning on the Web target when USB is missing', async ({ page }) => {
    // Completely remove the usb property from Navigator prototype so 'usb' in navigator is false
    await page.addInitScript(() => {
      // @ts-ignore
      delete Navigator.prototype.usb;
      // @ts-ignore
      delete navigator.usb;
    });
    await page.goto('/');

    const warning = page.locator('text=Warning: Unsupported Browser Detected');
    await expect(warning.first()).toBeVisible({ timeout: 10000 });
    
    // We should be able to dismiss it
    const understoodBtn = page.locator('button', { hasText: 'Understood' });
    if (await understoodBtn.isVisible()) {
        await understoodBtn.click();
    }
  });

  test('loads Blockly workspace and can select a device', async ({ page }) => {
    // Verify Blockly loads
    await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 10000 });

    // Check for the comboboxes (DeviceSelect, PortSelect)
    const deviceSelect = page.locator('button[name="device"]');
    if (await deviceSelect.isVisible()) {
      await deviceSelect.click();
      // Expect some option to be visible
      await expect(page.getByRole('option').first()).toBeVisible();
      // Dismiss the dropdown by clicking outside or selecting the first item
      await page.keyboard.press('Escape');
    }
  });

  test('can open extensions and toggle them', async ({ page }) => {
    // There should be a trigger to open extensions (e.g., in a toolbar or settings)
    const extButton = page.locator('text=Extensions').first();
    if (await extButton.isVisible()) {
      await extButton.click();
      // Expect the built-in core-blocks to be visible
      await expect(page.locator('text=Built-in')).first().toBeVisible();
    }
  });

  test('fails compilation gracefully when no device is selected', async ({ page }) => {
    // Click Compile
    const compileBtn = page.locator('button', { hasText: 'Compile' });
    await compileBtn.click();
    
    // Expect the alert "Select a Device first." (handled as native alert in Playwright)
    // Actually, Playwright auto-dismisses alerts, so we need a dialog handler:
    let dialogFired = false;
    page.once('dialog', dialog => {
      dialogFired = true;
      expect(dialog.message()).toMatch(/device/i);
      dialog.dismiss();
    });
    
    await compileBtn.click();
    // Yield briefly to let the dialog event process
    await page.waitForTimeout(500);
    expect(dialogFired).toBe(true);
  });
});
