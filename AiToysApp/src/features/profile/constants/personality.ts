/** AI 性格选项与小智状态文案 */
export type Personality = 'scholar' | 'funny' | 'gentle';

export interface PersonalityOption {
  key: Personality;
  emoji: string;
  title: string;
  desc: string;
  previewText: string;
}

export const PERSONALITIES: PersonalityOption[] = [
  {
    key: 'scholar',
    emoji: '📚',
    title: '博学哥哥',
    desc: '爱讲知识，耐心回答"为什么"，带着孩子探索世界',
    previewText: '小明，你知道吗？星星其实比太阳还要大呢！',
  },
  {
    key: 'funny',
    emoji: '🎈',
    title: '搞笑伙伴',
    desc: '爱开玩笑，脑洞大开，是小明的开心果',
    previewText: '哈哈哈，小明，如果小智会跳舞，一定是这样的——',
  },
  {
    key: 'gentle',
    emoji: '💕',
    title: '温柔姐姐',
    desc: '爱安慰人，说话轻柔，是孩子最暖心的依靠',
    previewText: '没关系的小明，小智陪着你，我们一起来想办法好不好？',
  },
];
