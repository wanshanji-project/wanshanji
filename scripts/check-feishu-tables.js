require('dotenv').config({ path: '.env.local' });
const axios = require('axios');

// 配置 - 请确保这些环境变量在.env.local中已设置
const config = {
  FEISHU_APP_ID: process.env.FEISHU_APP_ID || 'cli_a9e4f4f487b9dbcc',
  FEISHU_APP_SECRET: process.env.FEISHU_APP_SECRET,
  FEISHU_APP_TOKEN: process.env.FEISHU_APP_TOKEN || 'GS7jbPzQbanzVLs9GbDcRcxJnxg',
};

// B1核心数据模型定义 - 必须的7个表格
const B1_MODEL = {
  dim_topic: {
    required: ['topic_id', 'week_num', 'catchy_title', 'core_pain_point', 'mece_analysis', 'status'],
    optional: ['created_at', 'updated_at']
  },
  dim_risk: {
    required: ['risk_id', 'risk_name', 'description', 'probability', 'impact', 'category'],
    optional: ['mitigation_strategy', 'created_at']
  },
  fact_policy: {
    required: ['policy_id', 'title', 'issuing_body', 'issue_date', 'effective_date', 'expiry_date', 'full_text', 'plain_language_summary', 'tags'],
    optional: ['related_risk_ids', 'created_at', 'updated_at']
  },
  fact_case: {
    required: ['case_id', 'virtual_company_name', 'storyline', 'loss_amount', 'related_risk_ids', 'source_links'],
    optional: ['created_at', 'updated_at']
  },
  dim_tool_module: {
    required: ['module_id', 'module_name', 'tool_type', 'content_template', 'applicable_risk_ids', 'framework_used'],
    optional: ['created_at', 'updated_at']
  },
  dim_framework: {
    required: ['framework_id', 'framework_name', 'description', 'application_rules', 'input_template', 'output_template'],
    optional: ['created_at', 'updated_at']
  },
  fact_relationship: {
    required: ['from_id', 'to_id', 'relationship_type'],
    optional: ['created_at']
  }
};

class FeishuTableChecker {
  constructor() {
    this.tenantAccessToken = null;
    this.tablesData = null;
  }

  // 1. 获取tenant_access_token
  async getTenantAccessToken() {
    console.log('🔑 正在获取飞书访问令牌...');
    
    try {
      const response = await axios.post(
        'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
        {
          app_id: config.FEISHU_APP_ID,
          app_secret: config.FEISHU_APP_SECRET,
        }
      );
      
      if (response.data.code === 0) {
        this.tenantAccessToken = response.data.tenant_access_token;
        console.log('✅ 令牌获取成功');
        return true;
      } else {
        console.error('❌ 令牌获取失败:', response.data);
        return false;
      }
    } catch (error) {
      console.error('❌ 获取令牌时出错:', error.message);
      return false;
    }
  }

  // 2. 获取所有表格列表
  async listAllTables() {
    console.log('\n📋 正在获取多维表格列表...');
    
    try {
      const response = await axios.get(
        `https://open.feishu.cn/open-apis/bitable/v1/apps/${config.FEISHU_APP_TOKEN}/tables`,
        {
          headers: {
            'Authorization': `Bearer ${this.tenantAccessToken}`,
          }
        }
      );
      
      if (response.data.code === 0) {
        this.tablesData = response.data.data;
        console.log(`✅ 找到 ${this.tablesData.total} 个表格`);
        return true;
      } else {
        console.error('❌ 获取表格列表失败:', response.data);
        return false;
      }
    } catch (error) {
      console.error('❌ 获取表格列表时出错:', error.message);
      return false;
    }
  }

  // 3. 获取单个表格的字段信息
  async getTableFields(tableId) {
    try {
      const response = await axios.get(
        `https://open.feishu.cn/open-apis/bitable/v1/apps/${config.FEISHU_APP_TOKEN}/tables/${tableId}/fields`,
        {
          headers: {
            'Authorization': `Bearer ${this.tenantAccessToken}`,
          }
        }
      );
      
      if (response.data.code === 0) {
        return response.data.data.items;
      } else {
        console.error(`❌ 获取表格 ${tableId} 字段失败:`, response.data);
        return [];
      }
    } catch (error) {
      console.error(`❌ 获取表格字段时出错:`, error.message);
      return [];
    }
  }

  // 4. 对比表格与B1模型
  compareWithB1Model(tableName, fields) {
    const b1Table = B1_MODEL[tableName];
    if (!b1Table) {
      return {
        match: false,
        message: `❌ 表格 "${tableName}" 不在B1核心模型中`,
        missingFields: [],
        extraFields: fields.map(f => f.field_name),
        expectedFields: []
      };
    }

    const fieldNames = fields.map(f => f.field_name);
    const requiredFields = b1Table.required;
    const optionalFields = b1Table.optional || [];
    const expectedFields = [...requiredFields, ...optionalFields];
    
    const missingFields = requiredFields.filter(field => !fieldNames.includes(field));
    const extraFields = fieldNames.filter(field => !expectedFields.includes(field));
    
    const isMatch = missingFields.length === 0;
    
    return {
      match: isMatch,
      message: isMatch ? `✅ 表格 "${tableName}" 符合B1模型` : `❌ 表格 "${tableName}" 不符合B1模型`,
      missingFields,
      extraFields,
      expectedFields,
      actualFields: fieldNames
    };
  }

  // 5. 运行完整检查
  async runCompleteCheck() {
    console.log('\n🎯 开始飞书表格结构检查\n');
    console.log('='.repeat(80));

    // 检查配置
    if (!config.FEISHU_APP_SECRET) {
      console.error('❌ 请先在.env.local文件中设置FEISHU_APP_SECRET');
      process.exit(1);
    }

    // 获取访问令牌
    const tokenSuccess = await this.getTenantAccessToken();
    if (!tokenSuccess) {
      console.error('❌ 无法获取访问令牌，检查App ID和Secret是否正确');
      process.exit(1);
    }

    // 获取表格列表
    const listSuccess = await this.listAllTables();
    if (!listSuccess) {
      console.error('❌ 无法获取表格列表，检查App Token是否正确');
      process.exit(1);
    }

    // 检查每个表格
    const checkResults = [];
    
    for (const table of this.tablesData.items) {
      console.log(`\n📊 检查表格: ${table.name} (ID: ${table.table_id})`);
      
      const fields = await this.getTableFields(table.table_id);
      
      // 按B1模型名称检查（表格名称可能不完全是B1名称）
      let tableNameMatch = null;
      for (const b1TableName in B1_MODEL) {
        if (table.name.toLowerCase().includes(b1TableName.toLowerCase()) || 
            b1TableName.toLowerCase().includes(table.name.toLowerCase())) {
          tableNameMatch = b1TableName;
          break;
        }
      }
      
      if (!tableNameMatch) {
        console.log(`⚠️  表格 "${table.name}" 没有对应的B1模型名称`);
        checkResults.push({
          tableName: table.name,
          tableId: table.table_id,
          status: 'UNMATCHED',
          fields: fields.map(f => ({ name: f.field_name, type: f.type }))
        });
        continue;
      }
      
      const comparison = this.compareWithB1Model(tableNameMatch, fields);
      
      console.log(`   ${comparison.message}`);
      
      if (comparison.missingFields.length > 0) {
        console.log(`   ❌ 缺少必填字段: ${comparison.missingFields.join(', ')}`);
      }
      
      if (comparison.extraFields.length > 0) {
        console.log(`   ⚠️  额外字段: ${comparison.extraFields.join(', ')}`);
      }
      
      console.log(`   📝 实际字段 (${fields.length}个): ${fields.map(f => f.field_name).join(', ')}`);
      
      checkResults.push({
        tableName: table.name,
        b1ModelName: tableNameMatch,
        tableId: table.table_id,
        status: comparison.match ? 'MATCHED' : 'MISMATCHED',
        missingFields: comparison.missingFields,
        extraFields: comparison.extraFields,
        fields: fields.map(f => ({ name: f.field_name, type: f.type }))
      });
    }

    // 生成总结报告
    console.log('\n' + '='.repeat(80));
    console.log('📈 检查总结报告');
    console.log('='.repeat(80));
    
    const matchedTables = checkResults.filter(r => r.status === 'MATCHED');
    const mismatchedTables = checkResults.filter(r => r.status === 'MISMATCHED');
    const unmatchedTables = checkResults.filter(r => r.status === 'UNMATCHED');
    
    console.log(`✅ 符合B1模型的表格: ${matchedTables.length}`);
    matchedTables.forEach(t => {
      console.log(`   - ${t.tableName} (对应B1: ${t.b1ModelName})`);
    });
    
    console.log(`\n❌ 不符合B1模型的表格: ${mismatchedTables.length}`);
    mismatchedTables.forEach(t => {
      console.log(`   - ${t.tableName} (对应B1: ${t.b1ModelName})`);
      if (t.missingFields.length > 0) {
        console.log(`     缺少字段: ${t.missingFields.join(', ')}`);
      }
    });
    
    console.log(`\n⚠️  未匹配到B1模型的表格: ${unmatchedTables.length}`);
    unmatchedTables.forEach(t => {
      console.log(`   - ${t.tableName} (ID: ${t.tableId})`);
      console.log(`     字段: ${t.fields.map(f => f.name).join(', ')}`);
    });
    
    // 检查缺少的B1表格
    console.log('\n🔍 检查B1模型要求的7个表格是否齐全:');
    const existingB1Tables = checkResults
      .filter(r => r.b1ModelName)
      .map(r => r.b1ModelName);
    
    const missingB1Tables = Object.keys(B1_MODEL).filter(
      b1Table => !existingB1Tables.includes(b1Table)
    );
    
    if (missingB1Tables.length === 0) {
      console.log('✅ B1核心模型的7个表格都已创建');
    } else {
      console.log('❌ 缺少以下B1核心表格:');
      missingB1Tables.forEach(tableName => {
        console.log(`   - ${tableName} (必填字段: ${B1_MODEL[tableName].required.join(', ')})`);
      });
    }
    
    // 输出表格ID信息
    console.log('\n🆔 表格ID汇总 (用于.env.local配置):');
    checkResults.forEach(r => {
      if (r.tableId) {
        console.log(`   ${r.tableName.toUpperCase().replace(/ /g, '_')}_TABLE_ID=${r.tableId}`);
      }
    });
    
    console.log('\n' + '='.repeat(80));
    console.log('🎉 检查完成！');
    
    // 返回结果用于后续处理
    return {
      checkResults,
      matchedTables,
      mismatchedTables,
      unmatchedTables,
      missingB1Tables
    };
  }
}

// 运行检查
async function main() {
  const checker = new FeishuTableChecker();
  await checker.runCompleteCheck();
}

// 处理未捕获的异常
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ 未处理的Promise拒绝:', reason);
  process.exit(1);
});

main();