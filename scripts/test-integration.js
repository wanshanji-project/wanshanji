// scripts/test-integration.js
require('dotenv').config({ path: '.env.local' });

console.log('🚀 万山纪项目集成测试');
console.log('=====================\n');

// 显示配置（隐藏敏感信息）
const config = {
  DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY 
    ? `已设置 (${process.env.DEEPSEEK_API_KEY.substring(0, 5)}...)` 
    : '未设置',
  FEISHU_APP_ID: process.env.FEISHU_APP_ID || '未设置',
  FEISHU_APP_TOKEN: process.env.FEISHU_APP_TOKEN 
    ? `${process.env.FEISHU_APP_TOKEN.substring(0, 10)}...` 
    : '未设置',
  POLICY_TABLE_ID: process.env.POLICY_TABLE_ID || '未设置'
};

console.log('📋 当前配置:');
console.log('- DeepSeek API密钥:', config.DEEPSEEK_API_KEY);
console.log('- 飞书APP_ID:', config.FEISHU_APP_ID);
console.log('- 飞书APP_TOKEN:', config.FEISHU_APP_TOKEN);
console.log('- 政策表ID:', config.POLICY_TABLE_ID);
console.log('- 当前时间:', new Date().toLocaleString());

// 1. 测试DeepSeek API
async function testDeepSeek() {
  console.log('\n1. 测试DeepSeek API连接...');
  
  const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
  
  if (!DEEPSEEK_API_KEY || DEEPSEEK_API_KEY === 'your_deepseek_api_key_here') {
    console.log('❌ DeepSeek API密钥未配置或使用默认值');
    console.log('   请在 .env.local 文件中设置 DEEPSEEK_API_KEY=你的密钥');
    return false;
  }
  
  try {
    console.log('   正在调用DeepSeek API...');
    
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
            content: '你是万山纪项目的测试助手，请用一句话回复测试结果。'
          },
          {
            role: 'user',
            content: '请回复："DeepSeek API连接测试成功"。'
          }
        ],
        temperature: 0.1,
        max_tokens: 20
      })
    });

    if (response.ok) {
      const data = await response.json();
      const reply = data.choices[0].message.content;
      console.log(`✅ DeepSeek API测试成功`);
      console.log(`   AI回复: "${reply}"`);
      console.log(`   Token使用: ${data.usage?.total_tokens || '未知'}`);
      return true;
    } else {
      const errorText = await response.text();
      console.log(`❌ DeepSeek API测试失败: ${response.status} ${response.statusText}`);
      console.log(`   错误详情: ${errorText.substring(0, 100)}...`);
      return false;
    }
  } catch (error) {
    console.log(`❌ DeepSeek API连接错误: ${error.message}`);
    return false;
  }
}

// 2. 获取飞书访问令牌
async function getFeishuAccessToken() {
  try {
    const response = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: process.env.FEISHU_APP_ID,
        app_secret: process.env.FEISHU_APP_SECRET
      })
    });

    const data = await response.json();
    
    if (data.code === 0) {
      return {
        success: true,
        token: data.tenant_access_token,
        expire: data.expire
      };
    } else {
      return {
        success: false,
        error: `获取令牌失败: ${data.msg} (code: ${data.code})`
      };
    }
  } catch (error) {
    return {
      success: false,
      error: `网络错误: ${error.message}`
    };
  }
}

// 3. 测试飞书API连接
async function testFeishu() {
  console.log('\n2. 测试飞书API连接...');
  
  // 获取访问令牌
  console.log('   获取飞书访问令牌...');
  const tokenResult = await getFeishuAccessToken();
  
  if (!tokenResult.success) {
    console.log(`❌ ${tokenResult.error}`);
    return false;
  }
  
  const accessToken = tokenResult.token;
  console.log(`✅ 令牌获取成功，有效期: ${tokenResult.expire}秒`);
  
  // 测试读取权限
  console.log('   测试读取权限...');
  try {
    const readResponse = await fetch(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${process.env.FEISHU_APP_TOKEN}/tables/${process.env.POLICY_TABLE_ID}/records?page_size=1`,
      {
        headers: { 
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    const readData = await readResponse.json();
    
    if (readData.code === 0) {
      console.log(`✅ 飞书读取权限正常`);
      console.log(`   表格记录数: ${readData.data?.total || 0}`);
    } else {
      console.log(`❌ 飞书读取权限失败: ${readData.msg} (code: ${readData.code})`);
      return false;
    }
  } catch (error) {
    console.log(`❌ 读取测试错误: ${error.message}`);
    return false;
  }
  
  // 测试写入权限（使用已有的字段）
  console.log('   测试写入权限...');
  try {
    const testRecord = {
      fields: {
        'policy_id': `INTEGRATION_TEST_${Date.now()}`,
        'title': '集成测试记录 - ' + new Date().toLocaleTimeString(),
        'plain_language_summary': '这是通过集成测试脚本创建的数据，用于验证API写入功能。',
        'status': '草稿',
        'source_type': '测试',
        'tags': JSON.stringify(['集成测试', 'API验证'])
      }
    };
    
    const writeResponse = await fetch(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${process.env.FEISHU_APP_TOKEN}/tables/${process.env.POLICY_TABLE_ID}/records`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(testRecord)
      }
    );
    
    const writeData = await writeResponse.json();
    
    if (writeData.code === 0) {
      console.log(`✅ 飞书写入权限正常`);
      const recordId = writeData.data?.records?.[0]?.record_id;
      console.log(`   成功创建测试记录，记录ID: ${recordId}`);
      console.log(`   政策ID: ${testRecord.fields.policy_id}`);
      return true;
    } else {
      console.log(`❌ 飞书写入权限失败: ${writeData.msg} (code: ${writeData.code})`);
      
      // 详细错误分析
      if (writeData.code === 91403) {
        console.log(`   💡 问题分析: 权限不足 (Forbidden)`);
        console.log(`      请确保: 1) bitable:app权限已开通 2) 已发布新版本 3) 应用已安装到工作台`);
      } else if (writeData.code === 1254047) {
        console.log(`   💡 问题分析: 字段不存在或表格ID错误`);
      } else if (writeData.code === 1254048) {
        console.log(`   💡 问题分析: 字段类型不匹配`);
      }
      
      return false;
    }
  } catch (error) {
    console.log(`❌ 写入测试错误: ${error.message}`);
    return false;
  }
}

// 4. 测试语音录入API
async function testVoiceApi() {
  console.log('\n3. 测试语音录入API端点...');
  
  try {
    // 先测试API端点是否存在
    const testResponse = await fetch('http://localhost:3000/api/ingest/voice', {
      method: 'GET'
    });
    
    if (testResponse.ok) {
      const data = await testResponse.json();
      console.log(`✅ 语音API端点正常`);
      console.log(`   端点状态: ${data.message || '正常'}`);
      return true;
    } else {
      console.log(`❌ 语音API端点错误: ${testResponse.status} ${testResponse.statusText}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ 语音API测试错误: ${error.message}`);
    console.log(`   请确保开发服务器正在运行 (npm run dev)`);
    return false;
  }
}

// 5. 显示当前表格字段状态
async function showTableFields() {
  console.log('\n4. 检查表格字段状态...');
  
  try {
    const tokenResult = await getFeishuAccessToken();
    if (!tokenResult.success) {
      console.log(`   无法获取令牌，跳过字段检查`);
      return;
    }
    
    const response = await fetch(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${process.env.FEISHU_APP_TOKEN}/tables/${process.env.POLICY_TABLE_ID}/fields`,
      {
        headers: { 
          'Authorization': `Bearer ${tokenResult.token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    const data = await response.json();
    
    if (data.code === 0) {
      const fields = data.data?.items || [];
      console.log(`   表格字段数: ${fields.length}`);
      
      // 检查关键字段是否存在
      const requiredFields = ['policy_id', 'title', 'status', 'source_type', 'audio_transcript'];
      const existingFields = fields.map(f => f.field_name);
      
      console.log(`   关键字段检查:`);
      requiredFields.forEach(field => {
        if (existingFields.includes(field)) {
          console.log(`     ✅ ${field}`);
        } else {
          console.log(`     ❌ ${field} (缺失)`);
        }
      });
    } else {
      console.log(`   无法获取字段信息: ${data.msg}`);
    }
  } catch (error) {
    console.log(`   字段检查错误: ${error.message}`);
  }
}

// 主函数
async function main() {
  console.log('开始集成测试...\n');
  
  // 检查必要配置
  const missingConfigs = [];
  if (!process.env.DEEPSEEK_API_KEY || process.env.DEEPSEEK_API_KEY === 'your_deepseek_api_key_here') {
    missingConfigs.push('DEEPSEEK_API_KEY');
  }
  if (!process.env.FEISHU_APP_SECRET) {
    missingConfigs.push('FEISHU_APP_SECRET');
  }
  
  if (missingConfigs.length > 0) {
    console.log(`⚠️ 配置缺失: ${missingConfigs.join(', ')}`);
    console.log(`   请检查 .env.local 文件是否配置正确`);
  }
  
  // 运行测试
  const results = {
    deepseek: await testDeepSeek(),
    feishu: await testFeishu(),
    voiceApi: await testVoiceApi()
  };
  
  // 显示字段状态
  await showTableFields();
  
  // 总结
  console.log('\n' + '='.repeat(60));
  console.log('📊 集成测试总结');
  console.log('='.repeat(60));
  console.log(`DeepSeek API:   ${results.deepseek ? '✅ 通过' : '❌ 失败'}`);
  console.log(`飞书API连接:    ${results.feishu ? '✅ 通过' : '❌ 失败'}`);
  console.log(`语音API端点:    ${results.voiceApi ? '✅ 通过' : '❌ 失败'}`);
  console.log('='.repeat(60));
  
  if (results.deepseek && results.feishu && results.voiceApi) {
    console.log('\n🎉 恭喜！所有测试通过！');
    console.log('\n💡 下一步建议:');
    console.log('1. 访问 http://localhost:3000 测试语音录入功能');
    console.log('2. 使用"模拟录音"按钮测试完整流程');
    console.log('3. 检查飞书表格中是否成功创建记录');
  } else {
    console.log('\n⚠️ 存在测试失败的项目，需要修复后才能继续开发。');
    
    if (!results.feishu) {
      console.log('\n🔧 飞书权限问题解决方案:');
      console.log('1. 确保 bitable:app 权限已开通（权限管理页面）');
      console.log('2. 确认已发布新版本（版本管理与发布页面）');
      console.log('3. 在工作台更新应用（飞书工作台）');
      console.log('4. 检查表格字段名是否正确（特别是新增的字段）');
    }
    
    if (!results.deepseek) {
      console.log('\n🔧 DeepSeek问题解决方案:');
      console.log('1. 检查 .env.local 中的 DEEPSEEK_API_KEY 是否正确');
      console.log('2. 登录DeepSeek平台检查账户余额');
      console.log('3. 确保网络能正常访问 api.deepseek.com');
    }
    
    if (!results.voiceApi) {
      console.log('\n🔧 语音API问题解决方案:');
      console.log('1. 确保开发服务器正在运行: npm run dev');
      console.log('2. 检查端口3000是否被占用');
      console.log('3. 重启开发服务器试试');
    }
  }
  
  console.log('\n🏁 测试完成时间:', new Date().toLocaleString());
}

// 运行测试
main().catch(error => {
  console.error('测试过程中发生错误:', error);
  process.exit(1);
});