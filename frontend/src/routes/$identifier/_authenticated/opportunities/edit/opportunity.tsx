import Index from '@/features/opportunities/edit'
import EditOpportunities from '@/features/opportunities/edit/editOpportunity'
import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from "react-i18next";

export const Route = createFileRoute(
  '/$identifier/_authenticated/opportunities/edit/opportunity',
)({
  component: RouteComponent,
})

function RouteComponent() {
  const { t } = useTranslation();
  
  return (
    <Index 
      component={<EditOpportunities />} 
      title={t("opportunity.edit_opportunity.edit_opportunity_header")} 
    />
  )
}