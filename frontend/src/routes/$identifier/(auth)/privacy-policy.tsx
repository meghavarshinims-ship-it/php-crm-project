import { createFileRoute } from '@tanstack/react-router'
import Index from '@/features/privacy-policy'

export const Route = createFileRoute('/$identifier/(auth)/privacy-policy')({
  component: Index,
})

