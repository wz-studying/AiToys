
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { boxShadowOf } from '@/styles/shadow';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';
// ============ 内容定义 (内联 from pages/Agreement/content) ============

export type AgreementSection = {
  title: string;
  paragraphs: string[];
};

export const AGREEMENT_EFFECTIVE_DATE = '2026年7月1日';
export const AGREEMENT_CONTACT_EMAIL = 'support@aitoys.example.com';

export const USER_AGREEMENT: AgreementSection[] = [
  {
    title: '服务说明',
    paragraphs: [
      '本《用户协议》（以下简称"本协议"）是您与 AiToys（以下简称"我们"）之间就使用 AiToys 智能陪伴玩具配套 App 所订立的协议。\n\n在使用我们的服务前，请仔细阅读本协议全部条款。一旦您开始使用我们的服务，即视为您已充分理解、知悉并同意接受本协议的全部内容。',
      '我们的服务包括但不限于：智能语音陪伴、习惯打卡、积分激励、勋章系统、儿童成长报告生成、家庭账号管理以及相关增值服务。我们会不断迭代产品功能，具体以 App 内实际提供的为准。',
    ],
  },
  {
    title: '账号注册与使用',
    paragraphs: [
      '您应当使用真实有效的信息注册账号，并对所提交信息的真实性、合法性承担全部责任。如信息发生变化，您应及时更新。',
      '您应妥善保管账号、密码及绑定的手机/邮箱，不应将其转让、出借或以其他方式提供给第三方使用。因您主动泄露或未尽妥善保管义务而导致的损失，由您本人承担。',
      '如发现账号被盗用、冒用或其他异常情况，请立即通过本协议末尾的联系方式与我们联系。',
    ],
  },
  {
    title: '用户行为规范',
    paragraphs: [
      '在使用我们的服务时，您承诺不从事下列行为：',
      '1. 发布违反国家法律法规、危害国家安全、宣扬恐怖主义、煽动民族仇恨、传播淫秽色情等内容；\n2. 侵犯我们或任何第三方的合法权益，包括但不限于知识产权、商业秘密、肖像权、隐私权等；\n3. 利用服务从事任何非法交易或欺诈行为；\n4. 干扰服务的正常运行，包括但不限于恶意刷量、攻击服务器、传播病毒、滥用 API 接口等；\n5. 通过技术手段伪造数据或干扰儿童成长报告、勋章、积分等数据真实性。',
      '如我们发现或有合理理由怀疑您违反上述规范，我们有权采取警告、限制功能、暂停或终止服务、追究法律责任等措施。',
    ],
  },
  {
    title: '知识产权',
    paragraphs: [
      '我们提供的 App、文字、图片、音视频、代码、商标、UI 元素等所有内容，其知识产权均归我们或合法授权方所有，受法律法规保护。',
      '未经我们书面许可，您不得复制、修改、传播、衍生上述内容，或将其用于商业用途。',
    ],
  },
  {
    title: '免责声明',
    paragraphs: [
      '请您理解，服务将按"现状"提供。我们会尽商业上合理的努力保障服务的稳定与安全，但不对以下情形承担责任：',
      '1. 因不可抗力（包括但不限于自然灾害、网络中断、电信管制、政府行为）导致的服务中断或数据丢失；\n2. 因您的设备故障、网络环境或第三方原因造成的服务异常；\n3. 因您违反本协议或操作不当导致的损失。',
      '在法律允许的范围内，我们对您承担的最高责任不超过您就本服务向我们支付的费用（如有）。',
    ],
  },
  {
    title: '协议修改',
    paragraphs: [
      '我们有权根据法律法规变更、产品迭代等情况适时修订本协议。修订后的协议将在 App 内显著位置公示，并在生效前以合理方式提前通知您。',
      '如您不同意修订后的协议内容，您可以选择停止使用我们的服务；如您继续使用，则视为接受修订。',
    ],
  },
  {
    title: '联系方式',
    paragraphs: [
      '如您对本协议或我们的服务有任何疑问、意见或建议，可通过以下方式联系我们：',
      `邮箱：${AGREEMENT_CONTACT_EMAIL}\n我们将在 15 个工作日内予以回复。`,
    ],
  },
];

export const PRIVACY_POLICY: AgreementSection[] = [
  {
    title: '信息收集',
    paragraphs: [
      '我们严格遵循"最小必要"原则，仅收集为您提供服务所必需的信息。具体包括：',
      '1. 账号信息：您在注册/登录时提供的用户名、邮箱、手机号、昵称、密码（加密存储）；\n2. 设备与使用信息：设备型号、操作系统版本、App 版本、网络状态、崩溃日志，用于问题诊断与服务质量提升；\n3. 使用行为信息：习惯打卡记录、积分与勋章数据、儿童成长周报输入项，用于为您提供个性化内容；\n4. 智能陪伴对话内容：您与玩具/App 之间的对话音频与文本，用于服务响应与质量改进。',
      '我们不会收集与服务无关的个人信息。如未来需要扩展收集范围，我们将重新取得您的同意。',
    ],
  },
  {
    title: '信息使用',
    paragraphs: [
      '我们仅在以下目的范围内使用您的信息：',
      '1. 提供、维护并改进我们的服务；\n2. 响应您的咨询、请求或投诉；\n3. 进行安全监测、风险识别与反欺诈保护；\n4. 在取得您同意后，向您推送与产品相关的通知；\n5. 履行法律法规规定的义务。',
      '我们承诺不会将您的个人信息用于个性化广告投放或出售给第三方用于商业营销。',
    ],
  },
  {
    title: '信息存储与保护',
    paragraphs: [
      '您的个人信息原则上存储于中华人民共和国境内，法律法规另有规定的除外。我们采用业界通行的安全措施保护您的信息，包括但不限于传输加密、存储加密、权限分级、操作审计等。',
      '我们仅在为提供您服务所必需的期间保留您的个人信息，法律法规另有规定的从其规定。账号注销后，我们将在合理期限内对您的个人信息进行删除或匿名化处理，但法律法规要求保留的记录除外。',
    ],
  },
  {
    title: '儿童个人信息保护',
    paragraphs: [
      '我们深知儿童个人信息保护的重要性，特别承诺：',
      '1. 本产品面向 14 岁以下儿童使用，使用前须由其监护人（即家长账号持有人）阅读本协议并同意；\n2. 我们仅收集为实现儿童智能陪伴、儿童习惯培养、儿童成长报告生成等功能所必需的最小化信息；\n3. 我们不会基于儿童个人信息进行商业营销、行为画像或定向推送；\n4. 监护人有权随时查看、更正或删除儿童相关个人信息，操作路径见 App 内"个人中心 → 孩子管理"；\n5. 如发现违反本保护原则的收集或使用行为，监护人可通过本协议末尾的联系方式投诉，我们将在 5 个工作日内响应。',
    ],
  },
  {
    title: '用户权利',
    paragraphs: [
      '依据法律法规，您对自己的个人信息享有以下权利：',
      '1. 查询与访问：您可在 App 内查看您的账号信息、使用记录、儿童相关数据；\n2. 更正与补充：如信息有误或发生变化，您可自行修改或联系我们协助修改；\n3. 删除与注销：您可随时清除数据或注销账号，操作路径见 App 内"设置 → 注销账号"；\n4. 撤回授权：您可撤回此前作出的同意，撤回不影响撤回前已经进行的处理；\n5. 投诉与申诉：如认为我们违反法律法规或本协议，您可向我们投诉或向网信、市场监管部门举报。',
    ],
  },
  {
    title: '第三方共享与披露',
    paragraphs: [
      '我们原则上不会与第三方共享您的个人信息，但以下情形除外：\n1. 事先取得您的明确同意；\n2. 与为我们提供基础设施服务的供应商（如云服务、推送服务、短信服务）共享必要信息，且其负有保密义务；\n3. 根据法律法规规定或行政、司法机关的合法要求。',
    ],
  },
  {
    title: '联系方式',
    paragraphs: [
      '如您对本政策或您的个人信息保护有任何疑问、意见或投诉，可通过以下方式联系我们：',
      `邮箱：${AGREEMENT_CONTACT_EMAIL}\n我们将在 15 个工作日内予以回复。`,
    ],
  },
];

export type AgreementType = 'user' | 'privacy';

function getAgreementMeta(type: AgreementType): {
  title: string;
  sections: AgreementSection[];
} {
  if (type === 'privacy') {
    return { title: '隐私政策', sections: PRIVACY_POLICY };
  }
  return { title: '用户协议', sections: USER_AGREEMENT };
}

// ============ 页面组件 ============

function isAgreementType(v: unknown): v is AgreementType {
  return v === 'user' || v === 'privacy';
}

export default function AgreementPage() {
  const styles = useStyles();

  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();

  const type: AgreementType = isAgreementType(params.type) ? params.type : 'user';
  const meta = useMemo(() => getAgreementMeta(type), [type]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* 顶部导航 */}
      <View style={styles.header}>
        <Text
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
        >
          ‹
        </Text>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {meta.title}
        </Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* 头部标题区 */}
        <View style={styles.heroBlock}>
          <Text style={styles.heroTitle}>{meta.title}</Text>
          <Text style={styles.heroEffective}>
            生效日期：{AGREEMENT_EFFECTIVE_DATE}
          </Text>
          <Text style={styles.heroIntro}>
            {type === 'privacy'
              ? '我们深知个人信息的重要性，本政策说明我们如何收集、使用、存储和保护您与孩子的信息。'
              : '本协议是您与 AiToys 之间就使用 App 及配套服务订立的协议，请仔细阅读。'}
          </Text>
        </View>

        {/* 章节 */}
        {meta.sections.map((section, idx) => (
          <View key={`${type}-${idx}`} style={styles.section}>
            <Text style={styles.sectionTitle}>
              第{idx + 1}条 · {section.title}
            </Text>
            {section.paragraphs.map((p, pIdx) => (
              <Text key={pIdx} style={styles.paragraph}>
                {p}
              </Text>
            ))}
          </View>
        ))}

        {/* 底部声明 */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {type === 'privacy'
              ? '感谢您对我们的信任。我们将持续努力，保障您与孩子的信息安全与体验品质。'
              : '感谢您选择 AiToys，让我们陪孩子一起成长。'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.cardAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
    backgroundColor: c.card,
  },
  backBtn: {
    width: 36,
    fontSize: 30,
    lineHeight: 34,
    color: c.textPrimary,
    textAlign: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
  },
  headerPlaceholder: { width: 36 },

  scroll: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },

  heroBlock: {
    backgroundColor: c.card,
    borderRadius: 14,
    padding: 20,
    marginBottom: 16,
    ...Platform.select({
      web: { boxShadow: boxShadowOf({ y: 3, blur: 9, color: c.textPrimary, opacity: 0.06 }) },
      default: {
        boxShadow: boxShadowOf({ y: 4, blur: 12, color: c.textPrimary, opacity: 0.06 }),
        elevation: 2,
      },
    }),
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: c.textPrimary,
    marginBottom: 6,
  },
  heroEffective: {
    fontSize: 12,
    color: c.textSecondary,
    marginBottom: 12,
  },
  heroIntro: {
    fontSize: 14,
    lineHeight: 22,
    color: c.textPrimary,
  },

  section: {
    backgroundColor: c.card,
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: c.textPrimary,
    marginBottom: 10,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 24,
    color: c.textPrimary,
    marginBottom: 8,
  },

  footer: {
    marginTop: 16,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 13,
    color: c.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});

const useStyles = createThemedStyles(makeStyles);
