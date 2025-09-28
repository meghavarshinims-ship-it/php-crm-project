import { createFileRoute } from '@tanstack/react-router'
import Lot from '@/features/lot'

export const Route = createFileRoute('/$identifier/_authenticated/lot/')({
  component: Lot,
})

