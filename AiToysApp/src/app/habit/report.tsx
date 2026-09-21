/**
 * 成长周报 · 本地 store 版本入口
 * 路由：/habit/report
 *
 * 与 /reports/weekly（API 版）的差异：
 *  - 渲染 WeeklyReport/index，使用本地聚合的 useWeeklyReportStore
 *  - 支持查看历史周报（左右滑动切换周次）
 *  - 手动"重新生成本周"按钮（验证 #1 手动触发）
 */
export { default } from '@/app/reports/weeklyStore';
