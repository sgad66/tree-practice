# 枝径 TreePath

[题库](https://sgad66.github.io/tree-practice/) · [直接插入排序](https://sgad66.github.io/tree-practice/#p/lab-insertion) · [折半查找](https://sgad66.github.io/tree-practice/#p/lab-binary) · [前序遍历](https://sgad66.github.io/tree-practice/#p/preorder)

共 266 道 C 语言编程练习，包含 92 道课件同步题、100 道二叉树专项题与 74 道基础算法题。题库按专题、难度与状态筛选，支持搜索、收藏、上次练习和草稿恢复。每道题都有解题思路。

- CH8 排序和 CH9 查找各 10 题，附课件页码、手算样例、易错点、复杂度与可展开的 C 参考实现。每道新题有 2 个样例及 4 组额外测试。
- “算法演示”可以修改输入，单步观察直接插入、冒泡首趟、折半查找以及二叉树的前序、中序、后序遍历。树的演示使用完全二叉树。
- 默认提交含 main 的完整程序。二叉树专项可切换到函数模式，按给定原型编写。两个模式分别保存草稿。记录保存在当前浏览器，清除站点数据会丢失。
- 点击“运行样例”先检查读写与计算。点击“提交”或按 Ctrl / Cmd + Enter 运行完整测试，全部通过后才记录完成。失败的用例会展开输入、预期与实际输出。
- 首次判题需要联网从 jsDelivr 加载 browsercc 0.1.1。浏览器使用 Clang 的 C++17 模式编译 C 风格程序，malloc 等返回值需要显式类型转换。程序在本地 Web Worker 中运行，每次运行限时 2.5 秒，线性内存上限 32 MB。完整程序每例独立执行，函数模式由统一的测试程序调用各组数据。

## 本地开发

使用 Node.js 22.18 或更新版本和 Python 3.10 或更新版本。

```sh
npm ci
npm run dev
```

打开 [本地开发站点](http://127.0.0.1:5173/tree-practice/)。开发服务器与生产预览都使用路径 `/tree-practice/`。

## 题库维护与测试

```sh
python scripts/gen_problems.py
python scripts/check_labs.py
node --experimental-strip-types scripts/check-bank.mjs
npm run lint
npm run build
npm run preview
```

修改生成器后再重新生成题库。新题在 `scripts/labs.py` 中维护，旧题讲解在 `src/data/guides.ts`。保留题目 ID，已通过记录、收藏与草稿均按 ID 关联。参考实现测试依赖 GCC，题库检查验证题号、讲解、样例、参数个数与期望值。

预览服务器运行期间可在另一个终端执行以下测试。默认使用本机 Chrome，需要时用环境变量 `CHROME_PATH` 指定路径，`APP_URL` 可指定预览地址。

```sh
node scripts/smoke-mobile-layout.mjs
node scripts/smoke-judge.mjs
node scripts/smoke-100.mjs
```

源码在 main 分支。构建后把 dist 的内容发布到 gh-pages 分支根目录并保留 .nojekyll 文件。
