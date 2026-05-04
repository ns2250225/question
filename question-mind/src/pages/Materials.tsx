import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Link as LinkIcon, ArrowRight, Trash2, Library } from 'lucide-react';
import { getDb } from '../lib/db';
import { Command } from '@tauri-apps/plugin-shell';

export default function Materials() {
  const [materials, setMaterials] = useState<any[]>([]);

  useEffect(() => {
    loadMaterials();
  }, []);

  const loadMaterials = async () => {
    try {
      const db = await getDb();
      const result = await db.select<any[]>(`
        SELECT m.*, q.title as question_title 
        FROM materials m 
        JOIN questions q ON m.question_id = q.id 
        ORDER BY m.created_at DESC
      `);
      setMaterials(result);
    } catch (err) {
      console.error('Failed to load materials:', err);
    }
  };

  const handleDeleteMaterial = async (e: React.MouseEvent, matId: string) => {
    e.stopPropagation();
    if (!window.confirm('确定要删除这条资料吗？')) return;
    try {
      const db = await getDb();
      await db.execute('DELETE FROM materials WHERE id = $1', [matId]);
      setMaterials(materials.filter(m => m.id !== matId));
    } catch (err: any) {
      alert(`删除失败: ${err.message}`);
    }
  };

  const handleOpenMaterial = async (material: any) => {
    try {
      const isWin = navigator.userAgent.toLowerCase().includes('win');
      if (isWin) {
        // Windows: 使用 cmd /c start " " "filepath" 可以同时处理本地文件和以 http(s):// 开头的 URL
        await Command.create('cmd', ['/c', 'start', ' ', material.source]).spawn();
      } else {
        // macOS/Linux: 使用 open 命令
        await Command.create('open', [material.source]).spawn();
      }
    } catch (err) {
      console.error("无法打开资源", err);
      alert(`无法打开该资源: ${material.source}`);
    }
  };

  return (
    <div className="p-4 md:p-8 w-full h-full flex flex-col">
      <header className="mb-6 md:mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 flex items-center gap-3">
          <Library className="w-6 h-6 md:w-8 md:h-8 text-purple-600" />
          资料库
        </h1>
        <p className="text-sm md:text-base text-gray-500 mt-2">在这里集中管理你收集到的所有网页与文本资料。</p>
      </header>

      <div className="flex-1 overflow-auto">
        {materials.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl border border-gray-200 border-dashed">
            <p className="text-gray-500 mb-4">资料库空空如也</p>
            <Link
              to="/questions"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors font-medium"
            >
              前往问题详情页添加资料 <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 md:gap-6 pb-6">
            {materials.map((mat) => (
              <div 
                key={mat.id} 
                onClick={() => handleOpenMaterial(mat)}
                className="group relative bg-white p-5 rounded-xl border border-gray-200 hover:shadow-md transition-shadow flex flex-col h-full cursor-pointer"
                title="点击打开原始文件/链接"
              >
                <button
                  onClick={(e) => handleDeleteMaterial(e, mat.id)}
                  className="absolute top-4 right-4 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                  title="删除资料"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="flex items-start gap-3 mb-3 pr-8">
                  <div className={`p-2 rounded-lg ${mat.type === 'url' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                    {mat.type === 'url' ? <LinkIcon className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate" title={mat.source}>
                      {mat.source}
                    </p>
                    <Link 
                      to={`/questions/${mat.question_id}`} 
                      className="text-xs text-blue-600 hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      归属于：{mat.question_title}
                    </Link>
                  </div>
                </div>
                
                <div className="flex-1 bg-gray-50 rounded-lg p-3 text-sm text-gray-700 line-clamp-4 border border-gray-100">
                  <span className="font-semibold text-gray-500 block mb-1">AI 摘要：</span>
                  {mat.summary}
                </div>
                
                <div className="mt-3 text-xs text-gray-400 text-right">
                  收集于 {new Date(mat.created_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
