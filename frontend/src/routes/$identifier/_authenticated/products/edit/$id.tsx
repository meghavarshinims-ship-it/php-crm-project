import { createFileRoute } from '@tanstack/react-router'
import EditProduct from '@/features/products/edit/EditProduct'

export const Route = createFileRoute(
  '/$identifier/_authenticated/products/edit/$id',
)({
  component: EditProduct,
})
