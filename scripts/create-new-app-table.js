// scripts/create-new-app-table.js
// 使用新应用创建新的多维表格

const fs = require('fs');
const path = require('path');

// 配置新应用的凭证（先在这里填写，稍后更新到.env.local）
const NEW_APP_CONFIG = {
  appId: 'ccli_a90ec0aa6cf89cc6', // 替换为你的新App ID
  appSecret: 'b4RXeQRMvfbdjL1cXQhBXdUb8gg1j2rJ', // 替换为你的新App Secret
};

// 检查是否已填写凭证
if (NEW_APP_CONFIG.appId.startsWith('cli_') && NEW_APP_CONFIG.appSecret.length > 10) {
  console.log('🔐 使用新应用凭证创建表格...');
  createTableWithNewApp();
} else {
  console.log('❌ 请先更新脚本中的新应用凭证');
  console.log('1. 打开 scripts/create-new-app-table.js');
  console.log('2. 更新 NEW_APP_CONFIG 中的 appId 和 appSecret');
  console.log('3. 重新运行此脚本');
}

async function createTableWithNewApp() {
  console.log('🆕 使用新应用创建多维表格...');
  
  // 1. 获取访问令牌
  const tokenResponse = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      app_id: NEW_APP_CONFIG.appId,
      app_secret: NEW_APP_CONFIG.appSecret,
    }),
  });

  const tokenData = await tokenResponse.json();
  
  if (tokenData.code !== 0) {
    console.error('❌ 获取token失败:', tokenData);
    return;
  }
  
  const token = tokenData.tenant_access_token;
  console.log('✅ 获取新应用token成功');
  
  // 2. 创建多维表格应用
  console.log('创建多维表格应用...');
  const createAppResponse = await fetch('https://open.feishu.cn/open-apis/bitable/v1/apps', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: '万山纪核心数据库_新',
    }),
  });
  
  const appData = await createAppResponse.json();
  console.log('创建应用响应:', JSON.stringify(appData, null, 2));
  
  if (appData.code === 0) {
    const newAppToken = appData.data.app.app_token;
    console.log('🎉 创建多维表格应用成功！');
    console.log(`新App Token: ${newAppToken}`);
    console.log(`应用名称: ${appData.data.app.name}`);
    
    // 3. 在新应用中创建表格（政策表）
    console.log('\n📋 创建政策表...');
    const createTableResponse = await fetch(`https://open.feishu.cn/open-apis/bitable/v1/apps/${newAppToken}/tables`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        table: {
          name: '政策法规表 (fact_policy)',
        }
      }),
    });
    
    const tableData = await createTableResponse.json();
    console.log('创建表格响应:', JSON.stringify(tableData, null, 2));
    
    if (tableData.code === 0) {
      const newTableId = tableData.data.table.table_id;
      console.log('🎉 创建表格成功！');
      console.log(`新表格ID: ${newTableId}`);
      console.log(`表格名称: ${tableData.data.table.name}`);
      
      // 4. 添加字段（按B1模型）
      console.log('\n📝 添加字段结构...');
      const fieldsToAdd = [
        { field_name: 'policy_id', type: 1 }, // 文本
        { field_name: 'title', type: 1 },
        { field_name: 'issuing_body', type: 1 },
        { field_name: 'issue_date', type: 5 }, // 日期
        { field_name: 'effective_date', type: 5 },
        { field_name: 'expiry_date', type: 5 },
        { field_name: 'full_text', type: 1 },
        { field_name: 'plain_language_summary', type: 1 },
        { field_name: 'tags', type: 1 },
        { field_name: 'status', type: 3, property: { options: [{ name: '草稿' }, { name: '已发布' }] } },
        { field_name: 'source_type', type: 1 },
        { field_name: 'audio_transcript', type: 1 },
      ];
      
      for (let i = 0; i < fieldsToAdd.length; i++) {
        const field = fieldsToAdd[i];
        const addFieldResponse = await fetch(`https://open.feishu.cn/open-apis/bitable/v1/apps/${newAppToken}/tables/${newTableId}/fields`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ field_name: field.field_name, type: field.type, property: field.property || {} }),
        });
        
        const fieldData = await addFieldResponse.json();
        if (fieldData.code === 0) {
          console.log(`✅ 添加字段 ${field.field_name} 成功`);
        } else {
          console.log(`⚠️ 添加字段 ${field.field_name} 失败:`, fieldData.msg);
        }
      }
      
      // 5. 测试写入数据
      console.log('\n✍️ 测试写入数据...');
      const testRecord = {
        fields: {
          policy_id: `NEW_APP_TEST_${Date.now()}`,
          title: '新应用权限测试',
          issuing_body: '新应用测试',
          issue_date: new Date().toISOString().split('T')[0],
          effective_date: new Date().toISOString().split('T')[0],
          full_text: '这是使用新应用创建的测试记录，验证写入权限。',
          plain_language_summary: '新应用权限测试成功',
          tags: '测试,权限',
          status: '草稿',
          source_type: '测试',
          audio_transcript: '测试音频转录',
        }
      };
      
      const writeUrl = `https://open.feishu.cn/open-apis/bitable/v1/apps/${newAppToken}/tables/${newTableId}/records`;
      const writeResponse = await fetch(writeUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fields: testRecord.fields }),
      });
      
      const writeData = await writeResponse.json();
      
      if (writeData.code === 0) {
        console.log('🎉🎉🎉 恭喜！新应用权限完全正常！');
        console.log(`记录ID: ${writeData.data?.record?.record_id}`);
        
        // 6. 生成环境变量配置
        console.log('\n📋 请更新 .env.local 文件：');
        console.log('='.repeat(50));
        console.log(`# 新飞书应用配置（已验证权限）`);
        console.log(`FEISHU_APP_ID=${NEW_APP_CONFIG.appId}`);
        console.log(`FEISHU_APP_SECRET=${NEW_APP_CONFIG.appSecret}`);
        console.log(`FEISHU_APP_TOKEN=${newAppToken}`);
        console.log(`POLICY_TABLE_ID=${newTableId}`);
        console.log(`# 关闭模拟模式`);
        console.log(`FEISHU_SIMULATE_MODE=false`);
        console.log('='.repeat(50));
        
        // 7. 生成更新脚本
        const updateScript = `
// 更新环境变量脚本
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');
let envContent = fs.readFileSync(envPath, 'utf8');

// 替换飞书配置
envContent = envContent.replace(/FEISHU_APP_ID=.*/g, \`FEISHU_APP_ID=${NEW_APP_CONFIG.appId}\`);
envContent = envContent.replace(/FEISHU_APP_SECRET=.*/g, \`FEISHU_APP_SECRET=${NEW_APP_CONFIG.appSecret}\`);
envContent = envContent.replace(/FEISHU_APP_TOKEN=.*/g, \`FEISHU_APP_TOKEN=${newAppToken}\`);
envContent = envContent.replace(/POLICY_TABLE_ID=.*/g, \`POLICY_TABLE_ID=${newTableId}\`);
envContent = envContent.replace(/FEISHU_SIMULATE_MODE=.*/g, \`FEISHU_SIMULATE_MODE=false\`);

fs.writeFileSync(envPath, envContent);
console.log('✅ 环境变量已更新！');
console.log('请重启开发服务器：npm run dev');
`;

        fs.writeFileSync(path.join(__dirname, 'update-env.js'), updateScript);
        console.log('\n📁 已创建更新脚本：scripts/update-env.js');
        console.log('运行: node scripts/update-env.js 自动更新环境变量');
        
      } else {
        console.log('❌ 写入测试失败:', writeData);
      }
      
    } else {
      console.log('❌ 创建表格失败:', tableData);
    }
    
  } else {
    console.log('❌ 创建多维表格应用失败:', appData);
    
    if (appData.code === 99991657) {
      console.log('\n💡 需要开通 app_access:app 权限');
      console.log('1. 在飞书开放平台 -> 权限管理');
      console.log('2. 搜索并开通 "app_access:app" 权限');
      console.log('3. 重新发布版本');
    }
  }
}