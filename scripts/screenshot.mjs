import { chromium } from '@playwright/test';
import { execSync } from 'child_process';

async function main() {
  const CHROMIUM_PATH = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ?? '/nix/store/68h63fg3qyv62lkvmqpkdk8g8qnldzhp-chromium-147.0.7727.137/bin/chromium';

  const browser = await chromium.launch({
    executablePath: CHROMIUM_PATH,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    headless: true,
  });

  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });

  // Vite dev server を起動 (既存のものがなければ)
  console.log('Opening http://localhost:5173 ...');
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle', timeout: 30000 });

  // WASM + Cytoscape のロードを待つ
  await page.waitForSelector('#cy', { timeout: 10000 });
  await page.waitForTimeout(2000); // Cytoscape のレンダリング完了待ち

  // フルページスクリーンショット
  await page.screenshot({
    path: 'e2e/screenshots/graphnote-full.png',
    fullPage: true,
  });
  console.log('Saved: e2e/screenshots/graphnote-full.png');

  // クエリパネルを開く
  const toggleBar = page.locator('#query-toggle');
  await toggleBar.click();
  await page.waitForTimeout(500);

  await page.screenshot({
    path: 'e2e/screenshots/graphnote-query-open.png',
    fullPage: true,
  });
  console.log('Saved: e2e/screenshots/graphnote-query-open.png');

  // サイドバー（幅を広げて）
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--sidebar-w', '380px');
  });
  await page.waitForTimeout(300);
  await page.screenshot({
    path: 'e2e/screenshots/graphnote-sidebar-wide.png',
    fullPage: true,
  });
  console.log('Saved: e2e/screenshots/graphnote-sidebar-wide.png');

  await browser.close();
  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
