# 搬瓦工补货提醒脚本：一条命令查搬瓦工库存，缺货的套餐补货了自动通知

**一条命令查清搬瓦工（BandwagonHost）每个套餐有没有货；交给定时任务，缺货的那款一补货就通知你，不用每天去刷购买页。** 2026 年 12 月第 2 周的结果：64 款里 51 款有货、11 款缺货、2 款要邀请码（限量版 MINIBOX、BIGGERBOX），缺货的入门档是 20G KVM PROMO、20G CN2 GIA-E、20G ECOMMERCE SLA。不想等的，[40G CN2 GIA-E](https://www.bwg-cn88.com/9.html?f=gh-stock)（$89.99/季）现在能直接下单。

- 只用 Node.js 18 以上自带的功能，不装任何依赖
- 只读公开的购买页，不登录、不下单、不要账号
- 在 Linux 上用 Node.js 22 跑过；没有用到和系统有关的功能，macOS、Windows 装了 Node.js 也能用

## 怎么用

```bash
git clone https://github.com/bandwagonhost-stock/bandwagonhost-stock-monitor.git
cd bandwagonhost-stock-monitor
node stock-check.js                  # 查全部 64 款
node stock-check.js --watch 44,87    # 只看 20G KVM PROMO 和 20G CN2 GIA-E
node stock-check.js --csv            # 按 CSV 输出
```

下载不了时的备用办法：在仓库页面点 Code → Download ZIP，解压后进目录运行同样的命令。

套餐的编号（pid）在 [`plans.json`](plans.json) 里，也在下面的库存表里。想多看一款，往 `plans.json` 里加一行就行。

## 结果怎么看

**只有“有货”能直接下单；“缺货”要等补货；第三种多半是要邀请码的限量版。**

<table>
<thead>
<tr><th width="290" align="center">库存一栏</th><th width="245" align="left">意思</th><th width="461" align="left">脚本怎么判断的</th></tr>
</thead>
<tbody>
<tr><td align="center">有货</td><td align="left">现在能下单</td><td align="left">购买页的公开列表里有这一款</td></tr>
<tr><td align="center">缺货</td><td align="left">现在买不了</td><td align="left">打开这一款自己的页面，写着 Out of Stock</td></tr>
<tr><td align="center">不在公开列表，能加入购物车</td><td align="left">多数是要邀请码的限量版</td><td align="left">公开列表里没有，但页面没有写 Out of Stock</td></tr>
</tbody>
</table>

只看三款入门档时的输出（2026 年 12 月第 2 周，在 Linux 上用 Node.js 22 实际运行）：

```text
编号  套餐                        系列              库存
44    20G KVM PROMO               KVM PROMO         缺货
87    20G CN2 GIA-E               CN2 GIA-E         缺货
164   20G ECOMMERCE SLA           ECOMMERCE SLA     缺货

共 3 款：有货 0，缺货 3，不在公开列表但能加入购物车 0
和上一次比，没有补货。
```

全部 64 款的输出在 [`examples/full-run.txt`](examples/full-run.txt)。

## 补货提醒怎么设

**只在某一款从缺货变成别的状态时提醒一次，没有变化就什么都不做。** 脚本把每次的结果记在同目录的 `.stock-state.json` 里。下一次运行时，哪一款从“缺货”变成了别的状态，就打印一行“搬瓦工补货：……”，并执行环境变量 `NOTIFY_CMD` 里的命令，提醒的内容在 `STOCK_MESSAGE` 里。没有变化就什么都不做，不会重复提醒。

通知方式自己填，下面是两种写法，把地址换成你自己的：

```bash
# 写进一个文件
NOTIFY_CMD='echo "$STOCK_MESSAGE" >> ~/bwh-restock.log' node stock-check.js --watch 44,87

# 发到一个能接收消息的地址（各种群机器人、推送服务都是这种）
NOTIFY_CMD='curl -s -X POST --data-urlencode "text=$STOCK_MESSAGE" 你的通知地址' node stock-check.js --watch 44,87

```

定时运行（Linux、macOS 用 `crontab -e` 加一行，每半小时查一次）：

```bash
*/30 * * * * cd /path/to/bandwagonhost-stock-monitor && NOTIFY_CMD='echo "$STOCK_MESSAGE" >> ~/bwh-restock.log' node stock-check.js --watch 44,87 >/dev/null
```

半小时一次足够了：购买页没有公布补货时间，查得再密也只是多发请求。

**想确认提醒能收到**：先跑一次，打开 `.stock-state.json`，把一款有货的套餐手动改成 `"缺货"`，再跑一次，脚本会当成它补货了。这样试出来的输出在 [`examples/notify-test.txt`](examples/notify-test.txt)：

```text
搬瓦工补货：40G KVM PROMO（https://bwh81.net/cart.php?a=add&pid=45）
收到提醒：搬瓦工补货：40G KVM PROMO（https://bwh81.net/cart.php?a=add&pid=45）
```

## 当前库存表

**缺货的都是各系列最便宜的 20G 档，40G 以上的常规套餐全部有货。** [`stock.csv`](stock.csv) 是 2026 年 12 月第 2 周跑出来的结果，四列：编号、套餐、系列、库存。数据来自购买页，库存会变，要最新的自己跑一次。

<table>
<thead>
<tr><th width="397" align="left">系列</th><th width="94" align="center">有货</th><th width="472" align="left">缺货的</th></tr>
</thead>
<tbody>
<tr><td align="left">KVM PROMO</td><td align="center">5&nbsp;款</td><td align="left">20G KVM PROMO</td></tr>
<tr><td align="left">CN2 GIA-E</td><td align="center">8&nbsp;款</td><td align="left">20G CN2 GIA-E</td></tr>
<tr><td align="left">香港、东京、大阪、新加坡 CN2 GIA</td><td align="center">各&nbsp;6&nbsp;款</td><td align="left">没有</td></tr>
<tr><td align="left">ECOMMERCE SLA</td><td align="center">8&nbsp;款</td><td align="left">20G ECOMMERCE SLA</td></tr>
<tr><td align="left">迪拜</td><td align="center">6&nbsp;款</td><td align="left">20G 迪拜</td></tr>
<tr><td align="left">限量版</td><td align="center">0&nbsp;款</td><td align="left">7 款缺货；MINIBOX、BIGGERBOX 要邀请码</td></tr>
</tbody>
</table>

## 在售套餐

> [!TIP]
> **拿不准就选线路优先的 40G CN2 GIA-E：CN2 GIA 线路，晚高峰也稳，多个机房能免费换。** 价格优先选 40G KVM PROMO（年付 $99.99）；配置优先选 80G KVM PROMO（4 GB 内存，月付 $19.99）。

<!-- 推荐套餐三张卡：由 businesses/bwg/github/cards.py 生成，改内容改 cards.json -->
<table>
<thead>
<tr><th width="400" align="center">价格优先</th><th width="400" align="center">⭐ 线路优先 · 推荐</th><th width="400" align="center">配置优先</th></tr>
</thead>
<tbody>
<tr><td align="center">40G KVM PROMO</td><td align="center"><b>40G CN2 GIA-E</b></td><td align="center">80G KVM PROMO</td></tr>
<tr><td align="center">$52.99&nbsp;/&nbsp;半年</td><td align="center"><b>$89.99&nbsp;/&nbsp;季</b></td><td align="center">$19.99&nbsp;/&nbsp;月</td></tr>
<tr><td align="center">2 GB 内存 · 40 GB 硬盘</td><td align="center"><b>2 GB 内存 · 40 GB 硬盘</b></td><td align="center">4 GB 内存 · 80 GB 硬盘</td></tr>
<tr><td align="center">普通线路 · 2 TB/月</td><td align="center"><b>CN2 GIA 线路 · 2000 GB/月</b></td><td align="center">普通线路 · 3 TB/月</td></tr>
<tr><td align="center">年付 $99.99，月均 8.3 美元</td><td align="center"><b>晚高峰也稳，可免费换机房</b></td><td align="center">月付 $19.99，不续即停</td></tr>
<tr><td align="center"><a href="https://www.bwg-cn88.com/24.html?f=gh-stock">查看购买页</a></td><td align="center"><b><a href="https://www.bwg-cn88.com/9.html?f=gh-stock">👉 查看购买页</a></b></td><td align="center"><a href="https://www.bwg-cn88.com/25.html?f=gh-stock">查看购买页</a></td></tr>
</tbody>
</table>

价格和库存以购买页为准。要更大的配置，看[全部在售方案](https://www.bwg-cn88.com/all.html?f=gh-stock)。

## 许可

脚本按 [MIT](LICENSE) 许可发布，可以自由使用和修改。
