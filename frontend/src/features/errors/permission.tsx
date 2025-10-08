import { useRouter} from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export default function PermissionError() {
  //const navigate = useNavigate()
  const { history } = useRouter()
  //const { identifier } = useParams({ strict: false })
  return (
    <div className='h-svh'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2'>
        <h1 className='text-[7rem] leading-tight font-bold'>404</h1>
        <span className='font-medium'>Access Denied</span>
        <p className='text-muted-foreground text-center'>
          You don’t have permission to view this page. <br />
          If you think you should have access, please reach out to the support team.
        </p>
        <div className='mt-6 flex gap-4'>
          <Button variant='outline' onClick={() => history.go(-1)}>
            Go Back
          </Button>
          {/* <Button onClick={() => navigate({ to: `/${identifier}` })}>Back to Home</Button> */}
        </div>
      </div>
    </div>
  )
}
