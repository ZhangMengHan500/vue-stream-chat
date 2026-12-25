export type Role = 'user' | 'assistant'
export type Status = 'streaming' | 'done' | 'failed' | 'stopped'
export type Mode = 'standard' | 'brief'

export interface Turn {
  role: Role
  content: string
}

export interface Message extends Turn {
  status: Status
  error?: string
}

export interface Conversation {
  id: string
  title: string
  createdAt: number
  messages: Message[]
}

export interface ChatRequest {
  messages: Turn[]
  mode: Mode
  retry: boolean
}
