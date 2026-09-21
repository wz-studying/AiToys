/**
 * 习惯打卡相关类型（已迁移到 @/api/habit）
 * 本文件仅保留纯工具函数
 */

// 为保持向后兼容，重新导出
export type {
  TaskListItem,
  CreateTaskRequest,
  UpdateTaskRequest,
  TodayTaskItem,
  CheckInRecord,
  SortTasksRequest,
} from '@/api/habitTypes';

export type { CalendarDay } from '@/api/habitTypes';

export type {
  TaskStatus,
  RepeatType,
  CheckInStatus,
} from '@/api/habitTypes';

// 导出日历日类型（别名以保持兼容性）
export type CalendarDayItem = import('@/api/habitApi').HabitCalendarDay;

export {
  habitApi,
  getRepeatTypeLabel,
  getRepeatDaysLabel,
  getTaskStatusLabel,
  isTaskDueToday,
} from '@/api/habitTypes';

/** 打卡状态标签 */
export function getCheckInStatusLabel(status: 'completed' | 'pending' | 'missed' | 'skipped' | undefined): string {
  const labels: Record<string, string> = {
    completed: '已完成',
    missed: '未完成',
    pending: '待打卡',
    skipped: '已跳过',
  };
  return labels[status ?? ''] ?? '待打卡';
}
