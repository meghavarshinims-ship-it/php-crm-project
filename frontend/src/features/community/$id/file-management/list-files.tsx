import { Loader2, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import useListFiles from '../hooks/useListFiles'
import EditIcon from '@/assets/Employee/EditIcon.svg';

type CommunityListFilesProps = {
  onEdit?: (row: any) => void
  onDelete?: (row: any) => void
  onStatusChange?: (row: any, status: boolean) => void
}

export default function CommunityListFiles(props: CommunityListFilesProps) {
  const { data: filesResponse, isLoading: isLoadingFiles } = useListFiles()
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
            {filesResponse && filesResponse.data.length === 0 && (
              <tr>
                <td colSpan={7} className='px-4 py-3 text-center'>
                  No files found.
                </td>
              </tr>
            )}
            {isLoadingFiles && (
              <tr>
                <td colSpan={7} className='px-4 py-3 text-center'>
                  <div className='flex items-center justify-center'>
                    <Loader2 className='h-6 w-6 animate-spin' />
                  </div>
                </td>
              </tr>
            )}
            {filesResponse?.data.map((row, idx) => (
              <tr key={row.file_name} className='border-b last:border-b-0'>
                <td className='px-4 py-3'>{idx + 1}</td>
                <td className='px-4 py-3'>{row.title}</td>
                <td className='px-4 py-3'>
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
                      checked={row.is_online}
                      onCheckedChange={(val) =>
                        props?.onStatusChange?.(row, val)
                      }
                    />
                    <span
                      className={
                        row.is_online
                          ? 'text-sm font-medium text-green-600'
                          : 'text-sm font-medium text-red-600'
                      }
                    >
                      {row.is_online ? 'Online' : 'Offline'}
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
