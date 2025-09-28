import { createFileRoute } from '@tanstack/react-router'
import editLot from '@/features/lot/editLot'

export const Route = createFileRoute('/$identifier/_authenticated/lot/editLot')({
  component: editLot,
})
