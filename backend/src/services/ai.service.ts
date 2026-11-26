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
