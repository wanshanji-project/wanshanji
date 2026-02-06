// lib/utils/index.ts
/**
 * 工具函数
 */

// 生成唯一的policy_id
export function generatePolicyId(): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `P${timestamp}${random}`;
}

// 格式化日期
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toISOString().split('T')[0];
}

// 验证内容
export function validateContent(content: string): boolean {
  return content && content.trim().length > 0;
}

// 提取关键词
export function extractKeywords(text: string, keywords: string[]): string[] {
  const found: string[] = [];
  keywords.forEach(keyword => {
    if (text.includes(keyword)) {
      found.push(keyword);
    }
  });
  return found;
}
