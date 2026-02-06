// scripts/quick-permission-check.js
// 快速检查权限状态

require('dotenv').config({ path: '.env.local' });

async function quickCheck() {
  console.log('🔍 快速检查权限状态...');
  
  // 1. 获取访问令牌
  const tokenResponse = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      app_id: process.env.FEISHU_APP_ID,
      app_secret: process.env.FEISHU_APP_SECRET,
    }),
  });

  const tokenData = await tokenResponse.json();
  
  if (tokenData.code !== 0) {
    console.error('❌ 获取token失败:', tokenData);
    return;
  }
  
  const token = tokenData.tenant_access_token;
  console.log('✅ Token获取成功');
  
  // 2. 尝试创建全新的多维表格应用
  console.log('\n🆕 尝试创建全新的多维表格应用...');
  
  try {
    const createResponse = await fetch('https://open.feishu.cn/open-apis/bitable/v1/apps', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: `万山纪_${Date.now()}`, // 唯一名称
      }),
    });
    
    const createData = await createResponse.json();
    console.log('创建应用响应:', JSON.stringify(createData, null, 2));
    
    if (createData.code === 0) {
      console.log('🎉 创建多维表格应用成功！');
      console.log(`新App Token: ${createData.data.app.app_token}`);
      
      // 立即测试写入
      const newAppToken = createData.data.app.app_token;
      console.log('\n📝 在新应用中创建表格并测试写入...');
      
      // 创建表格
      const tableResponse = await fetch(`https://open.feishu.cn/open-apis/bitable/v1/apps/${newAppToken}/tables`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          table: {
            name: '测试表',
          }
        }),
      });
      
      const tableData = await tableResponse.json();
      
      if (tableData.code === 0) {
        const tableId = tableData.data.table.table_id;
        console.log(`✅ 创建表格成功: ${tableId}`);
        
        // 写入测试数据
        const testRecord = {
          fields: {
            test_id: `API_TEST_${Date.now()}`,
            test_name: 'API创建的表格测试',
          }
        };
        
        const writeUrl = `https://open.feishu.cn/open-apis/bitable/v1/apps/${newAppToken}/tables/${tableId}/records`;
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
          console.log('🎉🎉🎉 成功！通过API创建的表格写入正常！');
          console.log(`记录ID: ${writeData.data?.record?.record_id}`);
          
          console.log('\n📋 请更新环境变量：');
          console.log('='.repeat(50));
          console.log(`FEISHU_APP_TOKEN=${newAppToken}`);
          console.log(`POLICY_TABLE_ID=${tableId}`);
          console.log('='.repeat(50));
          
          // 保存到文件
          const fs = require('fs');
          const path = require('path');
          const envPath = path.join(__dirname, '..', '.env.local');
          let envContent = fs.readFileSync(envPath, 'utf8');
          
          envContent = envContent.replace(/FEISHU_APP_TOKEN=.*/g, `FEISHU_APP_TOKEN=${newAppToken}`);
          envContent = envContent.replace(/POLICY_TABLE_ID=.*/g, `POLICY_TABLE_ID=${tableId}`);
          envContent = envContent.replace(/FEISHU_SIMULATE_MODE=.*/g, `FEISHU_SIMULATE_MODE=false`);
          
          fs.writeFileSync(envPath, envContent);
          console.log('\n✅ 环境变量已自动更新！');
          console.log('请重启开发服务器测试真实写入。');
          
        } else {
          console.log('❌ 写入测试失败:', writeData);
        }
      } else {
        console.log('❌ 创建表格失败:', tableData);
      }
      
    } else if (createData.code === 99991657) {
      console.log('\n🔑 需要开通 app_access:app 权限');
      console.log('1. 登录飞书开放平台 -> 权限管理');
      console.log('2. 搜索 "app_access:app"');
      console.log('3. 开通权限并发布新版本');
      console.log('4. 等待几分钟后重试');
    } else {
      console.log('❌ 创建应用失败:', createData);
    }
    
  } catch (error) {
    console.log('❌ 请求失败:', error.message);
  }
}

quickCheck().catch(console.error);