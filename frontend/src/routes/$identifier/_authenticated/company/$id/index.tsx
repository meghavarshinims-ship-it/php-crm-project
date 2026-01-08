import AddCompanyForm from '@/features/company/$id/From'
import { createFileRoute } from '@tanstack/react-router'
import { withAuth } from '@/components/withAuthAccess'
import NotFoundError from '@/features/errors/not-found-error'
import { useAuth } from '@/context/AuthContext';


const ProtectedAddCompany = withAuth(AddCompanyForm, 'company.add')

export const Route = createFileRoute(
  '/$identifier/_authenticated/company/$id/'
)({
  component: () => {
    const { identifier } = Route.useParams()
      const { company } = useAuth() 
   if (identifier !== 'admin' && !company?.reseller_id)  {
      return <NotFoundError />
    }
    return <ProtectedAddCompany />
  },
})