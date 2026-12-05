# DataLab

DataLab 是面向学生实验与课程作业的本地优先数据记录和可视化工具。用户可以录入或导入 CSV 数据，完成字段校验、描述性统计、图表生成、线性趋势分析和结果导出。

## 功能

- 本地项目的新建、打开、删除和自动保存
- 可编辑数据表、字段类型与数值范围设置
- CSV 导入和 UTF-8 CSV 导出
- CSV导入预览、字段类型修正和解析提醒
- 50步撤销/重做及安全数据清洗
- 空值、类型、范围、日期和重复行校验
- 平均值、中位数、标准差等描述性统计
- 折线图、柱状图和散点图，支持最多五个Y轴系列
- 系列颜色、图例位置、背景、字号、坐标轴、折线和散点样式自定义
- 线性回归趋势线、拟合公式、R² 和 Pearson 相关系数
- 图表 PNG 导出
- 完整项目 JSON 备份与恢复
- 内置温度变化、胡克定律、植物生长对比和错误数据校验案例

## 技术栈

React、TypeScript、Vite、Zustand、localForage/IndexedDB、Papa Parse、Apache ECharts、Vitest。

## 运行环境

- Node.js 20 或更高版本
- npm 10 或更高版本
- 现代 Chrome、Edge 或 Firefox 浏览器

## 本地启动

```bash
npm install
npm run dev
```

构建生产版本：

```bash
npm run build
npm run preview
```

运行测试：

```bash
npm test
```

端到端测试需要先启动开发服务器，并使用本机已有的 Chromium 浏览器：

```bash
npm run test:e2e
```

如果脚本未自动找到浏览器，可通过 `DATALAB_BROWSER_PATH` 环境变量指定浏览器可执行文件。

## 数据与隐私

DataLab 采用纯前端、本地优先架构，不需要后端或 MySQL。项目数据保存在当前浏览器域名对应的 IndexedDB 中，不会上传至服务器。不同设备或不同浏览器之间不会自动同步，清除浏览器网站数据可能导致项目丢失，因此请定期导出 `.datalab.json` 项目备份。

## 输入与输出

输入：UTF-8 CSV 文件、DataLab V1 JSON 项目备份。

输出：UTF-8 BOM CSV 数据、2 倍分辨率 PNG 图表、DataLab V1 JSON 项目备份。

## 第三方资源与许可证

本项目自身采用 MIT License。主要第三方依赖及其许可证以各软件包随附的 LICENSE 和 npm 元数据为准：React（MIT）、Vite（MIT）、Zustand（MIT）、localForage（Apache-2.0）、Papa Parse（MIT）、Apache ECharts（Apache-2.0）、nanoid（MIT）。项目未使用第三方数据集、模型或受版权保护的内容。

## AI 工具使用声明

本项目开发过程中使用 OpenAI Codex 辅助梳理需求、生成初始代码、检查类型错误和编写测试。项目范围、功能取舍、交互流程和最终验收由参赛者确认；参赛者负责理解、测试并实质性修改提交的代码。

## 已知限制

- V1 仅支持 UTF-8 CSV，不支持 Excel 工作簿。
- 数据默认仅保存在当前浏览器，不提供账号和多端同步。
- 柱状图按原始行展示，不自动进行分类聚合。
- 单个 CSV 最多 5 MB、10,000 行、100 列。

## 项目文档

- [产品需求说明](docs/产品需求说明.md)
- [系统设计说明](docs/系统设计说明.md)
- [测试报告](docs/测试报告.md)
- [演示视频脚本](docs/演示视频脚本.md)
