import { createFileRoute } from '@tanstack/react-router'
import CompanyList from '@/features/company'
import { useAuth } from '@/context/AuthContext';
import { withAuth } from '@/components/withAuthAccess'
import NotFoundError from '@/features/errors/not-found-error'

const ProtectedCompany = withAuth(CompanyList, 'company.add')

export const Route = createFileRoute(
  '/$identifier/_authenticated/company/'
)({
  component: () => {
    const { identifier } = Route.useParams()
        const { company } = useAuth() // Get company here
        
if (identifier !== 'admin' && !company?.reseller_id) {
      return <NotFoundError />
    }
    return <ProtectedCompany />
  },
})


