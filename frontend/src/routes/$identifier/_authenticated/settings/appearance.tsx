import { createFileRoute } from '@tanstack/react-router'
import SettingsAppearance from '@/features/settings/appearance'

export const Route = createFileRoute('/$identifier/_authenticated/settings/appearance')({
  component: SettingsAppearance,
})
