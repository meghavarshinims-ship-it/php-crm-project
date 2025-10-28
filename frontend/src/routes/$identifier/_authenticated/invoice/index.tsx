import { createFileRoute } from '@tanstack/react-router'
import InvoiceList from '@/features/invoice'

export const Route = createFileRoute('/$identifier/_authenticated/invoice/')({
  component: InvoiceList,
})
