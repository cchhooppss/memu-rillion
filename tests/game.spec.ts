import { test, expect, type Page } from '@playwright/test';

const squirrelPrompt = 'What are the names of the squirrels that totally don’t represent us?';
const squirrelAnswer = 'Chippy and Chippette';
const saveKey = 'christmas-trivia:v3';

async function start(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /begin descent/i }).click();
  await expect(page.getByRole('textbox', { name: 'Your answer' })).toBeVisible();
}

async function answer(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Your answer' }).fill(text);
  await page.getByRole('button', { name: 'Submit answer' }).click();
}

test('eight personal answers reveal clues in order, reach the bottom, and replay', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await start(page);
  const answers = ['cHiPpY AND cHiPpEtTe', 'THREE', 'two', 'OYSTERS', 'oYsTeRs & MARGARITAS', 'oysters', 'YES', 'mErRy ChRiStMaS'];
  const clues = ['Just the two of us', 'Follow the tide', 'Another adventure together', 'Bring an appetite', 'Worth jumping out for', 'A little something to open', 'The secret is within reach', 'Merry Christmas, memu!'];
  for (let i = 0; i < answers.length; i++) {
    await answer(page, answers[i]);
    await expect(page.getByRole('heading', { name: clues[i], exact: true })).toBeVisible();
    await expect(page.getByTestId('solved')).toHaveText(`${i + 1}/8`);
    await expect(page.getByTestId('depth')).toHaveText(`${i + 1},000m`);
    await expect(page.getByRole('timer')).toHaveCount(0);
    // Future clues remain absent, including from hidden UI.
    if (i < answers.length - 1) await expect(page.getByText(clues[i + 1], { exact: true })).toHaveCount(0);
    if (i === 1) {
      await page.reload();
      await expect(page.getByRole('heading', { name: clues[i], exact: true })).toBeVisible();
      await expect(page.getByTestId('solved')).toHaveText('2/8');
    }
    await page.getByRole('button', { name: i === answers.length - 1 ? /find the surprise/i : /keep descending/i }).click();
  }
  await expect(page.getByRole('heading', { name: 'We are going to the oyster farm tour on the Hawkesbury River!!!' })).toBeVisible();
  await expect(page.getByTestId('depth')).toHaveText('8,000m');
  await expect(page.getByRole('img', { name: 'A happy little oyster wearing a Santa hat' })).toBeVisible();
  await expect(page.locator('.oyster-message')).toContainText('12 (!!!) fresh oysters per person');
  await expect(page.locator('.log-row')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'We are going to the oyster farm tour on the Hawkesbury River!!!' })).toBeVisible();
  await page.getByRole('button', { name: /dive again/i }).click();
  await expect(page.getByRole('heading', { name: squirrelPrompt })).toBeVisible();
  await expect(page.getByTestId('solved')).toHaveText('0/8');
  await expect(page.getByTestId('depth')).toHaveText('0m');
  expect(errors).toEqual([]);
});

test('both squirrel names are required; casing, spacing, ampersand and reversed order work', async ({ page }) => {
  await start(page);
  for (const value of ['Chippy', 'Chippette', 'Chippy and Bob', '.*', 'not Chippy and Chippette']) {
    await answer(page, value);
    await expect(page.getByRole('status')).toContainText('Not quite');
    await expect(page.getByRole('button', { name: /use correction/i })).toHaveCount(0);
    await expect(page.getByTestId('solved')).toHaveText('0/8');
  }
  await answer(page, '  cHiPpEtTe   &  CHIPPY  ');
  await expect(page.getByRole('heading', { name: 'Just the two of us', exact: true })).toBeVisible();
});

test('minor spelling mistakes suggest a correction without scoring until confirmed', async ({ page }) => {
  await start(page);
  await answer(page, 'Chipy and Chipette');
  await expect(page.getByRole('status')).toContainText('Did you mean “Chippy and Chippette”?');
  await expect(page.getByTestId('solved')).toHaveText('0/8');
  await page.getByRole('textbox').fill('Chpipy and Chippette');
  await expect(page.getByRole('button', { name: /use correction/i })).toHaveCount(0);
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByRole('button', { name: /use correction/i })).toBeVisible();
  await page.getByRole('button', { name: /use correction/i }).click();
  await expect(page.getByRole('heading', { name: 'Just the two of us', exact: true })).toBeVisible();
  await expect(page.getByTestId('depth')).toHaveText('1,000m');
  await expect(page.getByTestId('solved')).toHaveText('1/8');
});

test('wrong answers keep the deadline; timeout clears progress and restarts question one', async ({ page }) => {
  await page.clock.install();
  await start(page);
  await answer(page, squirrelAnswer);
  // Clues have no timer, however long the reader stays.
  await page.clock.fastForward(60_000);
  await expect(page.getByRole('heading', { name: 'Just the two of us', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /keep descending/i }).click();
  await page.clock.fastForward(10_000);
  await answer(page, 'Home Alone');
  await expect(page.getByRole('timer')).toHaveAttribute('aria-label', /1[45] seconds remaining/);
  await expect(page.getByRole('button', { name: /skip/i })).toHaveCount(0);
  await page.clock.fastForward(16_000);
  await expect(page.getByRole('heading', { name: squirrelPrompt })).toBeVisible();
  await expect(page.getByTestId('depth')).toHaveText('0m');
  await expect(page.getByTestId('solved')).toHaveText('0/8');
  await expect(page.getByRole('textbox')).toHaveValue('');
  await expect(page.getByRole('status')).toContainText('Time ran out');
  // Timeout on the first question must also clear stale text and suggestions.
  await answer(page, 'Chipy and Chippette');
  await expect(page.getByRole('button', { name: /use correction/i })).toBeVisible();
  await page.clock.fastForward(26_000);
  await expect(page.getByRole('textbox')).toHaveValue('');
  await expect(page.getByRole('button', { name: /use correction/i })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: squirrelPrompt })).toBeVisible();
});

test('refresh preserves the active deadline, and an expired saved run starts over', async ({ page }) => {
  await page.clock.install();
  await start(page);
  await page.clock.fastForward(10_000);
  await page.reload();
  await expect(page.getByRole('timer')).toHaveAttribute('aria-label', /1[45] seconds remaining/);
  await answer(page, squirrelAnswer);
  await page.getByRole('button', { name: /keep descending/i }).click();
  await page.evaluate(key => {
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.deadline = Date.now() - 1000;
    localStorage.setItem(key, JSON.stringify(saved));
  }, saveKey);
  await page.reload();
  await expect(page.getByRole('heading', { name: squirrelPrompt })).toBeVisible();
  await expect(page.getByTestId('solved')).toHaveText('0/8');
  await expect(page.getByRole('status')).toContainText('Time ran out');
  await expect(page.getByRole('textbox')).toHaveValue('');
});

test('instructions, local assets, and responsive layout', async ({ page }) => {
  const external: string[] = [];
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:5173')) external.push(request.url());
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'How to play', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('whole dive starts again');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: /begin descent/i }).click();
  await expect(page.getByRole('textbox', { name: 'Your answer' })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  const input = await page.getByRole('textbox', { name: 'Your answer' }).boundingBox();
  expect(input!.x).toBeGreaterThanOrEqual(0);
  expect(input!.x + input!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(external).toEqual([]);
  await expect(page.getByText(/rarer answers sink deeper/i)).toHaveCount(0);
  const broken = await page.locator('img').evaluateAll(images => images.filter(img => !img.complete || img.naturalWidth === 0).length);
  expect(broken).toBe(0);
});

test('corrupt saves recover and storage-disabled browsers can play', async ({ page }) => {
  await page.addInitScript(key => localStorage.setItem(key, '{"phase":"feedback","results":[],"attempt":1}'), saveKey);
  await start(page);
  await answer(page, squirrelAnswer);
  await expect(page.getByRole('heading', { name: 'Just the two of us', exact: true })).toBeVisible();
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error('Storage disabled'); };
    Storage.prototype.setItem = () => { throw new Error('Storage disabled'); };
  });
  await page.reload();
  await page.getByRole('button', { name: /begin descent/i }).click();
  await answer(page, squirrelAnswer);
  await expect(page.getByRole('heading', { name: 'Just the two of us', exact: true })).toBeVisible();
});

test('correct answers descend before the clue, and a mid-dive reload preserves progress', async ({ page }) => {
  await start(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await answer(page, squirrelAnswer);
  await expect(page.getByRole('status', { name: 'Diving' })).toBeVisible();
  await expect(page.getByRole('timer')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /keep descending/i })).toHaveCount(0);
  await expect.poll(async () => Number((await page.getByTestId('depth').innerText()).replace(/\D/g, ''))).toBeGreaterThan(0);
  await expect(page.getByRole('heading', { name: 'Just the two of us', exact: true })).toBeVisible();
  await expect(page.getByTestId('depth')).toHaveText('1,000m');
  await page.getByRole('button', { name: /keep descending/i }).click();
  await answer(page, '3');
  await expect(page.getByRole('status', { name: 'Diving' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Follow the tide', exact: true })).toBeVisible();
  await expect(page.getByTestId('solved')).toHaveText('2/8');
  await expect(page.getByTestId('depth')).toHaveText('2,000m');
});
