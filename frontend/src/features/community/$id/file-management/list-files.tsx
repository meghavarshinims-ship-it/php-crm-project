import { Loader2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import useListFiles from '../hooks/useListFiles'
import EditIcon from '@/assets/Employee/EditIcon.svg';
import Pagination from '@/components/pagination/pagination';

type CommunityListFilesProps = {
  onEdit?: (row: any) => void
  onDelete?: (row: any) => void
  onStatusChange?: (row: any, status: boolean) => void
}

export default function CommunityListFiles(props: CommunityListFilesProps) {
const [page, setPage] = useState(1);
const { data: filesResponse, isLoading: isLoadingFiles } = useListFiles(page);

console.log(page);


  return (
    <div>
      <div className='overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm'>
        <table className='min-w-full border-collapse'>
          <thead>
            <tr className='bg-gray-100'>
              <th className='px-4 py-3 text-left font-semibold'>Sl.No</th>
              <th className='px-4 py-3 text-left font-semibold'>Title</th>
              <th className='px-4 py-3 text-left font-semibold'>File Name</th>
              <th className='px-4 py-3 text-left font-semibold'>Category</th>
              <th className='px-4 py-3 text-left font-semibold'>Sort Order</th>
              <th className='px-4 py-3 text-left font-semibold'>Status</th>
              <th className='px-4 py-3 text-left font-semibold'>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filesResponse?.files && filesResponse.files.length === 0 && (
              <tr>
                <td colSpan={7} className='px-4 py-3 text-center'>
                  No files found.
                </td>
              </tr>
            )}
            {isLoadingFiles &&  (
              <tr>
                <td colSpan={7} className='px-4 py-3 text-center'>
                  <div className='flex items-center justify-center'>
                    <Loader2 className='h-6 w-6 animate-spin' />
                  </div>
                </td>
              </tr>
            )}
            {filesResponse?.files?.map((row, idx) => { 
                const currentPage = filesResponse?.meta?.current_page || 1;
              const perPage = filesResponse?.meta?.per_page || filesResponse?.files?.length || 1;
              const serialNumber = (currentPage - 1) * perPage + idx + 1;

              return (
              <tr key={row.id} className='border-b last:border-b-0'>
                <td className='px-4 py-3'>{serialNumber}</td>
                <td className='px-4 py-3'>{row.title}</td>
                <td className='px-4 py-3' >
                  <a
                    href={row.file_url}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='text-[#5f3cff] underline'
                  >
                    {row.file_name.length > 24
                      ? row.file_name.slice(0, 21) + '...'
                      : row.file_name}
                  </a>
                </td>
                <td className='px-4 py-3'>{row.category}</td>
                <td className='px-4 py-3'>
                  <Input
                    className='w-16'
                    type='number'
                    value={row.sort_order}
                    min={1}
                    disabled
                  />
                </td>
                <td className='px-4 py-3'>
                  <div className='flex items-center gap-2'>
                    <Switch
                      checked={row.is_online === '1' ? true: false}
                      onCheckedChange={(val) =>
                        props?.onStatusChange?.(row, val)
                      }
                    />
                    <span
                      className={
                       row.is_online === '1' 
                          ? 'text-sm font-medium text-green-600'
                          : 'text-sm font-medium text-red-600'
                      }
                    >
                      {row.is_online === '1' ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </td>
                <td className='px-4 py-3'>
                  <div className='flex gap-3'>
                    <button
                      className='rounded'
                      onClick={() => props?.onEdit?.(row)}
                    >
                      <img src={EditIcon} alt="edit" className="h-5 w-5" />
                    </button>
                    <button
                      className='rounded p-2'
                      onClick={() => props?.onDelete?.(row)}
                    >
                        <Trash2 className="h-5 w-5 text-red-500" />
                    </button>
                  </div>
                </td>
              </tr>
             )})}
          </tbody>
        </table>

        
      </div>
       {filesResponse?.meta && filesResponse.files.length > 0 && (
                            <Pagination
                        page={page}
                        total={filesResponse?.meta.total ?? 0}     
                        pageSize={filesResponse?.meta.per_page ?? 10} 
                        onPageChange={setPage}
                      />
                    )}

    </div>
  )
}
