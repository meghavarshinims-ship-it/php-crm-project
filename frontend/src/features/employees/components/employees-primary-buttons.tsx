import { IconFileTypeCsv, IconPlus } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { useEmployees } from '../context/employees-context'

export function EmployeesPrimaryButtons() {
  const { setOpen } = useEmployees()
  return (
    <div className='flex gap-2'>
      <Button
        variant='outline'
        className='space-x-1'
      //onClick={() => setOpen('invite1')}
      >
        <IconFileTypeCsv size={18} /> <span>Export CSV</span> 
      </Button>
      <Button
        className='space-x-1'
      onClick={() => setOpen('add')}
      >
        <IconPlus size={18} /><span>Add Employee</span> 
      </Button>
    </div>
  )
}
