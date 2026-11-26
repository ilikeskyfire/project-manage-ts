import { request } from './client'

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export function sendChat(messages: ChatMessage[]): Promise<{ reply: string }> {
  return request<{ reply: string }>('/api/ai/chat', { method: 'POST', body: JSON.stringify({ messages }) })
}
