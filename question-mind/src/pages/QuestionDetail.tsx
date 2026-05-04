import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Book, BrainCircuit, Settings, Send, Loader2, Plus, Link as LinkIcon, FileText, File, Trash2 } from 'lucide-react';
import { getDb } from '../lib/db';
import { chatCompletion, type ChatMessage } from '../lib/ai';
import { Command } from '@tauri-apps/plugin-shell';
import { open } from '@tauri-apps/plugin-dialog';
import { readTextFile } from '@tauri-apps/plugin-fs';
import { fetch as tauriFetch } from '@tauri-apps/plugin-http';

const STAGES = [
  '理解资料',
  '费曼拆解',
  '反向挑战',
  '建立观点',
  '认知沉淀'
];

export default function QuestionDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [question, setQuestion] = useState<any>(null);
  const [cognitionCard, setCognitionCard] = useState<any>(null);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  const [materials, setMaterials] = useState<any[]>([]);
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [materialUrl, setMaterialUrl] = useState('');
  const [isAddingMaterial, setIsAddingMaterial] = useState(false);
  
  // AI State
  const [apiKey] = useState(localStorage.getItem('openai_api_key') || '');
  const [baseURL] = useState(localStorage.getItem('openai_base_url') || '');
  const [model] = useState(localStorage.getItem('openai_model') || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentStage, setCurrentStage] = useState(0);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (id) loadQuestion(id);
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadQuestion = async (qId: string) => {
    try {
      const db = await getDb();
      const result = await db.select<any[]>('SELECT * FROM questions WHERE id = $1', [qId]);
      if (result.length > 0) {
        setQuestion(result[0]);
        
        // Load materials
        const mats = await db.select<any[]>('SELECT * FROM materials WHERE question_id = $1 ORDER BY created_at DESC', [qId]);
        setMaterials(mats);

        // Check if cognition card exists
        const cardResult = await db.select<any[]>('SELECT * FROM cognition_cards WHERE question_id = $1', [qId]);
        if (cardResult.length > 0) {
          setCognitionCard(cardResult[0]);
          setCurrentStage(4); // 认知沉淀
        } else {
          // Initialize chat if empty
          if (messages.length === 0) {
            setMessages([{
              role: 'assistant',
              content: `你好！我是你的 AI 认知助手。针对问题**“${result[0].title}”**，我们现在处于**${STAGES[0]}**阶段。\n\n请问你收集到的资料主要表达了什么核心观点？`
            }]);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load question:', err);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    if (!apiKey) {
      alert("请先在左侧菜单栏进入【设置】配置 API Key");
      return;
    }

    const userMessage: ChatMessage = { role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      // System prompt to guide the AI based on PRD stages
      const systemPrompt: ChatMessage = {
        role: 'system',
        content: `你是 QuestionMind 的 AI 认知助手。用户的核心问题是：“${question.title}”。
你目前的任务是引导用户进行深度思考，形成认知闭环。引导分为 5 个阶段：
1. 理解资料：评估用户对资料的理解。
2. 费曼拆解：要求用户用自己的话向小白解释。
3. 反向挑战：提出反例，挑战用户的观点。
4. 建立观点：引导用户得出最终结论。
5. 认知沉淀：生成结构化的认知卡片。

当前处于阶段：${currentStage + 1}. ${STAGES[currentStage]}。
请根据用户的回答进行评估。如果用户的回答足够深刻，你可以主动在回复中提示“进入下一阶段”，并抛出下一阶段的问题。如果不够，请继续追问。
回复要简明扼要，像一个苏格拉底式的导师。不要直接给答案，而是通过提问引导。`
      };

      const reply = await chatCompletion([systemPrompt, ...newMessages], { apiKey, baseURL, model });
      
      setMessages([...newMessages, { role: 'assistant', content: reply }]);

      // Auto advance stage heuristic (naive approach for MVP)
      if (reply.includes('下一阶段') && currentStage < 4) {
        setCurrentStage(prev => prev + 1);
      }

    } catch (error: any) {
      setMessages([...newMessages, { role: 'assistant', content: `[错误] ${error.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const advanceStage = () => {
    if (currentStage >= 4) return;
    
    const nextStage = currentStage + 1;
    setCurrentStage(nextStage);
    
    let promptText = "";
    switch (nextStage) {
      case 1:
        promptText = "很好。既然你已经理解了资料，现在让我们进入**费曼拆解**阶段。请尝试用你自己的话，像给一个完全不懂这个领域的小白讲解一样，把这个观点的核心逻辑解释一遍。";
        break;
      case 2:
        promptText = "解释得很清晰。现在进入**反向挑战**阶段。如果这个观点是错的呢？你能想到什么反面例子，或者在什么特定情况下这个逻辑是不成立的？";
        break;
      case 3:
        promptText = "挑战得不错。结合正反两面的思考，现在进入**建立观点**阶段。针对这个问题，你最终得出的结论是什么？";
        break;
      case 4:
        promptText = "恭喜你完成了深度思考。我们现在进入最后的**认知沉淀**阶段。你可以点击下方的按钮，让我为你将刚才的思考总结并提炼成一张结构化的认知卡片。";
        break;
    }
    
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: promptText
    }]);
  };
  const handleGenerateCard = async () => {
    if (!apiKey) {
      alert("请先在左侧菜单栏进入【设置】配置 API Key");
      return;
    }

    setIsGeneratingCard(true);
    try {
      const systemPrompt: ChatMessage = {
        role: 'system',
        content: `你现在需要总结我们关于问题“${question.title}”的所有对话，生成一张“认知卡片”。
必须严格输出合法的 JSON 格式，结构如下：
{
  "conclusion": "你总结的最终结论（字符串）",
  "reasons": ["支撑该结论的理由1", "理由2"],
  "counter_examples": ["反面例子或不同视角的挑战1"],
  "boundaries": ["该结论的适用边界或局限性1"]
}
绝对不要包含任何多余的文本、解释或 Markdown 格式（不要使用 \`\`\`json 包裹），直接输出纯 JSON 对象。`
      };

      const reply = await chatCompletion([systemPrompt, ...messages], { apiKey, baseURL, model }, 'json_object');
      let cleanReply = reply.trim();
      
      // 提取被 ```json 和 ``` 包裹的内容
      const jsonMatch = cleanReply.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/i);
      if (jsonMatch && jsonMatch[1]) {
        cleanReply = jsonMatch[1];
      } else {
        // Fallback: 如果没有代码块，尝试找到第一个 { 和最后一个 } 之间的内容
        const startIdx = cleanReply.indexOf('{');
        const endIdx = cleanReply.lastIndexOf('}');
        if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
          cleanReply = cleanReply.substring(startIdx, endIdx + 1);
        }
      }
      
      let cardData;
      try {
        cardData = JSON.parse(cleanReply);
      } catch (parseError) {
        console.error("JSON Parse Error. Raw reply:", reply);
        console.error("Cleaned reply:", cleanReply);
        throw new Error("AI 返回的格式不正确，无法解析为认知卡片。请重试。");
      }
      
      const db = await getDb();
      const cardId = crypto.randomUUID();
      await db.execute(
        'INSERT INTO cognition_cards (id, question_id, conclusion, reasons, counter_examples, boundaries) VALUES ($1, $2, $3, $4, $5, $6)',
        [
          cardId, 
          id, 
          cardData.conclusion, 
          JSON.stringify(cardData.reasons || []), 
          JSON.stringify(cardData.counter_examples || []), 
          JSON.stringify(cardData.boundaries || [])
        ]
      );
      
      await db.execute('UPDATE questions SET status = $1 WHERE id = $2', ['已形成认知', id]);
      
      setQuestion({ ...question, status: '已形成认知' });
      setCognitionCard({
        id: cardId,
        question_id: id,
        conclusion: cardData.conclusion,
        reasons: JSON.stringify(cardData.reasons || []),
        counter_examples: JSON.stringify(cardData.counter_examples || []),
        boundaries: JSON.stringify(cardData.boundaries || [])
      });
      setCurrentStage(4);
    } catch (error: any) {
      alert(`生成认知卡片失败: ${error.message}`);
    } finally {
      setIsGeneratingCard(false);
    }
  };

  const handleAddUrl = async () => {
    let url = materialUrl.trim();
    if (!url) return;
    
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    
    setIsAddingMaterial(true);
    try {
      // 优先尝试 Jina Reader
      let jinaUrl = `https://r.jina.ai/${url}`;
      let textContent = '';
      
      const response = await tauriFetch(jinaUrl, {
        method: 'GET',
        headers: {
          'Accept': 'text/plain',
        }
      });
      
      const markdownContent = await response.text();
      
      // 判断 Jina Reader 是否返回了它自己的 403 错误提示或拦截页面
      if (response.ok && !markdownContent.includes('403 Forbidden') && !markdownContent.includes('禁止访问') && markdownContent.trim().length > 100) {
        textContent = markdownContent;
      } else {
        // Fallback: 如果 Jina 也被知乎拦截了，我们使用另一个免费的网页提取 API (例如 Firecrawl 或类似的服务接口，这里用一个通用代理方案演示，如果依然不行可能需要用户手动复制文本)
        // 注意：知乎的问题页强制要求登录才能看完整回答，这里尽可能提取能拿到的内容
        console.log("Jina failed, attempting direct fetch with browser headers...");
        const fallbackResponse = await tauriFetch(url, {
          method: 'GET',
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', // 伪装成 Google 爬虫通常能绕过知乎第一层拦截看到部分文本
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
          }
        });
        
        if (fallbackResponse.ok) {
           const html = await fallbackResponse.text();
           textContent = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
                               .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
                               .replace(/<[^>]+>/g, ' ')
                               .replace(/\s+/g, ' ')
                               .trim();
        } else {
            throw new Error(`Fallback failed with status: ${fallbackResponse.status}`);
        }
      }
      
      if (!textContent || textContent.length < 50) {
         throw new Error("未能提取到有效内容。该网站可能强制要求登录或存在极强的反爬机制，建议直接复制文本通过【导入本地文本】功能添加。");
      }

      textContent = textContent.substring(0, 5000); // 截取前 5000 字
      
      let summary = "暂无摘要";
      if (apiKey) {
        summary = await chatCompletion([{
          role: 'system',
          content: '请为以下文本生成一段简短的摘要（100字以内），提炼核心观点。'
        }, {
          role: 'user',
          content: textContent
        }], { apiKey, baseURL, model });
      }

      const db = await getDb();
      const matId = crypto.randomUUID();
      await db.execute(
        'INSERT INTO materials (id, question_id, type, content, summary, source) VALUES ($1, $2, $3, $4, $5, $6)',
        [matId, id, 'url', textContent, summary, url]
      );
      
      setMaterialUrl('');
      setShowAddMaterial(false);
      loadQuestion(id as string);
    } catch (err: any) {
      console.error('Fetch error:', err);
      const errorMsg = err instanceof Error ? err.message : (err?.message || String(err));
      alert(`抓取链接失败: ${errorMsg}`);
    } finally {
      setIsAddingMaterial(false);
    }
  };

  const handleAddFile = async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [{
          name: '文本文件',
          extensions: ['txt', 'md', 'json', 'csv']
        }]
      });

      if (!selected) return;
      setIsAddingMaterial(true);

      const filePath = Array.isArray(selected) ? selected[0] : selected;
      const content = await readTextFile(filePath);
      const textContent = content.substring(0, 5000);

      let summary = "暂无摘要";
      if (apiKey) {
        summary = await chatCompletion([{
          role: 'system',
          content: '请为以下文本生成一段简短的摘要（100字以内），提炼核心观点。'
        }, {
          role: 'user',
          content: textContent
        }], { apiKey, baseURL, model });
      }

      const db = await getDb();
      const matId = crypto.randomUUID();
      await db.execute(
        'INSERT INTO materials (id, question_id, type, content, summary, source) VALUES ($1, $2, $3, $4, $5, $6)',
        [matId, id, 'file', textContent, summary, filePath]
      );
      
      setShowAddMaterial(false);
      loadQuestion(id as string);
    } catch (err: any) {
      console.error('File read error:', err);
      const errorMsg = err instanceof Error ? err.message : (err?.message || String(err));
      alert(`读取文件失败: ${errorMsg}`);
    } finally {
      setIsAddingMaterial(false);
    }
  };

  const handleDeleteMaterial = async (e: React.MouseEvent, matId: string) => {
    e.stopPropagation(); // 阻止触发卡片点击事件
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

  if (!question) {
    return <div className="p-4 md:p-8">加载中...</div>;
  }

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-gray-50">
      <header className="shrink-0 bg-white border-b border-gray-200 px-4 md:px-8 py-4 md:py-6">
        <button 
          onClick={() => navigate('/questions')}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-3 md:mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          返回问题库
        </button>
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-gray-800 mb-2">{question.title}</h1>
            <div className="flex items-center gap-2 md:gap-3 flex-wrap">
              <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
                {question.status}
              </span>
              <span className="text-xs md:text-sm text-gray-400">
                创建于 {new Date(question.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <button 
              onClick={() => navigate('/settings')}
              className="flex-1 sm:flex-none px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium flex items-center justify-center gap-2"
            >
              <Settings className="w-4 h-4" />
              AI 设置
            </button>
            <button className="flex-1 sm:flex-none px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium justify-center">
              编辑信息
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 p-4 md:p-8 overflow-y-auto lg:overflow-hidden">
        <div className="flex flex-col lg:grid lg:grid-cols-3 gap-4 md:gap-8 max-w-6xl mx-auto h-auto lg:h-full">
          {/* 左侧：资料区 */}
          <div className="lg:col-span-1 flex flex-col gap-4 md:gap-6 h-[400px] lg:h-full min-h-0">
            <div className="bg-white p-4 md:p-6 rounded-xl border border-gray-200 shadow-sm flex-1 flex flex-col min-h-0">
              <div className="flex justify-between items-center mb-4 shrink-0">
                <h2 className="font-bold text-gray-800 flex items-center gap-2">
                  <Book className="w-5 h-5 text-purple-500" />
                  参考资料
                </h2>
                <button 
                  onClick={() => setShowAddMaterial(!showAddMaterial)}
                  className="text-sm flex items-center gap-1 text-blue-600 hover:text-blue-700 bg-blue-50 px-2 py-1 rounded-lg"
                >
                  <Plus className="w-4 h-4" /> 添加
                </button>
              </div>

              {showAddMaterial && (
                <div className="mb-4 p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">网页链接</label>
                    <div className="flex gap-2">
                      <input 
                        type="url" 
                        value={materialUrl}
                        onChange={(e) => setMaterialUrl(e.target.value)}
                        placeholder="https://..."
                        className="flex-1 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                        disabled={isAddingMaterial}
                      />
                      <button 
                        onClick={handleAddUrl}
                        disabled={!materialUrl.trim() || isAddingMaterial}
                        className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
                      >
                        {isAddingMaterial ? <Loader2 className="w-3 h-3 animate-spin" /> : <LinkIcon className="w-3 h-3" />}
                        抓取
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">或</span>
                    <button 
                      onClick={handleAddFile}
                      disabled={isAddingMaterial}
                      className="flex-1 py-1.5 bg-white border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50 disabled:opacity-50 flex items-center justify-center gap-1"
                    >
                      <FileText className="w-3 h-3" />
                      导入本地文本文件 (.txt/.md)
                    </button>
                  </div>
                </div>
              )}

              <div className="flex-1 overflow-y-auto pr-2 space-y-3 min-h-0">
                {materials.length === 0 ? (
                  <div className="text-center py-10 text-gray-400 text-sm">
                    暂无资料，去收集一些吧
                  </div>
                ) : (
                  materials.map(mat => (
                    <div key={mat.id} 
                         onClick={() => handleOpenMaterial(mat)}
                         className="group relative p-3 border border-gray-100 bg-gray-50/50 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                         title="点击打开原始文件/链接">
                      <div className="flex items-center gap-2 mb-1 text-xs text-gray-500 font-medium pr-6">
                        {mat.type === 'url' ? <LinkIcon className="w-3 h-3 text-blue-500" /> : <File className="w-3 h-3 text-orange-500" />}
                        <span className="truncate flex-1">{mat.source}</span>
                      </div>
                      <button
                        onClick={(e) => handleDeleteMaterial(e, mat.id)}
                        className="absolute top-2 right-2 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md opacity-0 group-hover:opacity-100 transition-all"
                        title="删除资料"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <p className="text-sm text-gray-700 line-clamp-3">
                        {mat.summary}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* 右侧：AI 认知与思考区 */}
          <div className="lg:col-span-2 flex flex-col h-[600px] lg:h-full min-h-0">
            <div className="bg-white p-4 md:p-6 rounded-xl border border-gray-200 shadow-sm flex-1 flex flex-col min-h-0">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 shrink-0">
                <h2 className="font-bold text-gray-800 flex items-center gap-2">
                  <BrainCircuit className="w-5 h-5 text-green-500" />
                  AI 认知助手
                </h2>
                <div className="flex items-center gap-2">
                  {currentStage < 4 && !cognitionCard && (
                    <button 
                      onClick={advanceStage}
                      className="text-xs text-green-600 hover:text-green-700 bg-green-50 hover:bg-green-100 px-2 py-1 rounded-md transition-colors"
                    >
                      跳至下一阶段
                    </button>
                  )}
                  <span className="text-xs font-medium px-3 py-1 bg-green-50 text-green-700 rounded-full">
                    当前阶段：{STAGES[currentStage]} ({currentStage + 1}/5)
                  </span>
                </div>
              </div>
              
              <div className="flex-1 bg-gray-50/50 rounded-lg border border-gray-100 p-4 mb-4 overflow-y-auto">
                <div className="flex flex-col gap-4">
                  {messages.map((msg, idx) => (
                    <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                      {msg.role === 'assistant' && (
                        <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                          <BrainCircuit className="w-4 h-4 text-green-600" />
                        </div>
                      )}
                      <div className={`p-3 rounded-xl max-w-[80%] text-sm shadow-sm whitespace-pre-wrap ${
                        msg.role === 'user' 
                          ? 'bg-blue-600 text-white rounded-tr-none' 
                          : 'bg-white border border-gray-200 text-gray-700 rounded-tl-none'
                      }`}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                        <BrainCircuit className="w-4 h-4 text-green-600" />
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-gray-200 text-gray-500 rounded-tl-none flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> 思考中...
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>

              {cognitionCard ? (
                <div className="shrink-0 bg-green-50 border border-green-200 rounded-xl p-6 shadow-sm overflow-y-auto max-h-[50%]">
                  <h3 className="text-lg font-bold text-green-800 mb-4 flex items-center gap-2">
                    <BrainCircuit className="w-5 h-5" />
                    已形成的认知卡片
                  </h3>
                  <div className="space-y-4 text-sm text-gray-800">
                    <div>
                      <span className="font-semibold text-green-700 block mb-1">结论：</span>
                      <p>{cognitionCard.conclusion}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-green-700 block mb-1">核心理由：</span>
                      <ul className="list-disc pl-5 space-y-1">
                        {JSON.parse(cognitionCard.reasons || '[]').map((r: string, i: number) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                    {(JSON.parse(cognitionCard.counter_examples || '[]').length > 0) && (
                      <div>
                        <span className="font-semibold text-green-700 block mb-1">反面挑战：</span>
                        <ul className="list-disc pl-5 space-y-1">
                          {JSON.parse(cognitionCard.counter_examples || '[]').map((r: string, i: number) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {(JSON.parse(cognitionCard.boundaries || '[]').length > 0) && (
                      <div>
                        <span className="font-semibold text-green-700 block mb-1">适用边界：</span>
                        <ul className="list-disc pl-5 space-y-1">
                          {JSON.parse(cognitionCard.boundaries || '[]').map((r: string, i: number) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="relative shrink-0 flex flex-col gap-2">
                  {currentStage === 4 && !cognitionCard && (
                    <button 
                      onClick={handleGenerateCard}
                      disabled={isGeneratingCard}
                      className="self-start px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-colors text-sm font-medium flex items-center gap-2 disabled:opacity-50"
                    >
                      {isGeneratingCard ? <Loader2 className="w-4 h-4 animate-spin" /> : <BrainCircuit className="w-4 h-4" />}
                      {isGeneratingCard ? '生成中...' : '总结并生成认知卡片'}
                    </button>
                  )}
                  <div className="relative">
                    <textarea 
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      className="w-full pl-4 pr-12 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none shadow-sm"
                      placeholder="输入你的思考或回答 (Enter 发送)..."
                      rows={3}
                      disabled={isLoading || isGeneratingCard}
                    />
                    <button 
                      onClick={handleSend}
                      disabled={!input.trim() || isLoading || isGeneratingCard}
                      className="absolute bottom-3 right-3 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}