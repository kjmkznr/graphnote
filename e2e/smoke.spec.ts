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

  test('サイドバーのノート欄が入力後も消えない（プレビュー/エディタ切り替え）', async ({ page }) => {
    await page.goto('/');

    const canvas = page.locator('#cy');
    await expect(canvas).toBeVisible({ timeout: 10000 });

    // 「+ New node」ボタンをクリックしてノード作成モードにする
    const addNodeBtn = page.locator('#add-node-btn');
    await expect(addNodeBtn).toBeVisible();
    await addNodeBtn.click();
    await page.waitForTimeout(200);

    // キャンバス中央をクリックしてノード作成ダイアログを開く
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);

    // ダイアログが開くのを待つ
    const dialog = page.locator('#create-node-dialog');
    await expect(dialog).toBeVisible();

    // ノード名を入力して作成
    await page.fill('#cnd-name', 'TestNode');
    await page.click('#cnd-confirm');
    await expect(dialog).toBeHidden();

    // ノードが描画されるのを待つ
    await page.waitForTimeout(500);

    // 作成したノードをクリックしてサイドバーを表示
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.waitForTimeout(300);

    // サイドバーのコンテンツが表示される
    const sidebarContent = page.locator('#sidebar-content');
    await expect(sidebarContent).toBeVisible();

    // ノートテキストエリアが表示されている
    const noteTextarea = page.locator('#note-textarea');
    await expect(noteTextarea).toBeVisible();

    // マークダウンテキストを入力
    const testMarkdown = '# Hello\nThis is a **test** note.';
    await noteTextarea.fill(testMarkdown);

    // blur してプレビュー表示に切り替え
    await noteTextarea.evaluate((el) => el.blur());
    await page.waitForTimeout(200);

    // プレビューが表示されていることを確認（テキストエリアは非表示）
    const notePreview = page.locator('#note-preview');
    await expect(notePreview).toBeVisible();
    await expect(noteTextarea).toBeHidden();

    // プレビュー内にレンダリングされたマークダウンコンテンツが含まれる
    await expect(notePreview.locator('h1')).toHaveText('Hello');
    await expect(notePreview.locator('strong')).toHaveText('test');

    // プレビューをクリックしてエディタに戻る
    await notePreview.click();
    await page.waitForTimeout(200);

    // テキストエリアが再表示され、プレビューは非表示
    await expect(noteTextarea).toBeVisible();
    await expect(notePreview).toBeHidden();

    // 入力内容が保持されている
    await expect(noteTextarea).toHaveValue(testMarkdown);

    await page.screenshot({ path: 'e2e/screenshots/sidebar-note-toggle.png' });
  });
});
