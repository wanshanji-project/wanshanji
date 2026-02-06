// E:\万山纪项目\03-代码\scripts\check-table-fields.js
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

// 从环境变量读取配置
const APP_ID = process.env.FEISHU_APP_ID;
const APP_SECRET = process.env.FEISHU_APP_SECRET;
const APP_TOKEN = process.env.FEISHU_APP_TOKEN; // 新的应用Token
const TABLE_ID = process.env.POLICY_TABLE_ID;   // 新的表格ID

if (!APP_ID || !APP_SECRET || !APP_TOKEN || !TABLE_ID) {
    console.error('❌ 错误：请在 .env.local 文件中配置完整的飞书环境变量。');
    process.exit(1);
}

console.log(`🔍 开始检查表格字段结构...`);
console.log(`应用Token: ${APP_TOKEN}`);
console.log(`表格ID: ${TABLE_ID}`);

// B1核心模型定义的 fact_policy 表字段 (共12个)
const B1_FIELD_DEFINITIONS = [
    'policy_id',
    'title',
    'issuing_body',
    'issue_date',
    'effective_date',
    'expiry_date',
    'full_text',
    'plain_language_summary',
    'tags',
    'status',
    'source_type',
    'audio_transcript'
];

async function getTenantAccessToken() {
    const url = `https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal`;
    const response = await axios.post(url, {
        app_id: APP_ID,
        app_secret: APP_SECRET,
    });
    return response.data.tenant_access_token;
}

async function getTableFields(accessToken) {
    const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/fields`;
    const response = await axios.get(url, {
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
    });
    return response.data.data.items; // 返回字段列表
}

async function main() {
    try {
        console.log('1. 获取飞书租户访问令牌...');
        const accessToken = await getTenantAccessToken();
        console.log(`   ✅ 令牌获取成功`);

        console.log('2. 获取表格字段列表...');
        const fields = await getTableFields(accessToken);
        console.log(`   ✅ 共获取到 ${fields.length} 个字段`);

        // 提取现有字段名
        const existingFieldNames = fields.map(field => field.field_name);
        console.log('   现有字段：', existingFieldNames);

        console.log('\n3. 与B1模型进行比对...');
        const missingFields = [];
        const extraFields = [];

        // 检查B1定义的字段是否存在
        for (const requiredField of B1_FIELD_DEFINITIONS) {
            if (!existingFieldNames.includes(requiredField)) {
                missingFields.push(requiredField);
            }
        }

        // 检查是否有B1定义之外的字段
        for (const existingField of existingFieldNames) {
            if (!B1_FIELD_DEFINITIONS.includes(existingField) && existingField !== '记录ID' && existingField !== '创建人' && existingField !== '修改时间') {
                extraFields.push(existingField);
            }
        }

        // 输出结果
        if (missingFields.length === 0 && extraFields.length === 0) {
            console.log(`🎉 完美！表格字段结构与B1核心模型定义完全一致（12个字段齐全）。`);
        } else {
            if (missingFields.length > 0) {
                console.log(`⚠️  发现缺失字段（${missingFields.length}个）：`, missingFields);
                console.log(`   提示：缺少这些字段将导致数据无法按规范存储。`);
            }
            if (extraFields.length > 0) {
                console.log(`⚠️  发现额外字段（${extraFields.length}个）：`, extraFields);
                console.log(`   提示：这些字段非B1模型定义，建议检查。`);
            }
            if (missingFields.length > 0) {
                console.log(`\n🚨 结论：表格结构不完整，需要执行重建。`);
                console.log(`   请运行：node scripts/rebuild-table-structure.js`);
            }
        }

        console.log('\n✅ 字段检查完成。');

    } catch (error) {
        console.error('❌ 脚本执行失败：');
        if (error.response) {
            console.error(`   状态码：${error.response.status}`);
            console.error(`   返回信息：${JSON.stringify(error.response.data)}`);
        } else {
            console.error(`   错误信息：${error.message}`);
        }
        process.exit(1);
    }
}

main();