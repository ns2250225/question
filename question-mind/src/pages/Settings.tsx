import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, Key, Globe, Cpu } from 'lucide-react';

export default function Settings() {
  const [config, setConfig] = useState({
    apiKey: '',
    baseURL: '',
    model: ''
  });
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    // Load config from localStorage
    setConfig({
      apiKey: localStorage.getItem('openai_api_key') || '',
      baseURL: localStorage.getItem('openai_base_url') || '',
      model: localStorage.getItem('openai_model') || ''
    });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setConfig(prev => ({ ...prev, [name]: value }));
    setIsSaved(false);
  };

  const handleSave = () => {
    localStorage.setItem('openai_api_key', config.apiKey);
    localStorage.setItem('openai_base_url', config.baseURL);
    localStorage.setItem('openai_model', config.model);
    
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="p-4 md:p-8 w-full max-w-5xl mx-auto h-full overflow-y-auto">
      <header className="mb-6 md:mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 flex items-center gap-3">
          <SettingsIcon className="w-6 h-6 md:w-8 md:h-8 text-gray-600" />
          全局设置
        </h1>
        <p className="text-sm md:text-base text-gray-500 mt-2">配置您的 AI 助手及其他偏好。</p>
      </header>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gray-50/50">
          <h2 className="text-lg font-semibold text-gray-800">AI 模型配置</h2>
          <p className="text-sm text-gray-500">
            支持 OpenAI 官方接口，或者任何兼容 OpenAI 格式的第三方模型（如 Ollama、DeepSeek 等）。
          </p>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Globe className="w-4 h-4 text-gray-400" />
              API Base URL
            </label>
            <input
              type="url"
              name="baseURL"
              value={config.baseURL}
              onChange={handleChange}
              placeholder="默认: https://api.openai.com/v1"
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
            <p className="text-xs text-gray-400 mt-1.5">
              如果您使用本地代理或第三方中转服务，请在此处填写对应的请求地址。
            </p>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Key className="w-4 h-4 text-gray-400" />
              API Key <span className="text-red-500">*</span>
            </label>
            <input
              type="password"
              name="apiKey"
              value={config.apiKey}
              onChange={handleChange}
              placeholder="sk-..."
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Cpu className="w-4 h-4 text-gray-400" />
              模型名称 (Model)
            </label>
            <input
              type="text"
              name="model"
              value={config.model}
              onChange={handleChange}
              placeholder="默认: gpt-3.5-turbo"
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
            <p className="text-xs text-gray-400 mt-1.5">
              例如: gpt-4o, claude-3-opus, qwen-max 等。
            </p>
          </div>
        </div>

        <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex justify-end">
          <button
            onClick={handleSave}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-medium transition-all ${
              isSaved 
                ? 'bg-green-500 text-white' 
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            <Save className="w-5 h-5" />
            {isSaved ? '已保存' : '保存配置'}
          </button>
        </div>
      </div>
    </div>
  );
}