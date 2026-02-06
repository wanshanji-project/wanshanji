// lib/bot-core/router.ts
/**
 * 智能路由器 - 决定内容处理方式
 * 规则：重要内容 → AI处理，普通内容 → 简单处理
 */

// 重要关键词列表（触发AI处理的词汇）
const IMPORTANT_KEYWORDS = [
  // 财务相关
  "增值税", "企业所得税", "个人所得税", "财务报表", "审计", "财务风险",
  "成本控制", "预算管理", "现金流", "投资回报", "财务规划",

  // 税务相关
  "税务筹划", "税务风险", "税务合规", "税收优惠", "税务稽查",
  "出口退税", "增值税发票", "税务申报", "跨境税务",

  // 法律相关
  "公司法", "合同法", "劳动法", "知识产权", "法律风险",
  "诉讼", "仲裁", "合规管理", "法律顾问",

  // 高风险词汇
  "风险", "合规", "违法", "违规", "罚款", "处罚", "法律诉讼",
  "刑事责任", "民事赔偿", "行政处罚",

  // 商业模式关键
  "股权", "融资", "上市", "并购", "重组", "破产清算",
  "商业模式", "战略规划", "市场风险",
];

// 普通关键词列表（可以简单处理）
const NORMAL_KEYWORDS = [
  "日常", "办公", "行政", "会议", "沟通", "团队", "管理",
  "培训", "学习", "分享", "经验", "建议", "提醒",
  "通知", "公告", "计划", "总结", "报告",
];

// 判断内容是否重要（需要AI处理）
export function shouldUseAI(content: string): boolean {
  const lowerContent = content.toLowerCase();

  // 规则1：包含重要关键词
  const hasImportantKeyword = IMPORTANT_KEYWORDS.some((keyword) =>
    content.includes(keyword)
  );

  if (hasImportantKeyword) {
    console.log(`📊 路由判断：包含重要关键词，使用AI处理`);
    return true;
  }

  // 规则2：内容长度超过200字（可能是详细分析）
  if (content.length > 200) {
    console.log(`📊 路由判断：内容较长(${content.length}字)，使用AI处理`);
    return true;
  }

  // 规则3：包含问号（可能是问题咨询）
  if (content.includes("？") || content.includes("?")) {
    console.log(`📊 路由判断：包含问题，使用AI处理`);
    return true;
  }

  // 规则4：包含数字和百分比（可能是财务数据）
  const hasNumbersAndPercent = /\d+%/.test(content) || /\d+万/.test(content) || /\d+元/.test(content);
  if (hasNumbersAndPercent) {
    console.log(`📊 路由判断：包含财务数据，使用AI处理`);
    return true;
  }

  console.log(`📊 路由判断：普通内容，使用简单处理`);
  return false;
}

// 获取内容类型
export function getContentType(content: string): string {
  if (content.includes("政策") || content.includes("法规") || content.includes("通知")) {
    return "policy";
  } else if (content.includes("案例") || content.includes("例子") || content.includes("实例")) {
    return "case";
  } else if (content.includes("风险") || content.includes("问题") || content.includes("挑战")) {
    return "risk";
  } else if (content.includes("工具") || content.includes("方法") || content.includes("解决方案")) {
    return "tool";
  } else {
    return "topic";
  }
}

// 路由决策接口
export interface RoutingDecision {
  useAI: boolean;
  contentType: string;
  confidence: number;
  reason: string;
}

// 完整路由决策
export function makeRoutingDecision(content: string): RoutingDecision {
  const useAI = shouldUseAI(content);
  const contentType = getContentType(content);

  let confidence = 0.7; // 基础置信度
  let reason = "";

  if (useAI) {
    reason = "内容包含财税法关键信息，需要深度分析";
    confidence = 0.85;
  } else {
    reason = "普通内容，适合简单分类处理";
    confidence = 0.9;
  }

  return {
    useAI,
    contentType,
    confidence,
    reason,
  };
}
