require('dotenv').config({ path: '.env.local' });
const fs = require('fs');
const path = require('path');

console.log('🔍 检查.env.local文件配置');
console.log('='.repeat(60));

// 1. 检查文件是否存在
const envPath = path.join(__dirname, '..', '.env.local');
console.log(`1. 检查文件路径: ${envPath}`);

if (fs.existsSync(envPath)) {
  console.log('✅ 文件存在');
  
  // 2. 读取文件内容
  const content = fs.readFileSync(envPath, 'utf8');
  console.log(`2. 文件大小: ${content.length} 字符`);
  
  // 3. 显示内容（隐藏敏感信息）
  console.log('3. 文件内容:');
  console.log('-' .repeat(40));
  
  const lines = content.split('\n');
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...values] = trimmed.split('=');
      const value = values.join('=');
      
      // 隐藏敏感信息的部分内容
      let displayValue = value;
      if (key.includes('SECRET') || key.includes('KEY') || key.includes('TOKEN')) {
        if (value.length > 8) {
          displayValue = value.substring(0, 4) + '****' + value.substring(value.length - 4);
        }
      }
      
      console.log(`   ${index + 1}. ${key}=${displayValue}`);
    }
  });
  
  console.log('-' .repeat(40));
  
  // 4. 检查必须的变量
  const requiredVars = [
    'FEISHU_APP_SECRET',
    'FEISHU_APP_TOKEN',
    'DEEPSEEK_API_KEY'
  ];
  
  console.log('4. 检查必要变量:');
  const envVars = {};
  lines.forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, value] = trimmed.split('=');
      if (key && value) {
        envVars[key.trim()] = value.trim();
      }
    }
  });
  
  let allPresent = true;
  requiredVars.forEach(varName => {
    if (envVars[varName]) {
      console.log(`   ✅ ${varName}: 已设置`);
    } else {
      console.log(`   ❌ ${varName}: 未设置`);
      allPresent = false;
    }
  });
  
  // 5. 测试process.env读取
  console.log('\n5. 测试process.env读取:');
  console.log('   当前工作目录:', process.cwd());
  console.log('   NODE_ENV:', process.env.NODE_ENV);
  console.log('   FEISHU_APP_ID 存在:', !!process.env.FEISHU_APP_ID);
  console.log('   FEISHU_APP_SECRET 存在:', !!process.env.FEISHU_APP_SECRET);
  console.log('   FEISHU_APP_TOKEN 存在:', !!process.env.FEISHU_APP_TOKEN);
  
} else {
  console.log('❌ 文件不存在');
  console.log('请确保文件在: E:\\wanshanji-project\\.env.local');
}

console.log('='.repeat(60));