// test-module.ts - 测试TypeScript模块解析
console.log("开始测试TypeScript模块解析...");

// 测试1：尝试导入现有模块（使用相对路径）
try {
  const fs = require('fs');
  const path = require('path');
  console.log("✅ Node.js内置模块导入成功");
  
  // 检查lib目录是否存在
  const libPath = path.join(__dirname, 'lib');
  if (fs.existsSync(libPath)) {
    console.log("✅ lib目录存在");
    
    // 列出lib目录下的文件
    const files = fs.readdirSync(libPath);
    console.log("lib目录下的文件:", files);
  } else {
    console.log("❌ lib目录不存在");
  }
} catch (error) {
  console.log("❌ 导入失败:", error.message);
}

// 测试2：检查tsconfig.json
try {
  const tsconfig = require('./tsconfig.json');
  console.log("✅ tsconfig.json读取成功");
  console.log("baseUrl:", tsconfig.compilerOptions.baseUrl);
  console.log("paths:", tsconfig.compilerOptions.paths);
} catch (error) {
  console.log("❌ tsconfig.json读取失败:", error.message);
}

console.log("测试完成");