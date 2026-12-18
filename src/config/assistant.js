import { ChartNoAxesCombined, Utensils } from 'lucide-react'

export const assistantTopics = [
  { id: 'food', label: 'Food', description: 'Meals and nutrition', tone: 'violet', Icon: Utensils },
  { id: 'finance', label: 'Finance', description: 'Spending and savings', tone: 'green', Icon: ChartNoAxesCombined },
]

// One definition of the assistant's URL-driven mode for home, header and motion.
export function conversationMode(topic) {
  if (topic === 'choose') return 'choose'
  return assistantTopics.some(item => item.id === topic) ? 'chat' : 'home'
}

export function assistantMode(pathname, search) {
  return pathname === '/' ? conversationMode(new URLSearchParams(search).get('ask')) : 'dock'
}
