export type Frequency = 'daily' | 'weekly' | 'custom';

export interface WizardForm {
  selectedTemplateId: string | null;
  customName: string;
  customIcon: string;
  frequency: Frequency | null;
  /** 0 = 周日 */
  weekdays: number[];
  /** HH:mm */
  remindTimeText: string;
  remindEnabled: boolean;
  remindChannelApp: boolean;
  remindChannelVoice: boolean;
  goalDaysText: string;
}

export type SetWizardForm = (updater: (prev: WizardForm) => WizardForm) => void;

export const INITIAL_FORM: WizardForm = {
  selectedTemplateId: null,
  customName: '',
  customIcon: '✨',
  frequency: null,
  weekdays: [],
  remindTimeText: '19:00',
  remindEnabled: true,
  remindChannelApp: true,
  remindChannelVoice: true,
  goalDaysText: '21',
};

/** 关闭前判断是否填过内容，避免误丢表单 */
export function isFormDirty(form: WizardForm): boolean {
  return (
    form.selectedTemplateId !== null ||
    form.customName.length > 0 ||
    form.customIcon !== '✨' ||
    form.frequency !== null ||
    form.weekdays.length > 0 ||
    form.remindTimeText !== '19:00' ||
    form.goalDaysText !== '21'
  );
}

export function validateHHmm(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}
