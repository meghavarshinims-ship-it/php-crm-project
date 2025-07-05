import { createFileRoute } from '@tanstack/react-router'
import SettingsDisplay from '@/features/settings/display'

export const Route = createFileRoute('/$identifier/_authenticated/settings/display')({
  component: SettingsDisplay,
})
