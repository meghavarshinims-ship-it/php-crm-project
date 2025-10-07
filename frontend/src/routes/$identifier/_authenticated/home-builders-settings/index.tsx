import { createFileRoute } from '@tanstack/react-router'
import HomeBuildersSettings from '@/features/home-builders-settings'

export const Route = createFileRoute(
  '/$identifier/_authenticated/home-builders-settings/',
)({
  component: HomeBuildersSettings,
})

