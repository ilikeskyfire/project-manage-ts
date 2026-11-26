import { request } from './client'
import type { User } from '../types/api'

export function fetchMe(): Promise<User> {
  return request<User>('/api/me')
}
