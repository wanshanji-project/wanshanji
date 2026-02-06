// E:\万山纪项目\03-代码\scripts\create-b1-fields.js
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

console.log('📝 创建B1模型字段...\n');

const APP_ID = process.env.FEISHU_APP_ID;
const APP_SECRET = process.env.FEISHU_APP_SECRET;
const APP_TOKEN = process.env.FEISHU_APP_TOKEN;
const TABLE_ID = process.env.POLICY_TABLE_ID;

async function main() {
  try {
    // 1. 获取访问令牌
    console.log('1. 获取飞书访问令牌...');
    const tokenRes = await axios.post(
      'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
      { app_id: APP_ID, app_secret: APP_SECRET }
    );
    
    const token = tokenRes.data.tenant_access_token;
    console.log('   ✅ 令牌获取成功\n');

    // 2. B1模型字段定义
    const b1Fields = [
      { field_name: 'policy_id', type: 1, property: {} }, // 单行文本
      { field_name: 'title', type: 1, property: {} },
      { field_name: 'issuing_body', type: 1, property: {} },
      { field_name: 'issue_date', type: 5, property: { date_format: 'yyyy-MM-dd' } },
      { field_name: 'effective_date', type: 5, property: { date_format: 'yyyy-MM-dd' } },
      { field_name: 'expiry_date', type: 5, property: { date_format: 'yyyy-MM-dd' } },
      { field_name: 'full_text', type: 2, property: {} }, // 多行文本
      { field_name: 'plain_language_summary', type: 2, property: {} },
      { field_name: 'tags', type: 1, property: {} }, // 先设置为文本，实际存储JSON
      { field_name: 'status', type: 3, property: { 
        options: [
          { name: '草稿', color: 1 },
          { name: '已发布', color: 3 },
          { name: '归档', color: 2 }
        ]
      }},
      { field_name: 'source_type', type: 3, property: {
        options: [
          { name: '语音输入', color: 4 },
          { name: '链接抓取', color: 5 },
          { name: '文件上传', color: 6 },
          { name: '手动创建', color: 7 }
        ]
      }},
      { field_name: 'audio_transcript', type: 2, property: {} }
    ];

    console.log(`2. 为表格创建${b1Fields.length}个字段...`);
    
    for (const field of b1Fields) {
      try {
        await axios.post(
          `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/fields`,
          field,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
        console.log(`   ✅ ${field.field_name}`);
      } catch (error) {
        console.log(`   ⚠️  ${field.field_name}: ${error.response?.data?.msg || error.message}`);
      }
    }

    console.log('\n🎉 B1模型字段创建完成！');
    console.log('\n🔗 表格URL:');
    console.log(`https://vcn08djcdyhn.feishu.cn/base/${APP_TOKEN}?table=${TABLE_ID}`);

  } catch (error) {
    console.error('❌ 脚本执行失败:', error.message);
  }
}

main();