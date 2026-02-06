// scripts/test-env-fix.js
// 修复环境变量加载问题

const fs = require('fs');
const path = require('path');

console.log('🔍 检查环境变量加载问题...');
console.log('当前工作目录:', process.cwd());

// 方法1：直接读取 .env.local 文件
const envLocalPath = path.join(__dirname, '..', '.env.local');
console.log('\n📁 检查 .env.local 文件:');
if (fs.existsSync(envLocalPath)) {
  console.log('✅ 文件存在:', envLocalPath);
  const content = fs.readFileSync(envLocalPath, 'utf8');
  console.log('文件内容:');
  console.log(content);
  
  // 解析环境变量
  const envVars = {};
  content.split('\n').forEach(line => {
    if (line.trim() && !line.startsWith('#')) {
      const [key, ...valueParts] = line.split('=');
      if (key && valueParts.length > 0) {
        envVars[key.trim()] = valueParts.join('=').trim();
      }
    }
  });
  
  console.log('\n📋 解析的环境变量:');
  console.log('FEISHU_APP_ID:', envVars.FEISHU_APP_ID ? `${envVars.FEISHU_APP_ID.substring(0, 10)}...` : '未设置');
  console.log('FEISHU_APP_SECRET:', envVars.FEISHU_APP_SECRET ? '已设置（隐藏）' : '未设置');
  console.log('FEISHU_APP_TOKEN:', envVars.FEISHU_APP_TOKEN ? `${envVars.FEISHU_APP_TOKEN.substring(0, 10)}...` : '未设置');
  console.log('POLICY_TABLE_ID:', envVars.POLICY_TABLE_ID || '未设置');
  
  // 手动设置环境变量
  Object.assign(process.env, envVars);
  
} else {
  console.log('❌ 文件不存在:', envLocalPath);
}

console.log('\n🚀 开始测试飞书API连接...');

// 测试飞书API
async function testFeishu() {
  try {
    console.log('\n1. 测试获取 tenant_access_token...');
    
    const response = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: process.env.FEISHU_APP_ID,
        app_secret: process.env.FEISHU_APP_SECRET,
      }),
    });

    const data = await response.json();
    console.log('响应:', JSON.stringify(data, null, 2));
    
    if (data.code === 0) {
      console.log('✅ 获取token成功!');
      console.log(`Token: ${data.tenant_access_token.substring(0, 20)}...`);
      console.log(`过期时间: ${data.expire}秒`);
      return data.tenant_access_token;
    } else {
      console.log(`❌ 获取token失败 (错误码: ${data.code}): ${data.msg}`);
      
      if (data.code === 10003) {
        console.log('\n💡 10003错误分析:');
        console.log('1. App ID 或 App Secret 错误');
        console.log('2. 检查 .env.local 文件中的值是否正确');
        console.log('3. 检查是否有空格或特殊字符');
        console.log('4. 尝试在飞书开放平台重新获取App Secret');
      }
      return null;
    }
  } catch (error) {
    console.log('❌ 请求失败:', error.message);
    return null;
  }
}

testFeishu().catch(console.error);