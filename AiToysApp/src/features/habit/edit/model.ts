import type { TaskListItem } from '@/api/habitTypes';

export const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
export const EMOJI_LIST = [
  '🛏️', '🪥', '📚', '🏃', '🧸', '📖', '🌙', '☀️', '🍎', '🎨', '🎵', '✨',
];
export const NAME_MAX = 30;
export const GOAL_DEFAULT = 21;

export type Frequency = 'daily' | 'weekly' | 'custom';

export interface HabitFormState {
  name: string;
  icon: string;
  frequency: Frequency;
  weekdays: number[];
  remindTimeText: string;
  remindEnabled: boolean;
  remindChannelApp: boolean;
  remindChannelVoice: boolean;
  goalDaysText: string;
}

/** 从 "🛏️ 起床" 拆出 icon 与名称 */
function parseHabitName(raw: string): { icon: string; name: string } {
  const m = raw.match(/^(\p{Emoji})\s*(.+)$/u);
  if (m) return { icon: m[1], name: m[2] };
  return { icon: '✨', name: raw };
}

function mapRepeatType(t: TaskListItem['repeatType']): Frequency {
  if (t === 1) return 'daily';
  if (t === 2) return 'weekly';
  return 'custom';
}

/** taskDesc 里记录目标天数与提醒通道 */
function parseTaskDesc(desc?: string | null): {
  goalDays: number;
  remindChannelApp: boolean;
  remindChannelVoice: boolean;
} {
  const result = { goalDays: GOAL_DEFAULT, remindChannelApp: true, remindChannelVoice: true };
  if (!desc) return result;
  const goal = desc.match(/目标\s*(\d+)\s*天/);
  if (goal) result.goalDays = parseInt(goal[1], 10) || GOAL_DEFAULT;
  if (/仅语音/.test(desc)) result.remindChannelApp = false;
  if (/仅App|仅推送/.test(desc)) result.remindChannelVoice = false;
  return result;
}

function buildTaskDesc(opts: {
  goalDays: number;
  remindChannelApp: boolean;
  remindChannelVoice: boolean;
}): string {
  const channels: string[] = [];
  if (opts.remindChannelApp) channels.push('App');
  if (opts.remindChannelVoice) channels.push('语音');
  return [`目标 ${opts.goalDays} 天`, `提醒：${channels.join('+') || '关'}`].join('；');
}

export function validateHHmm(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

/** HH:mm → HH:mm:ss，与后端一致 */
function formatRemindForApi(t: string): string {
  return validateHHmm(t) ? `${t}:00` : '';
}

function formatRemindForUi(t?: string | null): string {
  if (!t) return '19:00';
  return t.length >= 5 ? t.slice(0, 5) : t;
}

export function buildInitialForm(habit: TaskListItem): HabitFormState {
  const { icon, name } = parseHabitName(habit.taskName);
  const parsed = parseTaskDesc(habit.taskDesc);
  return {
    name,
    icon,
    frequency: mapRepeatType(habit.repeatType),
    weekdays: habit.repeatDays ?? [],
    remindTimeText: formatRemindForUi(habit.remindTime),
    remindEnabled: !!habit.remindTime,
    remindChannelApp: parsed.remindChannelApp,
    remindChannelVoice: parsed.remindChannelVoice,
    goalDaysText: String(parsed.goalDays),
  };
}

export function isDirty(initial: HabitFormState, current: HabitFormState): boolean {
  return (
    initial.name !== current.name ||
    initial.icon !== current.icon ||
    initial.frequency !== current.frequency ||
    JSON.stringify(initial.weekdays) !== JSON.stringify(current.weekdays) ||
    initial.remindTimeText !== current.remindTimeText ||
    initial.remindEnabled !== current.remindEnabled ||
    initial.remindChannelApp !== current.remindChannelApp ||
    initial.remindChannelVoice !== current.remindChannelVoice ||
    initial.goalDaysText !== current.goalDaysText
  );
}

/** 表单 → 更新接口入参 */
export function toUpdatePayload(habitId: number, form: HabitFormState) {
  const repeatType: 1 | 2 | 3 =
    form.frequency === 'daily' ? 1 : form.frequency === 'weekly' ? 2 : 3;

  return {
    id: habitId,
    taskName: `${form.icon} ${form.name.trim()}`.trim(),
    taskDesc: buildTaskDesc({
      goalDays: parseInt(form.goalDaysText, 10) || GOAL_DEFAULT,
      remindChannelApp: form.remindChannelApp,
      remindChannelVoice: form.remindChannelVoice,
    }),
    remindTime:
      form.frequency === 'daily' || form.frequency === 'weekly'
        ? formatRemindForApi(form.remindTimeText)
        : undefined,
    repeatType,
    repeatDays: form.frequency === 'weekly' ? form.weekdays : undefined,
  };
}

export function isFormSubmittable(form: HabitFormState | null): boolean {
  if (!form) return false;
  const nameOk = form.name.trim().length > 0 && form.name.trim().length <= NAME_MAX;
  const freqOk =
    form.frequency === 'daily' ||
    form.frequency === 'custom' ||
    (form.frequency === 'weekly' && form.weekdays.length > 0);
  const remindOk =
    !form.remindEnabled ||
    (validateHHmm(form.remindTimeText) && (form.remindChannelApp || form.remindChannelVoice));
  const goalOk = /^\d{1,4}$/.test(form.goalDaysText);
  return nameOk && freqOk && remindOk && goalOk;
}
