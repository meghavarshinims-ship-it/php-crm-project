import AddCompanyForm from '@/features/company/$id/From'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/company/$id/' as any,
)({
  component: AddCompanyForm,
})


