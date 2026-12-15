import { test, expect } from '@playwright/test';

test.describe('Platform Smoke Tests', () => {
  test('Cabinet loads with user profile and topics', async ({ page }) => {
    await page.goto('/app');
    await expect(page).toHaveTitle(/АЛЬФА/);
    await expect(page.locator('text=Основы инвестирования')).toBeVisible();
  });

  test('Module 1 opens and displays interactive stepper', async ({ page }) => {
    await page.goto('/app/osnovy-investirovaniya/zachem-investirovat');
    await expect(page.locator('h1')).toContainText('Зачем инвестировать?');
    // Navigation buttons exist
    await expect(page.locator('button:has-text("Далее")')).toBeVisible();
  });

  test('Module 6 (Time Machine) loads interactive widget', async ({ page }) => {
    await page.goto('/app/osnovy-investirovaniya/mashina-vremeni');
    await expect(page.locator('h1')).toContainText('Машина времени');
  });

  test('Admin sessions page loads', async ({ page }) => {
    await page.goto('/admin/sessions');
    await expect(page.locator('h1')).toContainText('Управление сессиями');
    await expect(page.locator('button:has-text("Создать сессию")')).toBeVisible();
  });

  test('Market API returns cached snapshot', async ({ request }) => {
    const response = await request.get('/api/market?symbols=SPY,AAPL');
    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.snapshots).toBeDefined();
    expect(data.snapshots.length).toBeGreaterThanOrEqual(1);
  });

  test('Sessions API creates and lists sessions', async ({ request }) => {
    // Create
    const createRes = await request.post('/api/sessions', {
      data: { clientId: 'smoke-test-client', topicId: 'topic_1' },
    });
    expect(createRes.status()).toBe(201);
    const { session } = await createRes.json();
    expect(session.id).toBeDefined();

    // List
    const listRes = await request.get('/api/sessions');
    expect(listRes.status()).toBe(200);
    const { sessions } = await listRes.json();
    expect(sessions.some((s: { id: string }) => s.id === session.id)).toBeTruthy();

    // Cleanup
    await request.delete(`/api/sessions/${session.id}`);
  });
});
