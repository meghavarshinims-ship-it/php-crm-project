import { createFileRoute } from '@tanstack/react-router'
import Products from '@/features/products'

export const Route = createFileRoute('/$identifier/_authenticated/products/')({
  component: Products,
})
