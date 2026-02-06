// lib/services/deepseek-service.ts
/**
 * DeepSeek AI服务
 */

const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

// AI响应接口
export interface AIResponse {
  content: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  error?: string;
}

// API调用选项
interface DeepSeekOptions {
  maxTokens?: number;
  temperature?: number;
  model?: string;
}

// 带缓存的AI调用
const aiCache = new Map<string, { result: AIResponse; timestamp: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10分钟缓存

// 清除过期缓存 - 修改为不使用迭代器
function cleanExpiredCache() {
  const now = Date.now();
  const keysToDelete: string[] = [];
  
  // 收集需要删除的键
  aiCache.forEach((value, key) => {
    if (now - value.timestamp > CACHE_TTL) {
      keysToDelete.push(key);
    }
  });
  
  // 删除过期缓存
  keysToDelete.forEach(key => {
    aiCache.delete(key);
  });
}

// 主分析函数
export async function analyzeTextWithAI(
  prompt: string,
  options: DeepSeekOptions = {}
): Promise<AIResponse> {
  // 检查API密钥
  if (!DEEPSEEK_API_KEY) {
    throw new Error('DeepSeek API密钥未配置，请设置DEEPSEEK_API_KEY环境变量');
  }

  // 清理缓存
  cleanExpiredCache();

  // 检查缓存
  const cacheKey = `${prompt}_${JSON.stringify(options)}`;
  const cached = aiCache.get(cacheKey);
  if (cached && options.model !== 'no-cache') {
    console.log(`💾 使用缓存结果`);
    return cached.result;
  }

  // 准备请求参数
  const requestBody = {
    model: options.model || 'deepseek-chat',
    messages: [
      {
        role: 'system',
        content: '你是一个专业的财税法合规顾问，擅长分析财务、税务、法律相关内容，并以JSON格式输出结构化结果。'
      },
      {
        role: 'user',
        content: prompt
      }
    ],
    max_tokens: options.maxTokens || 1000,
    temperature: options.temperature || 0.3,
    response_format: { type: 'json_object' }
  };

  console.log(`📤 发送AI请求，Prompt长度：${prompt.length}字符`);

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`DeepSeek API请求失败: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    const aiResponse: AIResponse = {
      content: data.choices[0]?.message?.content || '',
      usage: data.usage
    };

    // 缓存结果
    aiCache.set(cacheKey, { result: aiResponse, timestamp: Date.now() });

    return aiResponse;

  } catch (error) {
    console.error('❌ DeepSeek API调用失败:', error);
    throw error;
  }
}

// 为了兼容性，也导出analyzeTextWithDeepSeek
export const analyzeTextWithDeepSeek = analyzeTextWithAI;
