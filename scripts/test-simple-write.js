// E:\万山纪项目\03-代码\scripts\test-simple-write.js
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

console.log('🧪 测试简单写入权限...\n');

const APP_ID = process.env.FEISHU_APP_ID;
const APP_SECRET = process.env.FEISHU_APP_SECRET;
const APP_TOKEN = process.env.FEISHU_APP_TOKEN;
const TABLE_ID = process.env.POLICY_TABLE_ID;

async function testWrite() {
  try {
    // 1. 获取访问令牌
    console.log('1. 获取访问令牌...');
    const tokenRes = await axios.post(
      'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
      { app_id: APP_ID, app_secret: APP_SECRET }
    );
    
    const token = tokenRes.data.tenant_access_token;
    console.log('   ✅ 成功\n');

    // 2. 尝试写入一条简单记录
    console.log('2. 尝试写入记录...');
    const testRecord = {
      fields: {
        "policy_id": `TEST_${Date.now()}`,
        "title": "手动字段测试",
        "issuing_body": "测试",
        "status": "草稿",
        "source_type": "手动创建"
      }
    };

    const response = await axios.post(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records`,
      testRecord,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.code === 0) {
      console.log(`   ✅ 写入成功！`);
      console.log(`      记录ID: ${response.data.data.record.record_id}`);
      console.log(`      查看表格: https://vcn08djcdyhn.feishu.cn/base/${APP_TOKEN}?table=${TABLE_ID}`);
      return true;
    } else {
      console.error(`   ❌ 写入失败: ${JSON.stringify(response.data)}`);
      return false;
    }

  } catch (error) {
    console.error(`   ❌ 请求失败: ${error.message}`);
    if (error.response) {
      console.error(`      状态码: ${error.response.status}`);
      console.error(`      返回: ${JSON.stringify(error.response.data)}`);
    }
    return false;
  }
}

testWrite().then(success => {
  console.log('\n' + '='.repeat(50));
  if (success) {
    console.log('🎉 写入测试通过！飞书权限问题已解决。');
  } else {
    console.log('❌ 写入测试失败。');
    console.log('💡 建议检查：');
    console.log('   1. 飞书开放平台权限配置');
    console.log('   2. 应用是否已发布版本');
    console.log('   3. 字段名是否正确（区分大小写）');
  }
  console.log('='.repeat(50));
});