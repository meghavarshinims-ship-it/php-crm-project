import { createFileRoute } from '@tanstack/react-router'
import Apps from '@/features/apps'

export const Route = createFileRoute('/$identifier/_authenticated/apps/')({
  component: Apps,
})
