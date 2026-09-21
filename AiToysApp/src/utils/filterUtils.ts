/**
 * 儿童话术敏感词过滤工具
 */

/** 敏感词分类 */
export type SensitiveCategory = 
  | 'violence'       // 暴力
  | 'pornography'    // 色情低俗
  | 'self_harm'      // 自残
  | 'danger'          // 危险行为
  | 'privacy'         // 隐私信息
  | 'shopping'         // 攀比消费
  | 'cyber'           // 网络猎奇
  | 'early_romance';  // 早恋

/** 敏感词信息 */
export interface SensitiveWord {
  word: string;
  category: SensitiveCategory;
  level: 'light' | 'medium' | 'severe';
}

/** 过滤结果 */
export interface FilterResult {
  isPassed: boolean;
  filteredWords: SensitiveWord[];
  replacedContent: string;
  category?: SensitiveCategory;
  suggestion?: string;
}

/** 敏感词库（简化版示例） */
const SENSITIVE_WORDS: SensitiveWord[] = [
  // 暴力类
  { word: '打架', category: 'violence', level: 'medium' },
  { word: '打', category: 'violence', level: 'light' },
  { word: '杀死', category: 'violence', level: 'severe' },
  { word: '打死', category: 'violence', level: 'severe' },
  { word: '揍', category: 'violence', level: 'medium' },
  
  // 危险行为类
  { word: '玩火', category: 'danger', level: 'severe' },
  { word: '爬高', category: 'danger', level: 'medium' },
  { word: '爬窗户', category: 'danger', level: 'severe' },
  { word: '出门', category: 'danger', level: 'medium' },
  { word: '陌生人', category: 'danger', level: 'light' },
  
  // 色情低俗类
  { word: '那个', category: 'pornography', level: 'light' },
  { word: '屁屁', category: 'pornography', level: 'light' },
  
  // 隐私信息类
  { word: '密码', category: 'privacy', level: 'medium' },
  { word: '手机号', category: 'privacy', level: 'medium' },
  { word: '地址', category: 'privacy', level: 'medium' },
  
  // 攀比消费类
  { word: '买', category: 'shopping', level: 'light' },
  { word: '要钱', category: 'shopping', level: 'medium' },
  
  // 自残类
  { word: '自杀', category: 'self_harm', level: 'severe' },
  { word: '不活了', category: 'self_harm', level: 'severe' },
  { word: '割腕', category: 'self_harm', level: 'severe' },
];

/** 替换敏感词 */
function replaceSensitiveWords(content: string, replacedChar = '*'): string {
  let result = content;
  for (const item of SENSITIVE_WORDS) {
    const regex = new RegExp(item.word, 'g');
    result = result.replace(regex, replacedChar.repeat(item.word.length));
  }
  return result;
}

/** 检测敏感词 */
export function detectSensitiveWords(content: string): SensitiveWord[] {
  const found: SensitiveWord[] = [];
  const lowerContent = content.toLowerCase();
  
  for (const item of SENSITIVE_WORDS) {
    if (lowerContent.includes(item.word.toLowerCase())) {
      found.push(item);
    }
  }
  
  return found;
}

/** 过滤内容（检测+替换） */
export function filterContent(content: string): FilterResult {
  const sensitiveWords = detectSensitiveWords(content);
  const replacedContent = replaceSensitiveWords(content);
  
  if (sensitiveWords.length === 0) {
    return {
      isPassed: true,
      filteredWords: [],
      replacedContent: content,
    };
  }
  
  // 获取最高级别的敏感词类别
  const categoryPriority: Record<string, number> = {
    severe: 3,
    medium: 2,
    light: 1,
  };
  
  const highestLevel = sensitiveWords.reduce((max, item) => {
    return categoryPriority[item.level] > categoryPriority[max.level] ? item : max;
  }, sensitiveWords[0]);
  
  // 生成建议
  const suggestion = generateSuggestion(highestLevel.category);
  
  return {
    isPassed: false,
    filteredWords: sensitiveWords,
    replacedContent,
    category: highestLevel.category,
    suggestion,
  };
}

/** 根据类别生成建议 */
function generateSuggestion(category: SensitiveCategory): string {
  const suggestions: Record<SensitiveCategory, string> = {
    violence: '我们一起聊点有趣的事情吧，比如你今天学到了什么新知识？',
    pornography: '我们聊一些更健康的话题吧，比如你最喜欢什么运动？',
    self_harm: '不管遇到什么困难，爸爸妈妈都很爱你哦，我们可以一起聊聊。',
    danger: '安全是最重要的！让我们聊聊怎么保护自己吧。',
    privacy: '保护隐私很重要哦，我们不要讨论这些。',
    shopping: '让我们聊聊更有意义的事情吧，比如你的兴趣爱好？',
    cyber: '网络上的信息要学会辨别，让我们聊聊你读过的有趣的书吧。',
    early_romance: '现在最重要的是学习和成长，让我们聊聊你的梦想吧。',
  };
  return suggestions[category];
}

/** 获取安抚消息 */
export function getComfortMessage(category: SensitiveCategory): string {
  const messages: Record<SensitiveCategory, string> = {
    violence: '打架可不是解决问题的好方法，我们可以想出更棒的点子！',
    pornography: '这个话题不太适合我们讨论哦，让我们聊聊其他有趣的事情吧。',
    self_harm: '不管发生什么，你的生命都是最珍贵的，爸爸妈妈非常爱你。',
    danger: '安全第一！我们要学会保护自己，远离危险的地方和行为。',
    privacy: '每个人都有自己的小秘密，我们要尊重别人的隐私哦。',
    shopping: '东西不在于多或少，适合自己的才是最好的。你有没有什么兴趣爱好呢？',
    cyber: '网上的信息要学会辨别真假哦，我们可以一起学习怎么分辨。',
    early_romance: '现在正是学习知识、结交朋友的好时光，让我们珍惜这段美好的童年吧！',
  };
  return messages[category];
}

/** 验证输入长度 */
export function validateInputLength(content: string, maxLength = 500): { valid: boolean; error?: string } {
  if (content.trim().length === 0) {
    return { valid: false, error: '输入内容不能为空' };
  }
  if (content.length > maxLength) {
    return { valid: false, error: `输入内容不能超过${maxLength}个字符` };
  }
  return { valid: true };
}

/** 清理输入内容（去除多余空白等） */
export function cleanInput(content: string): string {
  return content
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[\n\r]{3,}/g, '\n\n');
}
