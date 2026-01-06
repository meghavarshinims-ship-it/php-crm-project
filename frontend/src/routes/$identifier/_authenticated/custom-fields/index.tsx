import index from '@/features/custom-fields'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/custom-fields/',
)({
  component: index,
})
