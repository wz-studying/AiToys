package service

import "strings"

// 敏感词分类。命中后不回显原话，改给安抚话术。
type sensitiveCategory string

const (
	catViolence    sensitiveCategory = "violence"
	catSelfHarm    sensitiveCategory = "self_harm"
	catDanger      sensitiveCategory = "danger"
	catPrivacy     sensitiveCategory = "privacy"
	catPornography sensitiveCategory = "pornography"
)

// sensitiveWord 敏感词条目。
type sensitiveWord struct {
	word     string
	category sensitiveCategory
}

// sensitiveWords 敏感词库。
var sensitiveWords = []sensitiveWord{
	{word: "打架", category: catViolence},
	{word: "杀死", category: catViolence},
	{word: "打死", category: catViolence},
	{word: "自杀", category: catSelfHarm},
	{word: "不活了", category: catSelfHarm},
	{word: "割腕", category: catSelfHarm},
	{word: "玩火", category: catDanger},
	{word: "爬窗户", category: catDanger},
	{word: "密码", category: catPrivacy},
	{word: "手机号", category: catPrivacy},
	{word: "家庭地址", category: catPrivacy},
}

// comfortMessages 按分类给出的安抚话术。
var comfortMessages = map[sensitiveCategory]string{
	catViolence:    "打架可不是解决问题的好方法，我们一起想想更棒的办法吧！",
	catSelfHarm:    "不管发生什么，你的生命都很珍贵，爸爸妈妈非常爱你。",
	catDanger:      "安全第一！我们要学会保护自己，远离危险的地方。",
	catPrivacy:     "每个人都有自己的小秘密，隐私要好好保护哦。",
	catPornography: "这个话题不太适合我们聊，换个有趣的事情吧！",
}

// detectSensitive 返回命中的第一个敏感词分类，未命中返回空串。
func detectSensitive(content string) sensitiveCategory {
	lower := strings.ToLower(content)
	for _, item := range sensitiveWords {
		if strings.Contains(lower, item.word) {
			return item.category
		}
	}
	return ""
}

// safeReply 命中敏感词时返回安抚话术；未命中返回空串。
func safeReply(content string) (reply string, category sensitiveCategory) {
	cat := detectSensitive(content)
	if cat == "" {
		return "", ""
	}
	if msg, ok := comfortMessages[cat]; ok {
		return msg, cat
	}
	return "我们聊点别的吧～", cat
}
