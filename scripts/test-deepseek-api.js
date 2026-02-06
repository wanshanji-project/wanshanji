// scripts/test-deepseek-api.js
require('dotenv').config({ path: '.env.local' });

console.log('🧪 DeepSeek API 测试开始...');
console.log('===========================');

// 从环境变量获取API密钥
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

if (!DEEPSEEK_API_KEY) {
  console.error('❌ 错误：未找到 DEEPSEEK_API_KEY 环境变量');
  console.log('请检查 .env.local 文件是否存在，并且包含 DEEPSEEK_API_KEY');
  process.exit(1);
}

console.log('✅ 找到API密钥');
console.log('密钥格式:', DEEPSEEK_API_KEY.startsWith('sk-') ? '正确（sk-开头）' : '错误（应以sk-开头）');
console.log('密钥长度:', DEEPSEEK_API_KEY.length, '字符');

// 如果使用的是默认密钥
if (DEEPSEEK_API_KEY === 'your_deepseek_api_key_here') {
  console.error('❌ 错误：使用的是默认密钥，请替换为真实的API密钥');
  process.exit(1);
}

// 测试文本
const testText = "最近很多老板在讨论家族信托的税务问题，实际上家族信托如果结构设计不当，可能会面临个人所得税和企业所得税的双重征税风险。";

console.log('\n📝 测试文本:', testText);
console.log('文本长度:', testText.length, '字符');

// 调用DeepSeek API
async function testDeepSeek() {
  try {
    console.log('\n🚀 开始调用DeepSeek API...');
    
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: '你是一位资深的财税法专家，擅长从口语化表达中提取结构化信息。请严格按照要求的格式输出JSON。'
          },
          {
            role: 'user',
            content: `请分析以下关于财税法的口语化文本。

原始文本："${testText}"

要求：
1. 用一句话概括核心观点（不超过50字）
2. 提取3-5个关键词
3. 判断它更可能是一个"政策动态"、"风险案例"还是"解决方案思路"
4. 输出格式必须是严格的JSON：
{
  "summary": "核心观点概括",
  "tags": ["关键词1", "关键词2", "关键词3"],
  "type": "政策动态|风险案例|解决方案思路"
}

请只返回JSON，不要有其他内容。`
          }
        ],
        temperature: 0.3,
        max_tokens: 500
      })
    });

    console.log('📡 API响应状态:', response.status, response.statusText);
    
    if (!response.ok) {
      if (response.status === 401) {
        console.error('❌ 错误：API密钥无效或已过期');
      } else if (response.status === 402) {
        console.error('❌ 错误：账户余额不足，请充值');
      } else if (response.status === 429) {
        console.error('❌ 错误：请求频率过高，请稍后重试');
      } else {
        console.error('❌ 错误：API调用失败，状态码:', response.status);
      }
      
      // 尝试读取错误详情
      try {
        const errorData = await response.json();
        console.error('错误详情:', JSON.stringify(errorData, null, 2));
      } catch (e) {
        console.error('无法读取错误详情');
      }
      
      process.exit(1);
    }

    const data = await response.json();
    console.log('✅ API调用成功！');
    
    // 提取响应内容
    const content = data.choices[0].message.content;
    console.log('\n🤖 AI响应内容:', content);
    
    // 尝试解析JSON
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        console.log('\n📊 解析后的JSON结果:');
        console.log(JSON.stringify(result, null, 2));
      }
    } catch (error) {
      console.warn('⚠️ 无法解析JSON，但API调用成功');
    }
    
    // 显示使用量
    if (data.usage) {
      console.log('\n💰 Token使用量:');
      console.log('- 提示词Tokens:', data.usage.prompt_tokens);
      console.log('- 完成Tokens:', data.usage.completion_tokens);
      console.log('- 总计Tokens:', data.usage.total_tokens);
      
      // 估算成本（近似值）
      const cost = (data.usage.total_tokens / 1000000) * 1; // 假设1元/百万tokens
      console.log('- 估算成本:', cost.toFixed(6), '元');
    }
    
    console.log('\n🎉 DeepSeek API测试完成！');
    
  } catch (error) {
    console.error('❌ 测试过程中发生错误:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.error('网络连接错误，请检查网络或代理设置');
    }
    process.exit(1);
  }
}

// 运行测试
testDeepSeek();