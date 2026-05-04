import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Brain, ArrowRight } from 'lucide-react';
import { getDb } from '../lib/db';

export default function Cognition() {
  const [cards, setCards] = useState<any[]>([]);

  useEffect(() => {
    loadCards();
  }, []);

  const loadCards = async () => {
    try {
      const db = await getDb();
      const result = await db.select<any[]>(`
        SELECT c.*, q.title as question_title 
        FROM cognition_cards c 
        JOIN questions q ON c.question_id = q.id 
        ORDER BY c.created_at DESC
      `);
      setCards(result);
    } catch (err) {
      console.error('Failed to load cognition cards:', err);
    }
  };

  return (
    <div className="p-4 md:p-8 w-full h-full overflow-y-auto">
      <header className="mb-6 md:mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 flex items-center gap-3">
          <Brain className="w-6 h-6 md:w-8 md:h-8 text-green-600" />
          认知资产
        </h1>
        <p className="text-sm md:text-base text-gray-500 mt-2">在这里管理和回顾你沉淀下来的所有认知卡片。</p>
      </header>

      {cards.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-gray-200 border-dashed">
          <p className="text-gray-500 mb-4">还没有任何认知卡片</p>
          <Link
            to="/questions"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors font-medium"
          >
            去问题库探索 <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-6 md:gap-8 pb-6">
          {cards.map((card) => (
            <div key={card.id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <Link to={`/questions/${card.question_id}`} className="text-sm font-medium text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1 rounded-full">
                  源自：{card.question_title}
                </Link>
                <span className="text-xs text-gray-400">
                  {new Date(card.created_at).toLocaleDateString()}
                </span>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-4">{card.conclusion}</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <span className="font-semibold text-gray-700 block mb-2 text-sm">核心理由</span>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600">
                    {JSON.parse(card.reasons || '[]').map((r: string, i: number) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
                
                <div className="space-y-4">
                  {(JSON.parse(card.counter_examples || '[]').length > 0) && (
                    <div className="bg-red-50 p-4 rounded-lg">
                      <span className="font-semibold text-red-700 block mb-2 text-sm">反面挑战</span>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-red-600">
                        {JSON.parse(card.counter_examples || '[]').map((r: string, i: number) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {(JSON.parse(card.boundaries || '[]').length > 0) && (
                    <div className="bg-yellow-50 p-4 rounded-lg">
                      <span className="font-semibold text-yellow-700 block mb-2 text-sm">适用边界</span>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-yellow-700">
                        {JSON.parse(card.boundaries || '[]').map((r: string, i: number) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
