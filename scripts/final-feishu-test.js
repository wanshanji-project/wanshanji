// E:\万山纪项目\03-代码\scripts\final-feishu-test.js
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

console.log('🚀 飞书终极完整测试\n');

const APP_ID = process.env.FEISHU_APP_ID;
const APP_SECRET = process.env.FEISHU_APP_SECRET;
const APP_TOKEN = process.env.FEISHU_APP_TOKEN;
const TABLE_ID = process.env.POLICY_TABLE_ID;

console.log('📋 测试配置：');
console.log(`- APP_ID: ${APP_ID}`);
console.log(`- APP_TOKEN: ${APP_TOKEN}`);
console.log(`- TABLE_ID: ${TABLE_ID}`);
console.log('');

async function runFullTest() {
  let token = '';
  
  try {
    // 1. 获取访问令牌
    console.log('1. ✅ 获取访问令牌...');
    const tokenRes = await axios.post(
      'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
      { app_id: APP_ID, app_secret: APP_SECRET }
    );
    
    if (tokenRes.data.code !== 0) throw new Error(`获取令牌失败: ${JSON.stringify(tokenRes.data)}`);
    token = tokenRes.data.tenant_access_token;
    console.log(`   令牌有效，有效期: ${tokenRes.data.expire}秒\n`);
    
    // 2. 读取应用信息
    console.log('2. ✅ 读取应用信息...');
    const appRes = await axios.get(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    if (appRes.data.code !== 0) throw new Error(`读取应用失败: ${JSON.stringify(appRes.data)}`);
    console.log(`   应用名称: ${appRes.data.data.app.name}\n`);
    
    // 3. 读取表格信息
    console.log('3. ✅ 读取表格信息...');
    const tableRes = await axios.get(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    if (tableRes.data.code !== 0) throw new Error(`读取表格失败: ${JSON.stringify(tableRes.data)}`);
    
    const table = tableRes.data.data.table;
    console.log(`   表格名称: ${table.name}`);
    console.log(`   字段数量: ${table.fields ? table.fields.length : 0}`);
    
    // 显示字段列表
    if (table.fields && table.fields.length > 0) {
      console.log(`   字段列表:`);
      table.fields.forEach(field => {
        console.log(`     - ${field.field_name} (类型: ${field.type})`);
      });
    }
    console.log('');
    
    // 4. 测试写入记录
    console.log('4. ✅ 测试写入记录...');
    const now = new Date();
    const testRecord = {
      fields: {
        "policy_id": `TEST_${now.getFullYear()}${(now.getMonth()+1).toString().padStart(2,'0')}${now.getDate().toString().padStart(2,'0')}_${Date.now().toString().slice(-6)}`,
        "title": "飞书终极测试记录",
        "issuing_body": "测试脚本",
        "issue_date": now.toISOString().split('T')[0],
        "effective_date": now.toISOString().split('T')[0],
        "full_text": "这是一条完整的测试记录，用于验证飞书API的所有功能。",
        "plain_language_summary": "测试记录创建成功",
        "tags": "合规",
        "status": "草稿",
        "source_type": "手动创建",
        "audio_transcript": ""
      }
    };
    
    const writeRes = await axios.post(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records`,
      testRecord,
      { 
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (writeRes.data.code !== 0) throw new Error(`写入失败: ${JSON.stringify(writeRes.data)}`);
    
    const recordId = writeRes.data.data.record.record_id;
    console.log(`   写入成功！记录ID: ${recordId}\n`);
    
    // 5. 读取刚写入的记录
    console.log('5. ✅ 读取刚写入的记录...');
    const readRes = await axios.get(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records/${recordId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    if (readRes.data.code !== 0) throw new Error(`读取记录失败: ${JSON.stringify(readRes.data)}`);
    
    const recordData = readRes.data.data.record.fields;
    console.log(`   记录读取成功`);
    console.log(`   标题: ${recordData.title}`);
    console.log(`   ID: ${recordData.policy_id}`);
    console.log(`   状态: ${recordData.status}\n`);
    
    // 6. 清理测试记录
    console.log('6. ✅ 清理测试记录...');
    const deleteRes = await axios.delete(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records/${recordId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    if (deleteRes.data.code !== 0) throw new Error(`删除记录失败: ${JSON.stringify(deleteRes.data)}`);
    console.log(`   测试记录已清理\n`);
    
    return true;
    
  } catch (error) {
    console.error(`❌ 测试失败: ${error.message}`);
    if (error.response && error.response.data) {
      console.error(`   错误详情: ${JSON.stringify(error.response.data)}`);
    }
    return false;
  }
}

runFullTest().then(success => {
  console.log('='.repeat(60));
  if (success) {
    console.log('🎉🎉🎉 飞书终极测试完全通过！');
    console.log('\n🚀 恭喜！您的飞书配置现在完全正常。');
    console.log('💡 下一步操作：');
    console.log('1. 将 .env.local 中的 FEISHU_SIMULATE_MODE 改为 false');
    console.log('2. 重启开发服务器: npm run dev');
    console.log('3. 访问 http://localhost:3000 测试完整功能');
  } else {
    console.log('❌ 测试失败，请检查：');
    console.log('1. 飞书开放平台权限配置');
    console.log('2. 表格字段是否正确创建');
    console.log('3. 环境变量是否正确');
    console.log('\n🔗 表格URL:');
    console.log(`https://vcn08djcdyhn.feishu.cn/base/${APP_TOKEN}?table=${TABLE_ID}`);
  }
  console.log('='.repeat(60));
});