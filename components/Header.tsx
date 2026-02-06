// E:\万山纪项目\03-代码\components\Header.tsx
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="flex flex-col md:flex-row justify-between items-center p-4 bg-white shadow rounded-2xl">
      <div className="flex items-center space-x-4">
        <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
          <span className="text-2xl font-bold text-white">万</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">万山纪合规内容工作室</h1>
          <p className="text-gray-600">您的财税法合规智能副驾驶</p>
        </div>
      </div>
      <div className="mt-4 md:mt-0">
        <nav className="flex space-x-4">
          <a href="#" className="text-gray-700 hover:text-blue-600 font-medium">知识库</a>
          <a href="#" className="text-gray-700 hover:text-blue-600 font-medium">内容流水线</a>
          <a href="#" className="text-gray-700 hover:text-blue-600 font-medium">设置</a>
        </nav>
      </div>
    </header>
  );
};

export default Header;