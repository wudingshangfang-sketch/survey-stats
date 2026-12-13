// Survey Stats 核心逻辑测试：从 index.html 抽取 CORE 段运行，无需任何依赖。
// 运行：node tests/test.js
"use strict";
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const core = html.split("/*CORE_START*/")[1].split("/*CORE_END*/")[0];
const S = new Function("module", core + "\nreturn SurveyStats;")({ exports: {} });

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log("  ✓ " + name); }
  else { failed++; console.log("  ✗ " + name + (extra ? "  -> " + extra : "")); }
}
function approx(a, b, eps) { return Math.abs(a - b) <= (eps || 1e-6); }

console.log("CSV 解析");
let d = S.parseCSV("年级,性别\n初一,男\n初二,女\n");
check("基本解析表头与行数", d.headers.join() === "年级,性别" && d.rows.length === 2);
d = S.parseCSV("\uFEFFa,b\r\n1,2\r\n3,4\r\n");
check("BOM + CRLF", d.headers[0] === "a" && d.rows.length === 2 && d.rows[1][1] === "4");
d = S.parseCSV('name,note\n张三,"喜欢跑步,篮球"\n李四,"他说""好"""\n');
check("引号内逗号", d.rows[0][1] === "喜欢跑步,篮球");
check("双引号转义", d.rows[1][1] === '他说"好"');
d = S.parseCSV("a,b\n\n1,2\n\n, \n3,4\n");
check("空行跳过", d.rows.length === 2, JSON.stringify(d.rows));
d = S.parseCSV("a,b,c\n1,2\n3,4,5,6\n");
check("缺列补空、多列截断", d.rows[0][2] === "" && d.rows[1].length === 3);
check("空输入", S.parseCSV("").headers.length === 0);

console.log("类型判断");
check("量表数字", S.detectType(["1", "2", "3", "4", "5", "3"]) === "scale");
check("多选(分号)", S.detectType(["跑步;篮球", "足球;跳绳", "跑步", "篮球;足球"]) === "multi");
check("多选(顿号)", S.detectType(["跑步、篮球", "足球、跳绳", "跑步、足球"]) === "multi");
check("单选", S.detectType(["男", "女", "男", "女", "男", "女"]) === "single");
check("文本", S.detectType(Array.from({ length: 30 }, (_, i) => "开放回答内容" + i)) === "text");

console.log("频数与百分比");
let f = S.frequencies(["男", "女", "男", "男", "", "女"], false);
check("单选频数", f.items[0].label === "男" && f.items[0].count === 3 && f.answered === 5 && f.missing === 1);
check("单选百分比", approx(f.items[0].percent, 60) && approx(f.items[1].percent, 40));
f = S.frequencies(["跑步;篮球", "跑步", "篮球;足球"], true);
const run = f.items.find(i => i.label === "跑步");
check("多选拆分频数", run.count === 2 && f.totalSelections === 5);
check("多选百分比以人数为分母", approx(run.percent, 200 / 3, 1e-9));

console.log("量表统计");
let st = S.numericStats(["1", "2", "3", "4", "5"]);
check("均值=3", approx(st.mean, 3));
check("样本标准差=√2.5", approx(st.sd, Math.sqrt(2.5), 1e-12), String(st.sd));
check("中位数=3", st.median === 3 && st.min === 1 && st.max === 5);
st = S.numericStats(["2", "4", "", "x"]);
check("偶数中位数与无效值过滤", st.n === 2 && st.median === 3 && approx(st.mean, 3));

console.log("交叉表");
const ct = S.crossTab(["县城", "县城", "乡镇", "乡镇", "乡镇"],
                      ["支持", "不支持", "支持", "支持", "不支持"]);
check("交叉计数", ct.table[0][0] === 1 && ct.table[1][0] === 2 && ct.total === 5);
check("行百分比", approx(ct.rowPct[1][0], 200 / 3, 1e-9));
check("列百分比", approx(ct.colPct[0][0], 100 / 3, 1e-9));

console.log("卡方检验（已知样例）");
// 2x2 表 [[10,5],[5,10]]：期望频数均为7.5，χ²=4*(2.5²/7.5)=3.3333，df=1，p≈0.0679
let chi = S.chiSquare([[10, 5], [5, 10]]);
check("χ²=3.3333", approx(chi.chi2, 10 / 3, 1e-9), String(chi.chi2));
check("df=1", chi.df === 1);
check("p≈0.0679", approx(chi.p, 0.0679, 0.0005), String(chi.p));
// 完全独立 [[20,20],[20,20]]：χ²=0，p=1
chi = S.chiSquare([[20, 20], [20, 20]]);
check("独立表 χ²=0, p=1", approx(chi.chi2, 0) && approx(chi.p, 1));
// 强关联 [[40,10],[10,40]]：χ²=36，df=1，p<0.001
chi = S.chiSquare([[40, 10], [10, 40]]);
check("强关联 χ²=36, p<0.001", approx(chi.chi2, 36, 1e-9) && chi.p < 0.001, String(chi.p));
// 3x3 已知临界值校验：df=4 时 χ²=9.488 对应 p=0.05
check("gammaQ 临界值 df=4", approx(S.gammaQ(2, 9.488 / 2), 0.05, 0.001), String(S.gammaQ(2, 9.488 / 2)));
// df=2 时 χ²=5.991 对应 p=0.05
check("gammaQ 临界值 df=2", approx(S.gammaQ(1, 5.991 / 2), 0.05, 0.001), String(S.gammaQ(1, 5.991 / 2)));

console.log("导出");
const cols = S.analyzeColumns(["性别", "自评分"], [["男", "4"], ["女", "5"], ["男", "3"]]);
const md = S.buildSummaryMarkdown(cols);
check("Markdown 含表格", md.includes("| 男 | 2 | 66.7% |") && md.includes("均值"));
const csv = S.buildSummaryCSV(cols);
check("CSV 含 BOM 与数据行", csv.charCodeAt(0) === 0xFEFF && csv.includes("性别,单选,男,2,66.7"));

console.log("示例数据");
const sample = S.generateSampleData();
check("示例120行9列", sample.rows.length === 120 && sample.headers.length === 9);
const sc = S.analyzeColumns(sample.headers, sample.rows);
check("示例类型识别", sc[0].type === "single" && sc[7].type === "multi" && sc[8].type === "scale",
      sc.map(c => c.name + ":" + c.type).join(" "));
const roundTrip = S.parseCSV(S.sampleCSVText());
check("示例CSV可往返解析", roundTrip.rows.length === 120 && roundTrip.headers.length === 9);

console.log("\n结果：" + passed + " 通过，" + failed + " 失败");
process.exit(failed ? 1 : 0);
