import { ChartNoAxesCombined, Utensils } from 'lucide-react'
import { isWorkspaceEnabled } from './workspaces'

export const assistantTopics = [
  { id: 'food', workspaceId: 'nutrition', label: 'Food', description: 'Meals and nutrition', tone: 'violet', Icon: Utensils },
  { id: 'finance', workspaceId: 'finance', label: 'Finance', description: 'Spending and savings', tone: 'green', Icon: ChartNoAxesCombined },
]

// One definition of the assistant's URL-driven mode for home, header and motion.
export function conversationMode(topic) {
  if (topic === 'choose') return 'choose'
  return assistantTopics.some(item => item.id === topic) ? 'chat' : 'home'
}

export function assistantMode(pathname, search) {
  return pathname === '/' ? conversationMode(new URLSearchParams(search).get('ask')) : 'dock'
}

export function enabledAssistantTopics(user) {
  return assistantTopics.filter(({ workspaceId }) => isWorkspaceEnabled(user, workspaceId))
}
