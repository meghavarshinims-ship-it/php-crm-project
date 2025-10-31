import { createFileRoute } from '@tanstack/react-router'
import CompanyList from '@/features/company'

export const Route = createFileRoute(
  '/$identifier/_authenticated/company/' as any
)({
  component: CompanyList,
})
