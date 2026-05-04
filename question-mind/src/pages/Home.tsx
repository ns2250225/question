import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Brain, Calendar, Clock, BookOpen, ArrowRight, Activity, MessageCircleQuestion, FileText } from 'lucide-react';
import { getDb } from '../lib/db';

export default function Home() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    activeQuestions: 0,
    cardsCount: 0,
    materialsCount: 0
  });
  const [recentQuestions, setRecentQuestions] = useState<any[]>([]);
  
  // 搜索相关状态
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    questions: any[];
    materials: any[];
    cards: any[];
  }>({ questions: [], materials: [], cards: [] });
  const [isSearching, setIsSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭搜索结果
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearching(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 执行搜索
  useEffect(() => {
    const performSearch = async () => {
      if (!searchQuery.trim()) {
        setSearchResults({ questions: [], materials: [], cards: [] });
        return;
      }

      try {
        const db = await getDb();
        const term = `%${searchQuery}%`;

        const [qRes, mRes, cRes] = await Promise.all([
          db.select<any[]>('SELECT id, title as match_text FROM questions WHERE title LIKE $1 OR description LIKE $1 LIMIT 3', [term]),
          db.select<any[]>('SELECT id, question_id, source as match_text FROM materials WHERE source LIKE $1 OR summary LIKE $1 LIMIT 3', [term]),
          db.select<any[]>('SELECT id, question_id, conclusion as match_text FROM cognition_cards WHERE conclusion LIKE $1 OR reasons LIKE $1 LIMIT 3', [term])
        ]);

        setSearchResults({
          questions: qRes,
          materials: mRes,
          cards: cRes
        });
      } catch (err) {
        console.error('Search failed:', err);
      }
    };

    const debounceTimer = setTimeout(performSearch, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const db = await getDb();
      
      // Load Stats
      const qResult = await db.select<any[]>('SELECT count(*) as count FROM questions WHERE status != $1', ['已形成认知']);
      const cResult = await db.select<any[]>('SELECT count(*) as count FROM cognition_cards');
      const mResult = await db.select<any[]>('SELECT count(*) as count FROM materials');
      
      setStats({
        activeQuestions: qResult[0]?.count || 0,
        cardsCount: cResult[0]?.count || 0,
        materialsCount: mResult[0]?.count || 0
      });

      // Load Recent Questions
      const recent = await db.select<any[]>('SELECT * FROM questions ORDER BY created_at DESC LIMIT 5');
      setRecentQuestions(recent);
    } catch (err) {
      console.error('Failed to load home data:', err);
    }
  };

  return (
    <div className="p-4 md:p-8 lg:p-10 w-full h-full flex flex-col overflow-y-auto">
      <header className="mb-8 md:mb-12">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3 md:mb-4">早安，探索者</h1>
        <p className="text-gray-500 text-sm md:text-base">今天想解决什么问题？将信息转化为你的认知资产。</p>
      </header>

      {/* Search Bar */}
      <div className="relative mb-10 md:mb-14 z-20" ref={searchRef}>
        <div className="absolute inset-y-0 left-0 pl-4 md:pl-5 flex items-center pointer-events-none">
          <Search className="w-5 h-5 md:w-6 md:h-6 text-gray-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setIsSearching(true);
          }}
          onFocus={() => setIsSearching(true)}
          className="w-full pl-12 md:pl-14 pr-4 py-4 md:py-5 bg-white border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm text-base md:text-lg transition-shadow hover:shadow-md"
          placeholder="全局搜索：问题、资料或认知卡片..."
        />
        
        {/* 搜索结果下拉面板 */}
        {isSearching && searchQuery.trim() && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden max-h-[60vh] overflow-y-auto">
            {searchResults.questions.length === 0 && searchResults.materials.length === 0 && searchResults.cards.length === 0 ? (
              <div className="p-8 text-center text-gray-500">没有找到相关内容</div>
            ) : (
              <div className="py-2">
                {/* 问题结果 */}
                {searchResults.questions.length > 0 && (
                  <div className="mb-2">
                    <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider bg-gray-50">问题库</div>
                    {searchResults.questions.map(q => (
                      <button
                        key={q.id}
                        onClick={() => navigate(`/questions/${q.id}`)}
                        className="w-full text-left px-4 py-3 hover:bg-blue-50 flex items-start gap-3 transition-colors"
                      >
                        <MessageCircleQuestion className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                        <span className="text-gray-800 line-clamp-2">{q.match_text}</span>
                      </button>
                    ))}
                  </div>
                )}
                
                {/* 资料结果 */}
                {searchResults.materials.length > 0 && (
                  <div className="mb-2">
                    <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider bg-gray-50">参考资料</div>
                    {searchResults.materials.map(m => (
                      <button
                        key={m.id}
                        onClick={() => navigate(`/questions/${m.question_id}`)}
                        className="w-full text-left px-4 py-3 hover:bg-purple-50 flex items-start gap-3 transition-colors"
                      >
                        <FileText className="w-5 h-5 text-purple-500 shrink-0 mt-0.5" />
                        <span className="text-gray-800 line-clamp-2">{m.match_text}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* 卡片结果 */}
                {searchResults.cards.length > 0 && (
                  <div>
                    <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider bg-gray-50">认知卡片</div>
                    {searchResults.cards.map(c => (
                      <button
                        key={c.id}
                        onClick={() => navigate('/cognition')}
                        className="w-full text-left px-4 py-3 hover:bg-green-50 flex items-start gap-3 transition-colors"
                      >
                        <Brain className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                        <span className="text-gray-800 line-clamp-2">{c.match_text}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-10 md:mb-12">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 md:p-8 rounded-2xl text-white shadow-md hover:shadow-lg transition-shadow relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-2 md:mb-4 opacity-90">
              <Activity className="w-5 h-5 md:w-6 md:h-6" />
              <h3 className="font-medium text-sm md:text-base">探索中</h3>
            </div>
            <p className="text-3xl md:text-4xl font-bold">{stats.activeQuestions}</p>
            <p className="text-blue-100 text-xs md:text-sm mt-1 md:mt-2">个问题正在收集中</p>
          </div>
          <div className="absolute -bottom-6 -right-6 w-24 h-24 md:w-32 md:h-32 bg-white opacity-10 rounded-full blur-2xl"></div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 md:p-8 rounded-2xl text-white shadow-md hover:shadow-lg transition-shadow relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-2 md:mb-4 opacity-90">
              <Brain className="w-5 h-5 md:w-6 md:h-6" />
              <h3 className="font-medium text-sm md:text-base">认知资产</h3>
            </div>
            <p className="text-3xl md:text-4xl font-bold">{stats.cardsCount}</p>
            <p className="text-green-100 text-xs md:text-sm mt-1 md:mt-2">张认知卡片已沉淀</p>
          </div>
          <div className="absolute -bottom-6 -right-6 w-24 h-24 md:w-32 md:h-32 bg-white opacity-10 rounded-full blur-2xl"></div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-6 md:p-8 rounded-2xl text-white shadow-md hover:shadow-lg transition-shadow relative overflow-hidden sm:col-span-2 lg:col-span-1">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-2 md:mb-4 opacity-90">
              <BookOpen className="w-5 h-5 md:w-6 md:h-6" />
              <h3 className="font-medium text-sm md:text-base">素材库</h3>
            </div>
            <p className="text-3xl md:text-4xl font-bold">{stats.materialsCount}</p>
            <p className="text-purple-100 text-xs md:text-sm mt-1 md:mt-2">份参考资料已收集</p>
          </div>
          <div className="absolute -bottom-6 -right-6 w-24 h-24 md:w-32 md:h-32 bg-white opacity-10 rounded-full blur-2xl"></div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 flex-1">
        {/* Recent Questions */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 md:p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h2 className="text-lg md:text-xl font-bold text-gray-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              最近活动的问题
            </h2>
            <Link to="/questions" className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">
              全部 <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="p-4 md:p-6 flex-1">
            {recentQuestions.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 py-10">
                <p className="mb-4">还没有任何问题</p>
                <Link
                  to="/questions/new"
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
                >
                  开始第一个问题
                </Link>
              </div>
            ) : (
              <div className="space-y-3 md:space-y-4">
                {recentQuestions.map((q) => (
                  <Link
                    key={q.id}
                    to={`/questions/${q.id}`}
                    className="block p-4 md:p-5 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all group"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-gray-800 group-hover:text-blue-700 transition-colors line-clamp-1">{q.title}</h3>
                      <span className="shrink-0 px-2.5 py-1 bg-gray-100 text-gray-600 rounded-md text-xs font-medium ml-3">
                        {q.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 md:gap-3 text-xs md:text-sm text-gray-500">
                      <span>{new Date(q.created_at).toLocaleDateString()}</span>
                      {q.tags && JSON.parse(q.tags).length > 0 && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                          <span className="truncate">
                            {JSON.parse(q.tags).join(', ')}
                          </span>
                        </>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Today's Review */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-full min-h-[300px]">
          <div className="p-5 md:p-6 border-b border-gray-100 bg-gray-50/50">
            <h2 className="text-lg md:text-xl font-bold text-gray-800 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-green-500" />
              今日复习 (待开发)
            </h2>
          </div>
          <div className="p-6 flex-1 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-4">
              <Brain className="w-8 h-8 text-green-500" />
            </div>
            <h3 className="font-semibold text-gray-700 mb-2">认知强化</h3>
            <p className="text-sm text-gray-500 max-w-[200px]">
              基于艾宾浩斯记忆曲线的复习系统即将上线，帮你巩固认知卡片。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}