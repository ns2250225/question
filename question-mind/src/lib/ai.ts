export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIConfig {
  apiKey: string;
  baseURL?: string;
  model?: string;
}

export async function chatCompletion(
  messages: ChatMessage[],
  config: AIConfig,
  responseFormat?: 'json_object' | 'text'
): Promise<string> {
  const baseURL = config.baseURL || 'https://api.openai.com/v1';
  const model = config.model || 'gpt-3.5-turbo';

  const response = await fetch(`${baseURL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      ...(responseFormat === 'json_object' ? { response_format: { type: 'json_object' } } : {})
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `API 请求失败: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}
