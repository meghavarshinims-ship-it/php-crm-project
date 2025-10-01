import { createFileRoute } from '@tanstack/react-router'
import AddModalHomePage from '@/features/model-homes/add/Index'
export const Route = createFileRoute(
  '/$identifier/_authenticated/model-homes/edit/$id',
)({
  component: AddModalHomePage,
})
