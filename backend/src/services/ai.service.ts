import { env } from '../env'
import { HttpError } from '../middleware/errorHandler'

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export async function chatWithAi(messages: ChatMessage[]): Promise<string> {
  if (!env.deepseekApiKey) {
    throw new HttpError(500, 'INTERNAL', '未配置 DEEPSEEK_API_KEY，请在 backend/.env 中填写')
  }

  let res: Response
  try {
    res = await fetch(`${env.deepseekBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.deepseekApiKey}`,
      },
      body: JSON.stringify({ model: env.deepseekModel, messages, stream: false }),
    })
  } catch {
    throw new HttpError(502, 'INTERNAL', '无法连接 AI 服务')
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    console.error('[ai] 调用失败', res.status, text.slice(0, 300))
    throw new HttpError(502, 'INTERNAL', `AI 调用失败（${res.status}）`)
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  const reply = data.choices?.[0]?.message?.content
  if (!reply) {
    throw new HttpError(502, 'INTERNAL', 'AI 返回内容为空')
  }
  return reply
}

/** 流式调用，逐段产出 delta 文本 */
export async function* streamChatWithAi(messages: ChatMessage[]): AsyncGenerator<string> {
  if (!env.deepseekApiKey) {
    throw new HttpError(500, 'INTERNAL', '未配置 DEEPSEEK_API_KEY，请在 backend/.env 中填写')
  }

  let res: Response
  try {
    res = await fetch(`${env.deepseekBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.deepseekApiKey}`,
      },
      body: JSON.stringify({ model: env.deepseekModel, messages, stream: true }),
    })
  } catch {
    throw new HttpError(502, 'INTERNAL', '无法连接 AI 服务')
  }

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => '')
    console.error('[ai] 调用失败', res.status, text.slice(0, 300))
    throw new HttpError(502, 'INTERNAL', `AI 调用失败（${res.status}）`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      const t = line.trim()
      if (!t.startsWith('data:')) continue
      const payload = t.slice(5).trim()
      if (!payload || payload === '[DONE]') continue
      try {
        const json = JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] }
        const delta = json.choices?.[0]?.delta?.content
        if (delta) yield delta
      } catch {
        // 忽略无法解析的片段
      }
    }
  }
}
