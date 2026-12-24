import { expect, test } from '@playwright/test';

test('renders the QA console and switches panels', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1, name: 'WebView QA Console' })).toBeVisible();
  await expect(page.getByTestId('runtime-overview')).toBeVisible();

  await page.getByRole('button', { name: /Insets/ }).click();
  await expect(page.getByTestId('safe-area-lab')).toBeVisible();

  await page.getByRole('button', { name: /Upload/ }).click();
  await expect(page.getByTestId('upload-panel')).toBeVisible();

  await page.getByRole('button', { name: /Logs/ }).click();
  await expect(page.getByRole('main').getByTestId('event-log')).toBeVisible();
});

test('runs storage checks and writes logs', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: /Storage/ }).click();
  await page.getByRole('button', { name: /Run Checks/ }).click();

  const storagePanel = page.getByTestId('storage-panel');
  await expect(storagePanel.getByText('localStorage')).toBeVisible();
  await expect(storagePanel.getByText('sessionStorage')).toBeVisible();
  await expect(storagePanel.getByText('IndexedDB')).toBeVisible();
});

test('runs navigation actions without leaving the app shell', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: /Navigation/ }).click();
  await page.getByRole('button', { name: 'pushState' }).click();

  await expect(page).toHaveURL(/qa-nav=push/);
  await expect(page.getByTestId('navigation-panel')).toBeVisible();
});

test('reports a clipboard failure instead of claiming the QA report was copied', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    document.execCommand = () => false;
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Copy Report', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Could not copy QA report from header' })).toBeVisible();
  await page.getByRole('button', { name: /Logs/ }).click();

  const eventLog = page.getByRole('main').getByTestId('event-log');
  await expect(eventLog.getByText('Could not copy QA report from header')).toBeVisible();
  await expect(eventLog.getByText('Copied QA report from header')).toHaveCount(0);
});

test('legacy copy keeps keyboard focus and shows success beside the button', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    document.execCommand = () => true;
  });
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Copy Report', exact: true });
  await button.focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('status').filter({ hasText: 'Copied QA report from header' })).toBeVisible();
  await expect(button).toBeFocused();
});

test('keeps typed text, filenames, console payloads and browser context out of shared diagnostics', async ({ page }) => {
  const privateText = 'private-composition-84';
  const privateFile = 'private-filename-84.png';
  const privateConsole = 'private-console-84';
  const privateBrowser = 'private-browser-84';
  const privateRoute = 'private-route-84';
  const consoleMessages: string[] = [];
  let clipboard = '';
  page.on('console', (message) => consoleMessages.push(message.text()));
  await page.exposeFunction('recordQaCopy', (text: string) => { clipboard = text; });
  await page.addInitScript((userAgent) => {
    Object.defineProperty(navigator, 'userAgent', { value: userAgent });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (text: string) => (window as unknown as { recordQaCopy: (value: string) => Promise<void> }).recordQaCopy(text) },
    });
  }, privateBrowser);
  await page.goto(`/${privateRoute}?token=private-query-84`);

  await page.getByRole('button', { name: /Forms/ }).click();
  const textarea = page.getByTestId('forms-panel').locator('textarea');
  await textarea.fill(privateText);
  await textarea.dispatchEvent('compositionend', { data: privateText });
  await page.getByRole('button', { name: /Upload/ }).click();
  await page.locator('input[type=file]').first().setInputFiles({
    name: privateFile,
    mimeType: 'image/png',
    buffer: Buffer.from('fake-image'),
  });
  await expect(page.getByText('File 1', { exact: true })).toBeVisible();
  await expect(page.getByText(privateFile, { exact: true })).toHaveCount(0);

  await page.evaluate((message) => {
    console.warn({ email: message });
    window.dispatchEvent(new ErrorEvent('error', { message, filename: location.href }));
  }, privateConsole);

  await page.getByRole('button', { name: /Logs/ }).click();
  const logs = page.getByRole('main').getByTestId('event-log');
  await expect(logs.getByText('Composition ended')).toBeVisible();
  await expect(logs.getByText('Console warning')).toBeVisible();
  await expect(logs.getByText('Window error')).toBeVisible();
  for (const privateValue of [privateText, privateFile, privateConsole, privateBrowser, privateRoute]) {
    expect(await logs.innerText()).not.toContain(privateValue);
    expect(consoleMessages.join('\n')).not.toContain(privateValue);
  }

  await page.getByRole('button', { name: 'Copy Report', exact: true }).click();
  await expect.poll(() => clipboard).toContain('WebView QA Console Report');
  expect(JSON.parse(clipboard).logs).toEqual(expect.arrayContaining([
    expect.objectContaining({ source: 'forms', level: 'success' }),
    expect.objectContaining({ source: 'upload', level: 'success' }),
  ]));
  for (const privateValue of [privateText, privateFile, privateConsole, privateBrowser, privateRoute, 'private-query-84']) {
    expect(clipboard).not.toContain(privateValue);
  }

  await page.getByRole('main').getByRole('button', { name: 'Copy logs' }).click();
  await expect.poll(() => clipboard).not.toContain('WebView QA Console Report');
  expect(JSON.parse(clipboard)).toEqual(expect.arrayContaining([
    expect.objectContaining({ source: 'console', level: 'warning' }),
  ]));
  expect(clipboard).not.toContain(privateConsole);
});
