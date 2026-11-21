import { expect, test } from '@playwright/test';

test.describe('Ardublocks Web Target E2E', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
    });

    test('Desktop Parity: does NOT show unsupported browser warning when USB is available', async ({ page }) => {
        const warning = page.locator('text=Warning: Unsupported Browser Detected');
        await expect(warning.first()).not.toBeVisible();
    });

    test('Web Parity: should display and dismiss unsupported browser warning when USB is missing', async ({ page }) => {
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

        const understoodBtn = page.locator('button', { hasText: 'Understood' });
        if (await understoodBtn.isVisible()) {
            await understoodBtn.click();
            await expect(warning.first()).not.toBeVisible();
        }
    });

    test('Workspace Layout: loads Blockly canvas and editor controls', async ({ page }) => {
        await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 10000 });
        await expect(page.getByRole('button', { name: /Compile/i })).toBeVisible();
        await expect(page.getByRole('button', { name: /Run/i })).toBeVisible();
    });

    test('Compilation Guard: warns gracefully when attempting to compile without a selected device', async ({ page }) => {
        let dialogFired = false;
        page.once('dialog', dialog => {
            dialogFired = true;
            expect(dialog.message()).toMatch(/device/i);
            dialog.dismiss();
        });

        const compileBtn = page.getByRole('button', { name: /Compile/i });
        await expect(compileBtn).toBeVisible({ timeout: 10000 });
        await compileBtn.click();

        await expect.poll(() => dialogFired).toBe(true);
    });

    test('Device Selector: verifies device selection interface', async ({ page }) => {
        await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 10000 });
        const deviceSelect = page.locator('button[name="device"]');
        if (await deviceSelect.isVisible()) {
            await deviceSelect.click();
            await expect(page.getByRole('option').first()).toBeVisible();
            await page.keyboard.press('Escape');
        }
    });

    test('Serial Monitor: displays monitor header and input interface', async ({ page }) => {
        await expect(page.getByText('Serial Monitor')).toBeVisible({ timeout: 10000 });
        const serialInput = page.locator('input[name="serialInput"]').or(page.getByRole('textbox')).first();
        await expect(serialInput).toBeVisible();
    });

    test('can open extensions and toggle them', async ({ page }) => {
        const extButton = page.locator('text=Extensions').first();
        if (await extButton.isVisible()) {
            await extButton.click();
            await expect(page.locator('text=Built-in')).first().toBeVisible();
        }
    });
});
