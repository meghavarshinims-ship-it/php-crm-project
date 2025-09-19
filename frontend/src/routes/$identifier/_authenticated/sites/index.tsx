import Sites from '@/features/sites'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/sites/')({
  component: Sites,
})

