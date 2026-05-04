import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getDb } from '../lib/db';

export default function NewQuestion() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const db = await getDb();
      const id = crypto.randomUUID();
      const tagsArray = tags.split(',').map(t => t.trim()).filter(Boolean);
      
      await db.execute(
        'INSERT INTO questions (id, title, description, tags, status) VALUES ($1, $2, $3, $4, $5)',
        [id, title, description, JSON.stringify(tagsArray), '未研究']
      );
      
      navigate(`/questions/${id}`);
    } catch (err: any) {
      console.error('Failed to create question:', err);
      alert(`创建失败: ${err.message || String(err)}`);
    }
  };

  return (
    <div className="p-4 md:p-8 w-full max-w-5xl mx-auto h-full overflow-y-auto">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6 md:mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        返回
      </button>

      <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6 md:mb-8">提出新问题</h1>

      <form onSubmit={handleSubmit} className="space-y-5 md:space-y-6 bg-white p-5 md:p-8 rounded-2xl border border-gray-200 shadow-sm">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            问题标题 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如：为什么努力的人依然赚不到钱？"
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm md:text-base"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            问题描述（可选）
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="补充说明你的疑惑、背景或具体场景..."
            rows={4}
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none text-sm md:text-base"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            标签（可选，用逗号分隔）
          </label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="财富, 认知, 职场"
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm md:text-base"
          />
        </div>

        <div className="pt-4 border-t border-gray-100 flex flex-col-reverse sm:flex-row justify-end gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto px-6 py-2.5 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors font-medium text-center"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={!title.trim()}
            className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed text-center"
          >
            创建问题
          </button>
        </div>
      </form>
    </div>
  );
}