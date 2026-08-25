import { chromium } from 'playwright';

async function run() {
  console.log('🚀 Запуск браузера для проверки консоли Dashboard (Next.js)...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const consoleLogs = [];
  const pageErrors = [];
  const requestFailures = [];

  page.on('console', (msg) => {
    consoleLogs.push({
      type: msg.type(),
      text: msg.text(),
      location: msg.location(),
    });
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err.message || String(err));
  });

  page.on('requestfailed', (req) => {
    requestFailures.push({
      url: req.url(),
      method: req.method(),
      failure: req.failure()?.errorText,
    });
  });

  const routes = [
    '/',
    '/orders',
    '/sites',
    '/settings',
    '/webhooks',
    '/analytics',
    '/login',
  ];

  for (const route of routes) {
    console.log(`\n🔎 Проверка маршрута: http://localhost:3000${route}`);
    try {
      const res = await page.goto(`http://localhost:3000${route}`, {
        waitUntil: 'networkidle',
        timeout: 10000,
      });
      console.log(`Статус ответа: ${res.status()}`);
      await page.waitForTimeout(1000);
    } catch (err) {
      console.error(`Ошибка при открытии маршрута ${route}:`, err.message);
    }
  }

  await browser.close();

  console.log('\n================ РЕЗУЛЬТАТЫ АНАЛИЗА КОНСОЛИ БРАУЗЕРА ================');
  console.log(`Всего записей консоли: ${consoleLogs.length}`);
  console.log(`Необработанных ошибок страницы (pageerror): ${pageErrors.length}`);
  console.log(`Сбойных сетевых запросов (requestfailed): ${requestFailures.length}`);

  if (pageErrors.length > 0) {
    console.log('\n❌ Ошибки страницы (Page Errors):');
    pageErrors.forEach((e, i) => console.log(`  ${i + 1}. ${e}`));
  }

  if (requestFailures.length > 0) {
    console.log('\n❌ Сбойные сетевые запросы:');
    requestFailures.forEach((r, i) => console.log(`  ${i + 1}. [${r.method}] ${r.url} -> ${r.failure}`));
  }

  const warningsAndErrors = consoleLogs.filter((l) => l.type === 'error' || l.type === 'warning');
  if (warningsAndErrors.length > 0) {
    console.log('\n⚠️ Предупреждения и ошибки в console.*:');
    warningsAndErrors.forEach((l, i) => console.log(`  ${i + 1}. [${l.type.toUpperCase()}] ${l.text}`));
  } else {
    console.log('\n✅ В консоли браузера нет ошибок и критических предупреждений!');
  }
}

run().catch((e) => {
  console.error('Скрипт проверки завершился с ошибкой:', e);
  process.exit(1);
});
