// lib/bot-core/simple-processor.ts
/**
 * 简单内容处理器 - 处理普通内容，无需AI，节省成本
 */

import { getContentType } from "./router";

// 简单内容处理结果
export interface SimpleProcessingResult {
  success: boolean;
  summary: string;
  tags: string[];
  type: string;
  processedAt: Date;
}

// 预定义的标签库
const TAG_LIBRARY = {
  policy: ["政策动态", "法规解读", "税务公告", "财政政策"],
  case: ["风险案例", "企业故事", "教训总结", "成功经验"],
  risk: ["税务风险", "财务风险", "法律风险", "合规风险"],
  tool: ["实用工具", "方法技巧", "操作指南", "模板分享"],
  topic: ["行业话题", "商业思考", "管理心得", "创业感悟"],
};

// 提取关键词的简单方法
function extractSimpleKeywords(content: string, contentType: string): string[] {
  const keywords: string[] = [];
  const contentLower = content.toLowerCase();

  // 根据内容类型添加基础标签
  if (TAG_LIBRARY[contentType as keyof typeof TAG_LIBRARY]) {
    const tags = TAG_LIBRARY[contentType as keyof typeof TAG_LIBRARY];
    keywords.push(tags[0]); // 添加第一个标签
  }

  // 添加一些通用标签
  if (content.includes("小企业") || content.includes("中小企业") || content.includes("创业")) {
    keywords.push("中小企业");
  }

  if (content.includes("老板") || content.includes("企业家") || content.includes("创始人")) {
    keywords.push("企业家视角");
  }

  if (content.includes("2024") || content.includes("今年") || content.includes("最新")) {
    keywords.push("最新动态");
  }

  // 确保至少有1-3个标签
  if (keywords.length === 0) {
    keywords.push("日常记录", "灵感收集");
  }

  return keywords.slice(0, 3); // 最多返回3个标签
}

// 生成简单摘要
function generateSimpleSummary(content: string, contentType: string): string {
  const sentences = content.split(/[。！？.!?]/).filter((s) => s.trim().length > 0);

  if (sentences.length === 0) {
    return "记录了新的灵感或想法";
  }

  // 使用第一句话作为摘要
  let summary = sentences[0].trim();

  // 如果第一句话太长，截断
  if (summary.length > 50) {
    summary = summary.substring(0, 50) + "...";
  }

  // 根据内容类型添加前缀
  switch (contentType) {
    case "policy":
      return `政策相关：${summary}`;
    case "case":
      return `案例记录：${summary}`;
    case "risk":
      return `风险关注：${summary}`;
    case "tool":
      return `工具方法：${summary}`;
    default:
      return `灵感记录：${summary}`;
  }
}

// 主处理函数
export function processSimpleContent(content: string): SimpleProcessingResult {
  console.log(`🔄 简单处理器：开始处理内容，长度${content.length}字符`);

  const startTime = Date.now();

  try {
    // 1. 确定内容类型
    const contentType = getContentType(content);

    // 2. 生成摘要
    const summary = generateSimpleSummary(content, contentType);

    // 3. 提取标签
    const tags = extractSimpleKeywords(content, contentType);

    // 4. 记录处理时间
    const processTime = Date.now() - startTime;

    console.log(`✅ 简单处理器：处理完成，用时${processTime}ms`);
    console.log(`   摘要：${summary}`);
    console.log(`   标签：${tags.join(", ")}`);
    console.log(`   类型：${contentType}`);

    return {
      success: true,
      summary,
      tags,
      type: contentType,
      processedAt: new Date(),
    };
  } catch (error) {
    console.error(`❌ 简单处理器错误：`, error);

    return {
      success: false,
      summary: "处理失败：" + (error as Error).message,
      tags: ["处理失败"],
      type: "error",
      processedAt: new Date(),
    };
  }
}

// 批量处理简单内容
export function batchProcessSimpleContents(contents: string[]): SimpleProcessingResult[] {
  return contents.map((content) => processSimpleContent(content));
}
