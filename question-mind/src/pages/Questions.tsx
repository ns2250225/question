import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, MessageCircleQuestion } from 'lucide-react';
import { getDb } from '../lib/db';

interface Question {
  id: string;
  title: string;
  description: string;
  tags: string;
  status: string;
  created_at: string;
}

export default function Questions() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadQuestions();
  }, []);

  const loadQuestions = async () => {
    try {
      const db = await getDb();
      const result = await db.select<Question[]>('SELECT * FROM questions ORDER BY created_at DESC');
      setQuestions(result);
    } catch (err) {
      console.error('Failed to load questions:', err);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case '未研究': return 'bg-gray-100 text-gray-700';
      case '资料收集中': return 'bg-yellow-50 text-yellow-700';
      case '认知形成中': return 'bg-blue-50 text-blue-700';
      case '已形成认知': return 'bg-green-50 text-green-700';
      case '持续迭代': return 'bg-purple-50 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="p-4 md:p-8 w-full h-full flex flex-col overflow-hidden">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 md:mb-8 shrink-0">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-1 md:mb-2">问题库</h1>
          <p className="text-sm md:text-base text-gray-500">所有的知识，都依附于问题存在。</p>
        </div>
        <Link
          to="/questions/new"
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium shadow-sm w-full sm:w-auto"
        >
          <Plus className="w-5 h-5" />
          提出新问题
        </Link>
      </header>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6 md:mb-8 shrink-0">
        <div className="flex-1 relative">
          <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="搜索问题..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 md:py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm md:text-base"
          />
        </div>
        <button className="flex items-center justify-center gap-2 px-4 py-2 md:py-2.5 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors text-sm md:text-base">
          <Filter className="w-4 h-4 md:w-5 md:h-5" />
          筛选
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto min-h-0 pr-1 md:pr-2 -mr-1 md:-mr-2">
        {questions.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 bg-white rounded-2xl border border-gray-100 p-8 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
              <MessageCircleQuestion className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-base md:text-lg mb-2">你的问题库空空如也</p>
            <p className="text-sm mb-6 max-w-xs">一个好的问题，是形成深度认知的第一步。</p>
            <Link
              to="/questions/new"
              className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
            >
              开始探索
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 md:gap-6 pb-6">
            {questions.map((q) => (
              <Link
                key={q.id}
                to={`/questions/${q.id}`}
                className="flex flex-col p-5 bg-white border border-gray-200 rounded-2xl hover:border-blue-300 hover:shadow-md hover:-translate-y-0.5 transition-all group"
              >
                <div className="flex justify-between items-start mb-3 gap-3">
                  <h3 className="font-semibold text-base md:text-lg text-gray-800 group-hover:text-blue-600 transition-colors line-clamp-2">
                    {q.title}
                  </h3>
                  <span className={`shrink-0 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${getStatusColor(q.status)}`}>
                    {q.status}
                  </span>
                </div>
                
                <p className="text-sm text-gray-500 line-clamp-2 mb-4 flex-1">
                  {q.description || '没有添加描述'}
                </p>
                
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50">
                  <div className="flex gap-2 overflow-hidden mr-3">
                    {q.tags && JSON.parse(q.tags).map((tag: string, index: number) => (
                      <span key={index} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs truncate max-w-[80px]">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs text-gray-400 shrink-0">
                    {new Date(q.created_at).toLocaleDateString()}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}