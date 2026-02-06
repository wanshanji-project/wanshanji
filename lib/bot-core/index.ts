// lib/bot-core/index.ts
/**
 * 机器人核心模块 - 主入口
 * 提供混合模式的内容处理：智能路由 + AI/简单处理
 */

import { makeRoutingDecision, RoutingDecision } from "./router";
import { processSimpleContent, SimpleProcessingResult } from "./simple-processor";
import { processContentWithAI, AIProcessingResult, processContentWithAIFallback } from "./ai-processor";

// 处理请求的选项
export interface ProcessRequestOptions {
  forceAI?: boolean;        // 强制使用AI处理
  forceSimple?: boolean;    // 强制使用简单处理
  aiOptions?: any;          // AI处理选项
}

// 处理结果
export interface ProcessResult {
  requestId: string;
  routing: RoutingDecision;
  result: SimpleProcessingResult | AIProcessingResult;
  timestamp: Date;
  cost?: {
    tokensUsed?: number;
    estimatedCost?: number;
  };
}

// 生成请求ID
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
}

// 主处理函数
export async function processContent(
  content: string,
  options: ProcessRequestOptions = {}
): Promise<ProcessResult> {
  const requestId = generateRequestId();
  const startTime = Date.now();
  
  console.log(`🚀 开始处理请求 ${requestId}`);
  console.log(`📝 内容长度: ${content.length}字符`);

  try {
    // 1. 智能路由决策
    let routingDecision: RoutingDecision;
    
    if (options.forceAI) {
      routingDecision = {
        useAI: true,
        contentType: "forced_ai",
        confidence: 1.0,
        reason: "强制使用AI处理",
      };
    } else if (options.forceSimple) {
      routingDecision = {
        useAI: false,
        contentType: "forced_simple",
        confidence: 1.0,
        reason: "强制使用简单处理",
      };
    } else {
      routingDecision = makeRoutingDecision(content);
    }

    console.log(`🎯 路由决策: ${routingDecision.reason}`);
    console.log(`   AI处理: ${routingDecision.useAI}`);
    console.log(`   置信度: ${routingDecision.confidence}`);

    // 2. 根据决策选择处理方式
    let result: SimpleProcessingResult | AIProcessingResult;
    let cost = {};

    if (routingDecision.useAI) {
      // 使用AI处理
      const aiResult = await processContentWithAIFallback(content, options.aiOptions);
      result = aiResult;
      
      if (aiResult.costTokens) {
        cost = {
          tokensUsed: aiResult.costTokens,
          estimatedCost: (aiResult.costTokens / 1000) * 0.01, // 假设每1K tokens成本0.01元
        };
      }
    } else {
      // 使用简单处理
      result = processSimpleContent(content);
    }

    // 3. 计算处理时间
    const processTime = Date.now() - startTime;

    // 4. 返回结果
    const finalResult: ProcessResult = {
      requestId,
      routing: routingDecision,
      result,
      timestamp: new Date(),
      cost: Object.keys(cost).length > 0 ? cost : undefined,
    };

    console.log(`✅ 请求 ${requestId} 处理完成，用时 ${processTime}ms`);
    return finalResult;

  } catch (error) {
    console.error(`❌ 请求 ${requestId} 处理失败:`, error);
    
    // 返回错误结果
    const errorResult: ProcessResult = {
      requestId,
      routing: {
        useAI: false,
        contentType: "error",
        confidence: 0,
        reason: "处理过程中发生错误",
      },
      result: {
        success: false,
        summary: "处理失败: " + (error as Error).message,
        tags: ["处理失败"],
        type: "error",
        processedAt: new Date(),
      },
      timestamp: new Date(),
    };

    return errorResult;
  }
}

// 批量处理内容
export async function batchProcessContents(
  contents: string[],
  options: ProcessRequestOptions = {}
): Promise<ProcessResult[]> {
  console.log(`📦 开始批量处理 ${contents.length} 条内容`);
  
  const results: ProcessResult[] = [];
  
  for (let i = 0; i < contents.length; i++) {
    console.log(`🔄 处理第 ${i + 1}/${contents.length} 条`);
    const result = await processContent(contents[i], options);
    results.push(result);
  }
  
  console.log(`✅ 批量处理完成，成功 ${results.filter(r => r.result.success).length}/${contents.length} 条`);
  return results;
}

// 健康检查
export function healthCheck() {
  return {
    status: "healthy",
    module: "bot-core",
    timestamp: new Date().toISOString(),
    features: ["智能路由", "AI处理", "简单处理", "混合模式"],
    version: "1.0.0",
  };
}

// 导出所有类型和函数
export * from "./router";
export * from "./simple-processor";
export * from "./ai-processor";
