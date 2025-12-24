import { Loader2, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import useListFiles from '../hooks/useListFiles'
import { useTranslation } from 'react-i18next'
import EditIcon from '@/assets/Employee/EditIcon.svg';
import Pagination from '@/components/pagination/pagination';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from '@/context/AuthContext';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
type CommunityListFilesProps = {
  onEdit?: (row: any) => void
  onDelete?: (row: any) => void
  onStatusChange?: (row: any, status: boolean) => void
  type: string
  formID: string
  page:number
  setPage: (p: number) => void
}

const permissionMap: Record<string, string> = {
  homes: "community",
  home_design: "home_designs",
};


export default function CommunityListFiles(props: CommunityListFilesProps) {
  const { t, i18n } = useTranslation()

const { data: filesResponse, isLoading: isLoadingFiles } = useListFiles(props.page,props?.type,props?.formID, i18n.language);

 const { user, company } = useAuth();
  const typePermission = permissionMap[props.type] ?? props.type;
  const isHomeBuilder = company?.crm_type === "homeBuilder";
  const hasAddPermission = user?.permissions?.includes(
    `home_builders.${typePermission}.delete`
  );


  return (
    <div>
      <div className='overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm'>
        <Table className='min-w-full border-collapse'>
          <TableHeader>
            <TableRow className='bg-gray-100'>
              <TableCell className='px-4 py-3 text-left font-semibold'>{t('common.slNo')}</TableCell>
              <TableCell className='px-4 py-3 text-left font-semibold'>{t('common.title')}</TableCell>
              <TableCell className='px-4 py-3 text-left font-semibold'>{t('common.file')}</TableCell>
              <TableCell className='px-4 py-3 text-left font-semibold'>{t('common.category')}</TableCell>
              <TableCell className='px-4 py-3 text-left font-semibold'>{t('common.sortOrder')}</TableCell>
              <TableCell className='px-4 py-3 text-left font-semibold'>{t('common.status')}</TableCell>
              <TableCell className='px-4 py-3 text-left font-semibold'>{t('common.actions')}</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filesResponse?.files && filesResponse.files.length === 0 && (
              <TableRow className='group h-[50px] hover:bg-[#E7EBF5] transition-colors duration-150'>
                <TableCell colSpan={7} className='px-4 py-3 text-center'>
                  {t('community.fileManagement.noFilesFound')}
                </TableCell>
              </TableRow>
            )}
            {isLoadingFiles &&  (
              <TableRow>
                <TableCell colSpan={7} className='px-4 py-3 text-center'>
                  <div className='flex items-center justify-center'>
                    <Loader2 className='h-6 w-6 animate-spin' />
                  </div>
                </TableCell>
              </TableRow>
            )}
            {filesResponse?.files?.map((row, idx) => { 
                const currentPage = filesResponse?.meta?.current_page || 1;
              const perPage = filesResponse?.meta?.per_page || filesResponse?.files?.length || 1;
              const serialNumber = (currentPage - 1) * perPage + idx + 1;

              return (
              <TableRow key={row.id} className='group h-[50px] hover:bg-[#E7EBF5] transition-colors duration-150'>
                <TableCell className='px-4 py-3'>{serialNumber}</TableCell>
                <TableCell className='px-4 py-3'>{row.title}</TableCell>
                <TableCell className='px-4 py-3' >
                  <a
                    href={row.file_url}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='text-[#5f3cff] underline'
                  >
                   <img src={row.file_url} className="w-20 h-20 object-cover max-w-fit" />
                  </a>
                </TableCell>
                <TableCell className='px-4 py-3'>{row.category}</TableCell>
                <TableCell className='px-4 py-3'>
                  <Input
                    className='w-16'
                    type='number'
                    value={row.sort_order}
                    min={1}
                    disabled
                  />
                </TableCell>
                <TableCell className='px-4 py-3'>
                  <div className='flex items-center gap-2'>
                   
                    <span
                      className={
                       row.is_online === '1'
                          ? 'text-sm font-medium text-green-600'
                          : 'text-sm font-medium text-red-600'
                      }
                    >
                      {row.is_online === '1' ? t('common.online') : t('common.offline')}
                    </span>
                  </div>
                </TableCell>
                <TableCell className='px-4 py-3'>
                  <div className='flex gap-1'>
                   <TooltipProvider>
                          <div className="flex gap-2">
                            {/* Edit Button */}
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  className=""
                                  onClick={() => props?.onEdit?.(row)}
                                >
                                  <img src={EditIcon} alt="edit" className="h-5 w-5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{t('common.edit')}</p>
                              </TooltipContent>
                            </Tooltip>

                            {/* Delete Button */}
                            {isHomeBuilder && hasAddPermission && (<Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  className=""
                                  onClick={() => props?.onDelete?.(row)}
                                >
                                  <Trash2 className="h-5 w-5 text-red-500" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{t('common.delete')}</p>
                              </TooltipContent>
                            </Tooltip> )}
                          </div>
                        </TooltipProvider>

                  </div>
                </TableCell>
              </TableRow>
             )})}
          </TableBody>
        </Table>

        
      </div>
       {filesResponse?.meta && filesResponse.files.length > 0 && (
                            <Pagination
                        page={props.page}
                        total={filesResponse?.meta.total ?? 0}     
                        pageSize={filesResponse?.meta.per_page ?? 10} 
                        lastSize={filesResponse?.meta.last_page ?? 1}
                        onPageChange={props.setPage}
                      />
                    )}

    </div>
  )
}
