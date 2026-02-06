// scripts/simple-write-test.js
// 最简单的写入测试

require('dotenv').config();

async function testWrite() {
  console.log('📝 开始简单写入测试...');
  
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
  console.log('✅ 获取token成功');
  
  // 2. 测试写入简单数据
  const testRecord = {
    fields: {
      policy_id: `TEST_${Date.now()}`,
      title: '简单测试',
      issuing_body: '测试脚本',
      issue_date: new Date().toISOString().split('T')[0],
      status: '草稿',
    }
  };
  
  const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${process.env.FEISHU_APP_TOKEN}/tables/${process.env.POLICY_TABLE_ID}/records`;
  
  console.log('📤 发送写入请求...');
  console.log('URL:', url);
  console.log('数据:', JSON.stringify(testRecord, null, 2));
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields: testRecord.fields }),
  });
  
  const data = await response.json();
  
  console.log('\n📊 响应结果:');
  console.log(JSON.stringify(data, null, 2));
  
  if (data.code === 0) {
    console.log('🎉 写入成功！记录ID:', data.data?.record?.record_id);
    return true;
  } else {
    console.log('❌ 写入失败，错误码:', data.code);
    console.log('错误信息:', data.msg);
    return false;
  }
}

testWrite().catch(console.error);