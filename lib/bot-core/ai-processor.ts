// lib/bot-core/ai-processor.ts
/**
 * AI内容处理器 - 处理重要内容，使用DeepSeek API进行深度分析
 */

import { getContentType } from "./router";

// AI处理结果
export interface AIProcessingResult {
  success: boolean;
  summary: string;
  tags: string[];
  type: string;
  aiAnalysis: any; // AI的完整分析结果
  processedAt: Date;
  costTokens?: number; // 消耗的token数量
}

// AI处理选项
export interface AIProcessingOptions {
  maxTokens?: number;
  temperature?: number;
  useCache?: boolean;
}

// 默认选项
const DEFAULT_OPTIONS: AIProcessingOptions = {
  maxTokens: 1000,
  temperature: 0.3,
  useCache: true,
};

// 根据内容类型构建不同的Prompt
function buildPromptForContent(content: string, contentType: string): string {
  const basePrompt = `请分析以下关于财税法合规的内容：

"${content}"

要求：`;

  switch (contentType) {
    case "policy":
      return `${basePrompt}
1. 用一句话概括核心政策要点。
2. 提取3-5个关键词（从"增值税"、"企业所得税"、"个人所得税"、"税务筹划"、"合规风险"等标准标签中选择）。
3. 判断政策的主要影响对象（小微企业、中型企业、大型企业、特定行业）。
4. 输出为JSON格式：{"summary": "政策摘要", "tags": ["关键词1", "关键词2"], "targetAudience": "影响对象", "keyPoints": ["要点1", "要点2"]}`;

    case "case":
      return `${basePrompt}
1. 用一句话概括案例的核心教训。
2. 提取3-5个风险关键词。
3. 分析案例涉及的主要风险类型（税务、财务、法律、合规）。
4. 输出为JSON格式：{"summary": "案例教训", "tags": ["风险关键词1", "风险关键词2"], "riskType": "风险类型", "recommendations": ["建议1", "建议2"]}`;

    case "risk":
      return `${basePrompt}
1. 用一句话概括风险核心。
2. 提取3-5个风险相关关键词。
3. 评估风险等级（高、中、低）。
4. 输出为JSON格式：{"summary": "风险摘要", "tags": ["风险关键词1", "风险关键词2"], "riskLevel": "风险等级", "preventiveMeasures": ["预防措施1", "预防措施2"]}`;

    default:
      return `${basePrompt}
1. 用一句话概括核心观点。
2. 提取3-5个关键词（从标准标签库中选择）。
3. 判断它更可能是一个"政策动态"、"风险案例"还是"解决方案思路"。
4. 输出为JSON格式：{"summary": "内容摘要", "tags": ["关键词1", "关键词2"], "category": "内容类型"}`;
  }
}

// 动态导入deepseek-service，避免循环依赖问题
let deepseekService: any = null;

async function getDeepSeekService() {
  if (!deepseekService) {
    // 从lib/services/deepseek-service导入
    deepseekService = await import("../services/deepseek-service");
  }
  return deepseekService;
}

// 主处理函数
export async function processContentWithAI(
  content: string,
  options: AIProcessingOptions = {}
): Promise<AIProcessingResult> {
  console.log(`🤖 AI处理器：开始处理重要内容，长度${content.length}字符`);

  const startTime = Date.now();
  const mergedOptions = { ...DEFAULT_OPTIONS, ...options };

  try {
    // 1. 确定内容类型
    const contentType = getContentType(content);

    // 2. 构建Prompt
    const prompt = buildPromptForContent(content, contentType);

    console.log(`📝 AI处理器：使用Prompt类型 ${contentType}`);

    // 3. 获取AI服务
    const deepseek = await getDeepSeekService();
    const aiFunction = deepseek.analyzeTextWithAI || deepseek.analyzeTextWithDeepSeek;

    if (!aiFunction) {
      throw new Error("DeepSeek服务中没有找到可用的AI分析函数");
    }

    // 4. 调用AI服务
    const aiResult = await aiFunction(prompt, {
      maxTokens: mergedOptions.maxTokens,
      temperature: mergedOptions.temperature,
    });

    // 5. 解析AI结果
    let aiAnalysis;
    try {
      aiAnalysis = JSON.parse(aiResult.content);
    } catch (parseError) {
      console.warn("AI返回的不是标准JSON，尝试提取信息");
      aiAnalysis = {
        rawResponse: aiResult.content,
        summary: aiResult.content.substring(0, 100) + "...",
      };
    }

    // 6. 准备返回结果
    const result: AIProcessingResult = {
      success: true,
      summary: aiAnalysis.summary || "AI分析完成",
      tags: aiAnalysis.tags || ["AI分析"],
      type: contentType,
      aiAnalysis,
      processedAt: new Date(),
      costTokens: aiResult.usage?.total_tokens || 0,
    };

    // 7. 记录处理时间
    const processTime = Date.now() - startTime;

    console.log(`✅ AI处理器：处理完成，用时${processTime}ms`);
    console.log(`   摘要：${result.summary}`);
    console.log(`   标签：${result.tags.join(", ")}`);
    console.log(`   Token消耗：${result.costTokens || "未知"}`);

    return result;
  } catch (error) {
    console.error(`❌ AI处理器错误：`, error);

    return {
      success: false,
      summary: "AI处理失败：" + (error as Error).message,
      tags: ["处理失败"],
      type: "error",
      aiAnalysis: { error: (error as Error).message },
      processedAt: new Date(),
    };
  }
}

// 带降级的AI处理（如果AI失败，降级到简单处理）
export async function processContentWithAIFallback(
  content: string,
  options: AIProcessingOptions = {}
): Promise<AIProcessingResult> {
  try {
    return await processContentWithAI(content, options);
  } catch (aiError) {
    console.warn("AI处理失败，降级到简单处理");

    // 动态导入简单处理器
    const simpleProcessor = await import("./simple-processor");
    const simpleResult = simpleProcessor.processSimpleContent(content);

    return {
      success: simpleResult.success,
      summary: `[降级处理] ${simpleResult.summary}`,
      tags: simpleResult.tags,
      type: simpleResult.type,
      aiAnalysis: { fallback: true, error: (aiError as Error).message },
      processedAt: simpleResult.processedAt,
    };
  }
}
