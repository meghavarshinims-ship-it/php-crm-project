import { createFileRoute } from '@tanstack/react-router'
import AddProduct from '@/features/products/add'

export const Route = createFileRoute('/$identifier/_authenticated/products/add/')({
  component: AddProduct,
})
