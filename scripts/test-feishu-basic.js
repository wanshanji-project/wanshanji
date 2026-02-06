// E:\万山纪项目\03-代码\scripts\test-feishu-basic.js
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

console.log('🧪 基本飞书API测试\n');

const APP_ID = process.env.FEISHU_APP_ID;
const APP_SECRET = process.env.FEISHU_APP_SECRET;

console.log(`使用的APP_ID: ${APP_ID}`);
console.log(`APP_ID是否在飞书开放平台存在？需要您手动确认。\n`);

async function testBasic() {
  try {
    // 1. 只测试获取访问令牌
    console.log('1. 测试获取访问令牌...');
    const tokenRes = await axios.post(
      'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
      { app_id: APP_ID, app_secret: APP_SECRET },
      { timeout: 5000 }
    );
    
    if (tokenRes.data.code === 0) {
      const token = tokenRes.data.tenant_access_token;
      console.log(`   ✅ 令牌获取成功`);
      console.log(`      有效期: ${tokenRes.data.expire}秒`);
      console.log(`      前10位: ${token.substring(0, 10)}...`);
      
      return { success: true, token };
    } else {
      console.error(`   ❌ 令牌获取失败: ${JSON.stringify(tokenRes.data)}`);
      return { success: false };
    }
  } catch (error) {
    console.error(`   ❌ 请求失败: ${error.message}`);
    if (error.response) {
      console.error(`      状态码: ${error.response.status}`);
      console.error(`      返回: ${error.response.data ? JSON.stringify(error.response.data) : '无数据'}`);
    }
    return { success: false };
  }
}

testBasic().then(result => {
  console.log('\n' + '='.repeat(50));
  if (result.success) {
    console.log('✅ 基本连接测试通过');
    console.log('\n💡 下一步：');
    console.log('1. 在飞书开放平台确认应用权限');
    console.log('2. 手动创建表格字段');
    console.log('3. 启用模拟模式继续开发');
  } else {
    console.log('❌ 基本连接测试失败');
    console.log('\n🔍 可能原因：');
    console.log('1. APP_ID或APP_SECRET错误');
    console.log('2. 应用不存在');
    console.log('3. 网络问题');
    console.log('\n💡 解决方案：');
    console.log('访问 https://open.feishu.cn/app');
    console.log('确认应用是否存在，并获取正确的凭证。');
  }
  console.log('='.repeat(50));
});