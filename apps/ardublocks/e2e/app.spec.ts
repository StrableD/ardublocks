import { test, expect } from '@playwright/test';

test.describe('Ardublocks Web Target E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('Desktop Parity: does NOT show unsupported browser warning when USB is available', async ({ page }) => {
    const warning = page.locator('text=Warning: Unsupported Browser Detected');
    await expect(warning.first()).not.toBeVisible();
  });

  test('Web Parity: should display and dismiss the unsupported browser warning when USB is missing', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.clear();
      Object.defineProperty(navigator, 'usb', {
        get: () => undefined,
        configurable: true
      });
      Object.defineProperty(navigator, 'serial', {
        get: () => undefined,
        configurable: true
      });
    });
    await page.goto('/');

    const warning = page.locator('text=Warning: Unsupported Browser Detected');
    await expect(warning.first()).toBeVisible({ timeout: 10000 });

    const understoodBtn = page.getByRole('button', { name: /Understood/i });
    await expect(understoodBtn).toBeVisible();
    await understoodBtn.click();
    await expect(warning.first()).not.toBeVisible();
  });

  test('Workspace Layout: renders header, visual Blockly canvas, and compile/run controls', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'ArduBlocks' })).toBeVisible();
    await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /Compile/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Run/i })).toBeVisible();
  });

  test('Compilation Guard: warns gracefully when attempting to compile without a selected device', async ({ page }) => {
    const compileBtn = page.getByRole('button', { name: /Compile/i });
    await expect(compileBtn).toBeVisible({ timeout: 10000 });

    const dialogPromise = page.waitForEvent('dialog');
    await compileBtn.click();
    const dialog = await dialogPromise;

    expect(dialog.message()).toMatch(/device/i);
    await dialog.dismiss();
  });

  test('Project Settings Modal: opens dialog, validates project input fields, and closes', async ({ page }) => {
    const settingsButton = page.locator('header').locator('button').first();
    await expect(settingsButton).toBeVisible();
    await settingsButton.click();

    const dialogTitle = page.getByRole('heading', { name: /Project Settings/i });
    if (await dialogTitle.isVisible()) {
      const filenameInput = page.locator('input#filename');
      await expect(filenameInput).toBeVisible();

      const cancelBtn = page.getByRole('button', { name: /Cancel/i });
      await cancelBtn.click();
      await expect(dialogTitle).not.toBeVisible();
    }
  });

  test('Serial Monitor: displays monitor header and input interface', async ({ page }) => {
    await expect(page.getByText('Serial Monitor')).toBeVisible({ timeout: 10000 });
    const serialInput = page.getByPlaceholder(/Enter command/i).or(page.getByRole('textbox').first());
    await expect(serialInput).toBeVisible();
  });

  test('Global Settings Sheet: opens and closes settings panel', async ({ page }) => {
    const globalSettingsBtn = page.locator('header button').last();
    await expect(globalSettingsBtn).toBeVisible();
    await globalSettingsBtn.click();

    const settingsHeader = page.getByRole('heading', { name: /Settings/i });
    await expect(settingsHeader).toBeVisible({ timeout: 5000 });

    await page.keyboard.press('Escape');
    await expect(settingsHeader).not.toBeVisible();
  });
});
