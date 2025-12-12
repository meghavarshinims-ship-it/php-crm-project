import Index from '@/features/opportunities/add'
import { AddOpportunity } from '@/features/opportunities/add/addOpportunity'
import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from "react-i18next"

export const Route = createFileRoute(
  '/$identifier/_authenticated/opportunities/add/opportunity',
)({
  component: RouteComponent,
})

function RouteComponent() {
  const { t } = useTranslation();
  
  return (
    <Index 
      component={<AddOpportunity />} 
      title={t("opportunity.header_add_opportunity")}
    />
  )
}