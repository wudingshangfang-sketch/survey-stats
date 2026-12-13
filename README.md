# 问卷数据统计小工具 · Survey Stats

零依赖、纯本地的问卷 CSV 统计工具。粘贴或上传问卷星 / Excel 导出的 CSV，
自动完成每题频数与百分比、量表题均值/标准差/中位数、两题交叉表与卡方检验，
结果可导出 CSV / Markdown 表格贴进论文。

**隐私：所有计算都在你的浏览器本地完成，数据不上传任何服务器，断网也能用。**

## 快速开始

直接用浏览器打开 `index.html` 即可，无需安装、无需联网。
点「载入示例数据」可先看效果（120 行虚构的学生体质健康问卷数据）。

## 功能

- **导入**：粘贴 CSV 文本或上传 `.csv` 文件；自动处理 BOM、引号内逗号、空行、CRLF。
- **自动识别题型**：单选 / 多选（`;` `；` `、` 分隔）/ 量表数字 / 文本。
- **每题统计**：频数、百分比条形图；量表题给出 n、均值、样本标准差（n−1）、中位数、范围。
- **交叉分析**：任选两题生成交叉表（计数 + 行百分比），附卡方独立性检验
  （χ²、自由度、p 值、最小期望频数提醒）。
- **导出**：统计结果导出为 CSV（带 BOM，Excel 直接打开不乱码）或 Markdown 表格，
  也可一键复制 Markdown。

## 方法说明

- 多选题百分比以**作答人数**为分母，合计可超过 100%，符合问卷统计惯例。
- 标准差为样本标准差（分母 n−1），与 SPSS 描述统计默认一致。
- 卡方检验 p 值由正则化上不完全伽马函数 Q(df/2, χ²/2) 计算
  （Lanczos lnΓ + 级数/连分式，Numerical Recipes 算法），非查表近似；
  已用已知临界值校验（df=1/2/4，见 `tests/test.js`）。
- 最小期望频数 < 5 时界面会提醒：建议合并类别或改用 Fisher 精确检验。

## 开发与测试

核心统计逻辑是 `index.html` 中 `/*CORE_START*/ … /*CORE_END*/` 之间的纯函数，
测试直接抽取这段代码在 Node 中运行，零依赖：

```bash
node tests/test.js   # 35 项断言：CSV 边界、频数、均值/标准差、卡方已知样例等
```

## 文件结构

```
index.html            # 全部应用（界面 + 核心逻辑，单文件）
sample-data.csv       # 示例数据（虚构，120 行）
tests/test.js         # Node 测试
docs/AI_COLLABORATION.md
README.md / LICENSE / CONTRIBUTING.md
```

## English Summary

**Survey Stats** is a zero-dependency, privacy-first, single-file web app for
questionnaire CSV analysis. Paste or upload a CSV exported from survey tools
(e.g. Wenjuanxing) or Excel; it auto-detects question types
(single-choice / multiple-choice / Likert scale / text), computes frequencies
and percentages, scale means/SD/median, cross-tabulations with a chi-square
test of independence (p-value via the regularized incomplete gamma function),
and exports results as CSV or Markdown tables for papers. Everything runs
locally in the browser — no uploads, no network, works offline and on mobile.
Open `index.html` to use it; run `node tests/test.js` for the test suite.

## License

MIT — see [LICENSE](LICENSE).
