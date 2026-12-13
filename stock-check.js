#!/usr/bin/env node
// 搬瓦工库存检查：看官方购买页上每个套餐现在能不能下单，缺货的补货了就提醒。
// 只用 Node.js 18 以上自带的功能，不装任何东西；只读官方公开的购买页，不登录、不下单。
//
//   node stock-check.js                 查 plans.json 里的全部套餐，打印库存表
//   node stock-check.js --watch 44,87   只看这几个编号（pid）
//   node stock-check.js --csv           按 CSV 输出，方便存成表
//
// 补货提醒：把通知命令写进环境变量 NOTIFY_CMD，脚本发现“缺货变成有货”时执行它，
// 提醒内容放在环境变量 STOCK_MESSAGE 里。上一次的结果记在同目录的 .stock-state.json。

const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const BASE = 'https://bwh81.net';            // 官方购买页
const LIST = BASE + '/cart.php?gid=1';       // 公开在售的套餐都列在这一页
const PLAN = (pid) => `${BASE}/cart.php?a=add&pid=${pid}`;
const HEADERS = { 'user-agent': 'Mozilla/5.0 (compatible; bandwagonhost-stock-monitor/1.0)' };
const STATE = path.join(__dirname, '.stock-state.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  const res = await fetch(url, { headers: HEADERS, redirect: 'follow' });
  if (!res.ok) throw new Error(`打不开 ${url}（HTTP ${res.status}）`);
  return res.text();
}

async function main() {
  const args = process.argv.slice(2);
  const csv = args.includes('--csv');
  const w = args.indexOf('--watch');
  const only = w >= 0 ? new Set(String(args[w + 1] || '').split(',').map((s) => s.trim()).filter(Boolean)) : null;
  let plans = JSON.parse(fs.readFileSync(path.join(__dirname, 'plans.json'), 'utf8'));
  if (only) plans = plans.filter((p) => only.has(String(p.pid)));
  if (!plans.length) throw new Error('没有要查的套餐：检查 --watch 后面的编号');

  // 第一步：公开列表里出现的，就是现在能下单的
  const list = await get(LIST);
  const listed = new Set([...list.matchAll(/pid=(\d+)/g)].map((m) => m[1]));
  if (listed.size < 5) throw new Error('购买页的样子变了，没有读到套餐列表，这次不算');

  // 第二步：列表里没有的，逐个打开它自己的页面：写着 Out of Stock 是缺货，否则是能加入购物车（限量版常见，多数要邀请码）
  const result = [];
  for (const p of plans) {
    let status = '有货';
    if (!listed.has(String(p.pid))) {
      await sleep(1200);
      status = /out of stock/i.test(await get(PLAN(p.pid))) ? '缺货' : '不在公开列表，能加入购物车';
    }
    result.push({ ...p, status });
  }

  // 输出
  if (csv) {
    console.log('pid,name,series,status');
    for (const r of result) console.log([r.pid, r.name, r.series, r.status].join(','));
  } else {
    const pad = (s, n) => { s = String(s); const len = [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1), 0); return s + ' '.repeat(Math.max(1, n - len)); };
    console.log(pad('编号', 6) + pad('套餐', 28) + pad('系列', 18) + '库存');
    for (const r of result) console.log(pad(r.pid, 6) + pad(r.name, 28) + pad(r.series, 18) + r.status);
    const n = (s) => result.filter((r) => r.status === s).length;
    console.log(`\n共 ${result.length} 款：有货 ${n('有货')}，缺货 ${n('缺货')}，不在公开列表但能加入购物车 ${n('不在公开列表，能加入购物车')}`);
  }

  // 和上一次比，缺货变成有货的才提醒
  let before = {};
  try { before = JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch (_) { /* 第一次跑，没有记录 */ }
  const back = result.filter((r) => before[r.pid] === '缺货' && r.status !== '缺货');
  fs.writeFileSync(STATE, JSON.stringify({ ...before, ...Object.fromEntries(result.map((r) => [r.pid, r.status])) }, null, 1));
  if (back.length) {
    const message = '搬瓦工补货：' + back.map((r) => `${r.name}（${PLAN(r.pid)}）`).join('；');
    if (!csv) console.log('\n' + message);
    if (process.env.NOTIFY_CMD) execSync(process.env.NOTIFY_CMD, { stdio: 'inherit', env: { ...process.env, STOCK_MESSAGE: message } });
  } else if (!csv) {
    console.log(Object.keys(before).length ? '和上一次比，没有补货。' : '第一次运行，已记下现在的库存；下次运行开始比较。');
  }
}

main().catch((e) => { console.error('出错：' + e.message); process.exit(1); });
