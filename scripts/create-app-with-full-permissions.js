// E:\万山纪项目\03-代码\scripts\create-app-with-full-permissions.js
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

console.log('🚀 创建拥有完整权限的飞书多维表格应用...\n');

const FEISHU_APP_ID = process.env.FEISHU_APP_ID;
const FEISHU_APP_SECRET = process.env.FEISHU_APP_SECRET;

if (!FEISHU_APP_ID || !FEISHU_APP_SECRET) {
    console.error('❌ 请先在.env.local中配置FEISHU_APP_ID和FEISHU_APP_SECRET');
    process.exit(1);
}

async function getTenantAccessToken() {
    try {
        const response = await axios.post(
            'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
            {
                app_id: FEISHU_APP_ID,
                app_secret: FEISHU_APP_SECRET,
            }
        );
        return response.data.tenant_access_token;
    } catch (error) {
        console.error('❌ 获取访问令牌失败:', error.message);
        return null;
    }
}

async function createBitableApp(accessToken) {
    console.log('1. 创建多维表格应用...');
    try {
        const timestamp = Date.now();
        const response = await axios.post(
            'https://open.feishu.cn/open-apis/bitable/v1/apps',
            {
                name: `万山纪_${timestamp}`,
                folder_token: "fldcnX1U8rBvP6hS8vL4sT5zgDc" // 默认文件夹，可以修改
            },
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        if (response.data.code === 0) {
            const appToken = response.data.data.app.app_token;
            const appName = response.data.data.app.name;
            console.log(`   ✅ 应用创建成功！`);
            console.log(`      应用名称: ${appName}`);
            console.log(`      应用Token: ${appToken}`);
            return { appToken, appName };
        } else {
            console.error('❌ 应用创建失败:', response.data);
            return null;
        }
    } catch (error) {
        console.error('❌ 应用创建请求失败:', error.message);
        return null;
    }
}

async function createTableWithFields(accessToken, appToken) {
    console.log('\n2. 创建表格并设置B1模型字段...');
    try {
        // 创建表格
        const tableRes = await axios.post(
            `https://open.feishu.cn/open-apis/bitable/v1/apps/${appToken}/tables`,
            {
                table: {
                    name: '政策法规表_fact_policy'
                }
            },
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        if (tableRes.data.code === 0) {
            const tableId = tableRes.data.data.table.table_id;
            const tableName = tableRes.data.data.table.name;
            console.log(`   ✅ 表格创建成功！`);
            console.log(`      表格名称: ${tableName}`);
            console.log(`      表格ID: ${tableId}`);
            
            // B1模型定义的12个字段
            const b1Fields = [
                { field_name: 'policy_id', type: 1, property: { text: {} } }, // 单行文本
                { field_name: 'title', type: 1, property: { text: {} } },
                { field_name: 'issuing_body', type: 1, property: { text: {} } },
                { field_name: 'issue_date', type: 5, property: { date_format: 'yyyy-MM-dd' } }, // 日期
                { field_name: 'effective_date', type: 5, property: { date_format: 'yyyy-MM-dd' } },
                { field_name: 'expiry_date', type: 5, property: { date_format: 'yyyy-MM-dd' } },
                { field_name: 'full_text', type: 2, property: {} }, // 多行文本
                { field_name: 'plain_language_summary', type: 2, property: {} },
                { field_name: 'tags', type: 3, property: { options: [] } }, // 单选，但我们将存储JSON字符串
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
            
            console.log(`\n3. 添加B1模型字段（12个字段）...`);
            let createdCount = 0;
            
            for (const field of b1Fields) {
                try {
                    await axios.post(
                        `https://open.feishu.cn/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/fields`,
                        field,
                        {
                            headers: {
                                'Authorization': `Bearer ${accessToken}`,
                                'Content-Type': 'application/json'
                            }
                        }
                    );
                    console.log(`   ✅ 字段创建: ${field.field_name}`);
                    createdCount++;
                } catch (fieldError) {
                    console.log(`   ⚠️  字段创建失败 ${field.field_name}: ${fieldError.message}`);
                }
            }
            
            console.log(`\n   📊 字段创建完成: ${createdCount}/${b1Fields.length} 个字段`);
            
            return { tableId, tableName };
        } else {
            console.error('❌ 表格创建失败:', tableRes.data);
            return null;
        }
    } catch (error) {
        console.error('❌ 表格创建请求失败:', error.message);
        return null;
    }
}

async function testWritePermission(accessToken, appToken, tableId) {
    console.log('\n4. 测试写入权限...');
    try {
        const testRecord = {
            fields: {
                "policy_id": `TEST_${Date.now()}`,
                "title": "权限测试记录",
                "issuing_body": "创建脚本",
                "status": "草稿",
                "source_type": "手动测试"
            }
        };
        
        const response = await axios.post(
            `https://open.feishu.cn/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records`,
            testRecord,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        if (response.data.code === 0) {
            console.log(`   ✅ 写入测试成功！`);
            console.log(`      记录ID: ${response.data.data.record.record_id}`);
            
            // 清理测试记录
            console.log('\n5. 清理测试记录...');
            await axios.delete(
                `https://open.feishu.cn/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records/${response.data.data.record.record_id}`,
                {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Content-Type': 'application/json'
                    }
                }
            );
            console.log(`   ✅ 测试记录已清理`);
            
            return true;
        } else {
            console.error(`   ❌ 写入测试失败: ${JSON.stringify(response.data)}`);
            return false;
        }
    } catch (error) {
        console.error(`   ❌ 写入请求失败: ${error.message}`);
        return false;
    }
}

async function main() {
    console.log('='.repeat(60));
    console.log('     使用API创建拥有完整权限的飞书多维表格应用');
    console.log('='.repeat(60));
    console.log(`当前APP_ID: ${FEISHU_APP_ID.substring(0, 8)}...`);
    
    // 获取访问令牌
    const accessToken = await getTenantAccessToken();
    if (!accessToken) {
        console.error('无法继续，请检查APP_ID和APP_SECRET是否正确');
        return;
    }
    
    // 创建应用
    const appInfo = await createBitableApp(accessToken);
    if (!appInfo) return;
    
    // 创建表格和字段
    const tableInfo = await createTableWithFields(accessToken, appInfo.appToken);
    if (!tableInfo) return;
    
    // 测试写入权限
    const writeSuccess = await testWritePermission(accessToken, appInfo.appToken, tableInfo.tableId);
    
    console.log('\n' + '='.repeat(60));
    if (writeSuccess) {
        console.log('🎉🎉🎉 应用创建成功且拥有完整权限！');
        console.log('\n📋 请更新.env.local文件中的以下配置：');
        console.log(`FEISHU_APP_TOKEN=${appInfo.appToken}`);
        console.log(`POLICY_TABLE_ID=${tableInfo.tableId}`);
        console.log(`FEISHU_SIMULATE_MODE=false`);
        
        console.log('\n🔗 表格URL:');
        console.log(`https://vcn08djcdyhn.feishu.cn/base/${appInfo.appToken}?table=${tableInfo.tableId}`);
        
        console.log('\n🚀 下一步：');
        console.log('1. 更新.env.local文件');
        console.log('2. 重启开发服务器: npm run dev');
        console.log('3. 测试语音录入完整流程');
    } else {
        console.log('⚠️  应用创建成功，但写入权限可能仍有问题');
        console.log('💡 建议检查飞书开放平台权限配置');
    }
    console.log('='.repeat(60));
}

main().catch(error => {
    console.error('脚本执行异常:', error);
});