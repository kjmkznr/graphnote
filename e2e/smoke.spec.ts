import { test, expect } from '@playwright/test';

test.describe('graphnote GUI smoke test', () => {
  test('アプリケーションが起動して基本レイアウトが表示される', async ({ page }) => {
    await page.goto('/');

    // WASM + Cytoscape が読み込まれるのを待つ
    const canvas = page.locator('#cy');
    await expect(canvas).toBeVisible({ timeout: 10000 });

    // サイドバーが表示されている
    const sidebar = page.locator('#sidebar');
    await expect(sidebar).toBeVisible();

    // クエリパネル要素は存在する
    const queryPanel = page.locator('#query-panel');
    await expect(queryPanel).toBeVisible();

    // ヘッダーが存在する
    const header = page.locator('header');
    await expect(header).toBeVisible();

    // 初期スクリーンショット
    await page.screenshot({ path: 'e2e/screenshots/initial-load.png', fullPage: true });
  });

  test('クエリパネルを開閉できる（トグルバークリック）', async ({ page }) => {
    await page.goto('/');

    // 初期状態は折りたたまれている（高さが 0）
    const queryPanel = page.locator('#query-panel');
    const toggleBar = page.locator('#query-toggle');

    await expect(toggleBar).toBeVisible();

    // 初期状態の高さを確認
    let box = await queryPanel.boundingBox();
    expect(box).not.toBeNull();

    // 折りたたまれている → 高さは 0
    // ただし CSS Grid 上で height: 0 でも 1px 程度の高さがあるかもしれない
    expect(box!.height).toBeLessThanOrEqual(10);

    // トグルバーをクリックして開く
    await toggleBar.click();
    await page.waitForTimeout(300);

    // 開いた後の高さを確認（> 100px）
    box = await queryPanel.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThan(100);

    // もう一度クリックして閉じる
    await toggleBar.click();
    await page.waitForTimeout(300);

    // 閉じたことを確認
    box = await queryPanel.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeLessThanOrEqual(10);
  });

  test('Cytoscape canvas が正しく描画されている', async ({ page }) => {
    await page.goto('/');

    const canvas = page.locator('#cy');
    await expect(canvas).toBeVisible({ timeout: 10000 });

    // Cytoscape が内部に canvas 要素を持っている
    const innerCanvas = canvas.locator('canvas').first();
    await expect(innerCanvas).toBeAttached({ timeout: 5000 });

    // Canvas のサイズが 0 ではない
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThan(100);
    expect(box!.height).toBeGreaterThan(100);

    await page.screenshot({ path: 'e2e/screenshots/canvas-rendered.png' });
  });
});
