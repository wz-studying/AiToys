/**
 * 温暖文案常量 — 集中管理所有面向用户的文本
 *
 * 设计原则：
 * - 像一个温暖的AI伙伴在和孩子/家长说话
 * - 避免冰冷的技术术语
 * - 语气：亲切、鼓励、陪伴感
 *
 * 使用方式：
 *   import { MSG, PAGE_TITLE, BTN } from '@/copy/messages';
 *   <Text>{MSG.LoginFailed}</Text>
 *   <Button title={BTN.Login} />
 *
 * 迁移指南：见 COPY_MIGRATION.md
 */

export const MSG = {
  /* ── API 错误提示 ──────────────────────────── */
  LoginFailed: '哎呀，登录出了点小问题，再试一次吧',
  WrongCredential: '账号或密码不太对哦，再检查一下吧',
  LoginPasswordRequired: '请输入密码哦',
  LoginPasswordMinLength: '密码至少 6 位',
  LoginAccountRequired: '请输入用户名或邮箱',
  NetworkError: '网络好像不太稳定，检查一下连接吧',
  DataLoadFailed: '小玩偶迷路了，刷新一下试试',
  DeviceNotFound: '这个设备好像找不到呢，检查一下SN码吧',
  DeviceAlreadyBound: '这个设备已经有小主人了哦',
  BindSuccess: (childName: string) =>
    `🎉 太棒了！设备和「${childName}」成为好朋友了！`,
  UnbindSuccess: '设备已经和小主人分开啦，以后还会再见的！',
  UnbindConfirmTitle: '确定要和这个设备分开吗？',
  UnbindConfirmMsg: '分开后这台设备可以重新和其他小朋友绑定哦',
  SaveSuccess: '保存成功，宝贝信息已更新啦！',
  SaveFailed: '保存遇到了一点小麻烦，再试一次吧',
  CheckinSuccess: (points: number) =>
    `太棒了！今天又完成一项任务 ⭐+${points}分`,
  CheckinFailed: '打卡遇到点小问题，别灰心，再试一次',
  ChildSwitchSuccess: (childName: string) =>
    `切换到「${childName}」啦`,
  SessionExpire: '登录已过期，请重新登录哦',
  TimeoutError: '请求超时了，刷新一下试试吧',
  ForgetPasswordHint: '暂未开放，请联系客服重置密码',

  /* ── 设备相关 ──────────────────────────────── */
  DeviceUnbindFailed: '解绑失败，请稍后重试',
  DeviceFAQTitle: '设备常见问题',
  DeviceFAQContent: '1. 设备无法连接？\n请检查设备电量与网络。\n\n2. 如何重置设备？\n长按底部按钮 5 秒。',
  DeviceRenameTitle: '重命名设备',
  DeviceRenamePlaceholder: '请输入新的设备名称',
  DeviceRenameSuccess: '设备已重命名为「{name}」',
  DeviceRenameFailed: '重命名失败，请稍后重试',
  DeviceRenameNameRequired: '设备名称不能为空',

  ShareNotSupported: '当前平台不支持系统分享，已复制文字到剪贴板（开发中）',
  DayDetailDev: '该日打卡详情开发中',
  MonthReportDev: '月报功能开发中',

  /* ── 通用辅助 ──────────────────────────────── */
  Retry: '重试一下',
  Cancel: '取消',
  Confirm: '确定',
  Back: '返回',
  Close: '关闭',
  Refresh: '刷新',
  Delete: '删除',
  Edit: '编辑',
  Loading: '加载中...',
  NoMoreData: '没有更多内容啦',
};

/* ── 登录/注册页专属 ────────────────────────── */
export const LOGIN_PAGE = {
  subtitle: '请登录家长账号',
  placeholderAccount: '请输入用户名或邮箱',
  placeholderPassword: '请输入密码',
  rememberMe: '记住我',
  forgetPassword: '忘记密码？',
  noAccount: '还没有账号？',
};

export const REGISTER_PAGE = {
  title: '创建家长账号',
  subtitle: '几秒钟，开启智能陪伴之旅',
  placeholderUsername: '请设置用户名（4-20位字母或数字）',
  placeholderEmail: '请输入邮箱地址',
  placeholderPassword: '请设置密码（至少6位）',
  placeholderConfirm: '请再次输入密码',
  placeholderNickname: '请输入昵称（选填）',
  placeholderPhone: '请输入手机号（选填）',
  noAccount: '已有账号？',
  goLogin: '去登录',
  legalText: '注册即代表同意《用户协议》和《隐私政策》',
  successTitle: '注册成功',
  successMsg: '请登录您的新账号',
  failedMsg: '注册失败，请稍后重试',
  /* 校验提示 */
  ValidateUsername: '请输入用户名',
  ValidateUsernameFormat: '4-20位字母或数字，不含特殊字符',
  ValidateEmail: '请输入邮箱地址',
  ValidateEmailFormat: '邮箱格式不正确',
  ValidatePassword: '请输入密码',
  ValidatePasswordMin: '密码至少 6 位',
  ValidatePasswordConfirm: '请再次输入密码',
  ValidatePasswordMismatch: '两次输入的密码不一致',
  ValidateNickname: '昵称最多 20 个字符',
  ValidatePhone: '请输入正确的手机号',
  ValidatePhoneFormat: '手机号格式不正确',
};

/* ── 页面标题 / 导航 ─────────────────────────── */
export const PAGE_TITLE = {
  DeviceList: '我的设备',
  DeviceBind: '添加新设备',
  ChatSessions: '聊天故事',
  WeeklyReport: '成长周报',
  ChildProfile: '宝贝档案',
  HabitCalendar: '习惯日历',
  EmotionDiary: '情绪日记',
  MedalWall: '我的勋章',
  Points: '积分乐园',
  DeviceScan: '扫描设备',
  DeviceDetail: '设备详情',
  ChildManage: '宝贝管理',
  ChildSelect: '选择宝贝',
  ProfileCenter: '个人中心',
  Login: '登录',
  Register: '注册',
  Settings: '设置',
  Posture: '姿势提醒',
  AiChat: 'AI 陪伴',
  Notice: '消息通知',
};

/* ── 按钮文案 ───────────────────────────────── */
export const BTN = {
  Login: '开始陪伴之旅',
  Register: '加入大家庭',
  ConfirmBind: '和小玩偶做朋友',
  Save: '保存宝贝信息',
  Checkin: '我完成啦！',
  BindDevice: '添加设备',
  SendMessage: '发送消息',
  StartChat: '开始聊天',
  CreateTask: '创建任务',
  Unbind: '解除绑定',
  ChangeChild: '切换宝贝',
  ViewReport: '查看周报',
  CollectMedal: '领取勋章',
  RecordEmotion: '记录情绪',
  ShareReport: '分享周报',
  Rename: '重命名',
};

/* ── 空状态 / 引导文案（同步任务4）────────── */
/* ── 日历/打卡相关 ─────────────────────────── */
export const CALENDAR = {
  thisMonthCheckinDays: '本月打卡天数',
  thisMonthTotalDays: '本月总天数',
  completionRate: '完成率',
  checkinLegend: '打卡说明',
  legendPending: '待打卡',
  legendCompleted: '已完成',
  legendMissed: '未打卡',
  legendFuture: '未到',
};

export const EMPTY = {
  Device: {
    title: '还没有绑定设备',
    description: '扫描包装盒上的二维码，绑定你的AI玩具吧',
    actionText: '立即绑定',
  },
  Chat: {
    title: '还没有对话记录',
    description: '当孩子和AI玩具聊天后，对话会在这里显示',
  },
  Emotion: {
    title: '还没有情绪记录',
    description: '今晚陪孩子一起记录今天的情绪吧',
    actionText: '记录情绪',
  },
  Habit: {
    title: '本月还没有打卡记录',
    description: '设置习惯任务后，每天完成打卡',
    actionText: '去添加任务',
  },
  WeeklyReport: {
    title: '本周还没有数据',
    description: '陪伴孩子多互动，下周再来看看周报吧',
  },
  Medals: {
    title: '还没有解锁勋章',
    description: '完成打卡任务，收集更多勋章吧！',
    actionText: '去打卡',
  },
  Child: {
    title: '还没有添加宝贝',
    description: '添加宝贝后可以更好地陪伴他/她成长哦',
    actionText: '添加宝贝',
  },
  Points: {
    title: '还没有积分',
    description: '完成打卡和日常任务可以获得积分哦',
    actionText: '去做任务',
  },
};

/* ── 激励语 ─────────────────────────────────── */
export const ENCOURAGEMENT = [
  '太棒了！今天又完成一项任务',
  '坚持就是胜利，你真厉害！',
  '今天的努力，明天的好习惯',
  '又向前迈了一步，继续加油！',
  '你的坚持让人佩服',
  '棒棒的！明天也要这么棒哦',
  '成功属于坚持不懈的你',
  '又打卡成功啦，给自己鼓个掌',
  '一步一步，你比想象中更优秀',
  '今天的你比昨天更出色',
  '小小的习惯，大大的改变',
  '汗水换来成长，继续保持',
  '坚持打卡，就是最好的自己',
  '今天又完成一项，超棒！',
  '每一个小进步都值得庆祝',
] as const;

/* ── 习惯页面专属文案 ──────────────────────── */
export const HABIT = {
  Title: '习惯养成',
  TabToday: '今日打卡',
  TabCalendar: '日历',
  TabEmotion: '情绪',

  /* 进度 */
  TodayProgress: (done: number, total: number) => `${done} / ${total} 已完成`,
  AllDoneToday: '🎉 今日任务全部完成，超棒！',
  KeepGoing: (rest: number) => `还差 ${rest} 项，今天继续加油 💪`,

  /* 任务列表 */
  NoTasksTitle: '今日还没有任务',
  NoTasksDesc: '去创建任务，帮孩子养成好习惯',
  NoTasksAction: '去添加任务',
  EmptyProgress: '今天还没有任务哦',

  /* 创建任务 */
  CreateTaskTitle: '创建自定义任务',
  CreateTaskNameLabel: '任务名称',
  CreateTaskNamePlaceholder: '例如：刷牙、整理玩具',
  CreateTaskDescLabel: '任务描述（选填）',
  CreateTaskDescPlaceholder: '补充说明或鼓励语',
  CreateTaskRewardLabel: '完成奖励',
  CreateTaskRewardHint: '完成 1 次可获得的积分',
  CreateTaskRewardPlaceholder: '请输入积分',
  CreateTaskNameRequired: '请输入任务名称',
  CreateTaskRewardInvalid: '积分应为 1-100 的整数',
  CreateTaskSuccess: '任务创建成功 ✅',
  CreateTaskFailed: '创建失败，请稍后重试',
  CreateTaskAdd: '添加任务',
  CreateTaskPointsUnit: '分',

  /* 日历 */
  PrevMonth: '上个月',
  NextMonth: '下个月',
  LegendCompleted: '全部完成',
  LegendPartial: '部分完成',
  LegendMissed: '未完成',
  LegendFuture: '未到',
  MonthCompletion: (rate: number, days: number, total: number) =>
    `本月完成率 ${Math.round(rate * 100)}%（${days}/${total}天）`,
  TapToViewDay: '点击日期查看打卡详情',

  /* 情绪 */
  EmotionTitle: '今天心情怎么样？',
  RecordEmotion: '记录今日情绪',
  TodayEmotionCard: '今日情绪',
  EmotionPlaceholder: '今天发生了什么？（选填）',
  Submit: '提交',
  Cancel: '取消',
  EmotionSubmitSuccess: '情绪记录成功！',
  NoEmotionYet: '今天还没有记录心情',
  EmotionHistoryTitle: '历史情绪记录',
  NoEmotionHistory: '还没有历史记录',

  /* 打卡详情 */
  DayDetailTitle: '打卡详情',
  DayDetailTasks: '当日任务',
  DayDetailEmotion: '当日情绪',
  NoTaskOnDay: '这一天没有任务',
  DayDetailBack: '返回日历',
};
