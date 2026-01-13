import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from '@tanstack/react-router'
import { Archive, ArchiveRestore, Check, Copy, LoaderCircle, MoreVertical, Search, Share2, Trash2, X } from 'lucide-react'
import showEmptyIconCalender from '@/assets/calender_management.svg'
import { usePermissionStore } from '@/stores/permissionStore'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { SearchableSelect } from '@/components/ui/searchable-dropdown'
import DataTableNewPagination, {

} from '@/components/common-table/pagination/DataTableNewPagination'
import { EmptyCardState } from '../contacts/components/EmptyCard/EmptyState'
import { useDebounce } from '../media-storage/hooks/useDebounce'
import { FilterDropdown } from './components/fiter-dropdown'
import { ShareCalendarModal } from './components/share-calendar-modal'
import { useArchieveCalendar } from './hooks/useArchieveCalendar'
import { useDeleteCalendar } from './hooks/useDeleteCalendar'
import { useDuplicateCalendar } from './hooks/useDuplicateCalendar'
import { useListCalendars } from './hooks/useListCalendars'
import { useListTeamMembers } from './hooks/useListTeamMember'
import { useToggleStatus } from './hooks/useToggleStatus'
import AddCalendarModal from './manage-calendar/add-calendar-dialog'
import { listCalendar } from './api/list-calendar'
import { useTranslation } from 'react-i18next'

export default function CalendarManagement() {
  const { t , i18n} = useTranslation()
  const router = useRouter()
  const { identifier } = useParams({
    from: '/$identifier/_authenticated/calendar/',
  })
  const { mutateAsync: deleteCalendar, isPending: isDeleting } =
    useDeleteCalendar()

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [ownedByFilter, setOwnedByFilter] = useState('All')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedCalendars, setSelectedCalendars] = useState<number[]>([])
  const queryClient = useQueryClient()

  const handleSelectCalendar = (id: number, checked: boolean) => {
    if (checked) {
      setSelectedCalendars((prev) => [...prev, id])
    } else {
      setSelectedCalendars((prev) => prev.filter((calId) => calId !== id))
    }
  }

  const minimalTable = {
    getState: () => ({
      pagination: { pageIndex: currentPage - 1, pageSize: 10 },
    }),
    setPageIndex: (index: number) => setCurrentPage(index + 1),
    getCanPreviousPage: () => currentPage > 1,
    getCanNextPage: () =>
      currentPage < (listCalenderResponse?.meta?.last_page ?? 1),
    previousPage: () => setCurrentPage(Math.max(1, currentPage - 1)),
    nextPage: () => setCurrentPage(currentPage + 1),
    getPageCount: () => listCalenderResponse?.meta?.last_page ?? 1,
  }

  const [searchValue, setSearchValue] = useState('')
  // Debounce search value to avoid too many API calls
  const debouncedSearchValue = useDebounce(searchValue, 500) // 300ms delay
  // Fetch team members using the debounced search value
  const { data: teamMember, isLoading: teamMemberLoading } = useListTeamMembers(
    {
      q: debouncedSearchValue,
      lang: i18n.language,
    },

  )

  const { mutateAsync: duplicateCalendar, isPending: isDuplicating } =
    useDuplicateCalendar()
  const { mutateAsync: archiveCalendar, isPending: isArchiving } =
    useArchieveCalendar()
  const { mutateAsync: toggleCalendarStatus, isPending: isToggling } =
    useToggleStatus()

  const debouncedSearchTerm = useDebounce(searchTerm, 500)

  const { data: listCalenderResponse, isLoading: loadingCalendars, isFetching: isFetchingCalendars } =
    useListCalendars({
      page: currentPage,
      limit: 10,
      team_member_id: ownedByFilter === 'All' ? undefined : ownedByFilter,
      status: statusFilter === 'All' ? undefined : statusFilter?.toLowerCase(),
      type: typeFilter === 'All' ? undefined : typeFilter?.toLowerCase(),
      q: debouncedSearchTerm,
      lang: i18n.language
    })

  const filters = {
    search: debouncedSearchTerm,
    status: statusFilter === 'All' ? undefined : statusFilter?.toLowerCase(),
    type: typeFilter === 'All' ? undefined : typeFilter?.toLowerCase(),
    ownedBy: ownedByFilter === 'All' ? undefined : ownedByFilter,
  }

  const clearFilters = () => {
    setSearchTerm('')
    setStatusFilter('All')
    setTypeFilter('All')
    setOwnedByFilter('All')
  }

  const handleDeleteCalendar = async (id: string) => {
    await deleteCalendar(id)
  }

  const handleDuplicateCalendar = async (id: string) => {
    await duplicateCalendar(id)
  }

  const handleArchieveCalendar = async (id: string) => {
    await archiveCalendar(id)
  }

  const toggleStatus = async (id: string) => {
    await toggleCalendarStatus(id)
  }

  const hasActiveFilters =
    searchTerm ||
    statusFilter !== 'All' ||
    typeFilter !== 'All' ||
    ownedByFilter !== 'All'

  // const totalPages = Math.ceil((listCalenderResponse?.meta?.total || 0) / 10)
  // const pages = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <div className='min-h-screen  p-2'>
      <div>
        {/* Header with Search and Filters */}
        <div className='mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
          <div className='flex flex-row flex-wrap gap-2 sm:flex-row sm:flex-wrap sm:items-center xl:gap-4'>
            {/* Search */}
            <div className='relative w-full sm:w-80'>
              <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400' />
              <Input
                placeholder={t('calendar.search_placeholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className='pl-10'
              />
            </div>

            {/* Status Filter */}
            <FilterDropdown
              label={t('calendar.status')}
              value={statusFilter}
              className='w-full sm:w-auto'
              onValueChange={setStatusFilter}
              options={[
                { value: 'All', label: t('calendar.all') },
                { value: 'active', label: t('calendar.active') },
                { value: 'inactive', label: t('calendar.inactive') },
              ]}
            />

            {/* Type Filter */}
            <FilterDropdown
              label={t('calendar.type')}
              value={typeFilter}
              className='w-full sm:w-auto'
              onValueChange={setTypeFilter}
              options={[
                { value: 'All', label: t('calendar.all') },
                { value: 'Personal', label: t('calendar.personal') },
                { value: 'Event', label: t('calendar.event') },
              ]}
            />

            {/* Owned By Filter */}
            <SearchableSelect
              value={ownedByFilter}
              onValueChange={(value) => setOwnedByFilter(value)}
              placeholder={t('calendar.select_team_member')}
              searchPlaceholder={t('calendar.search_team_members')}
              emptyMessage={t('calendar.no_team_member_found')}
              className='w-full sm:w-60'
              onSearch={async (value) => {
                setSearchValue(value)
                return []
              }}
              searchResults={
                teamMember?.data?.map((el) => ({
                  label: `${el.first_name ?? 'Unknown'} ${el.last_name ?? ''}`,
                  value: el.id?.toString(),
                })) ?? []
              }
              isLoading={teamMemberLoading}
              debounceMs={300}
            />

            {/* Clear Filter */}
            {hasActiveFilters && (
              <Button
                variant='ghost'
                size='sm'
                onClick={clearFilters}
                className='w-full text-gray-600 hover:text-gray-900 sm:w-auto justify-end sm:justify-center'
              >
                <X className='mr-1 h-4 w-4' />
                {t('calendar.clear_filter')}
              </Button>
            )}
          </div>

          {/* Help Button */}
          <div className='flex justify-end lg:justify-start'>
            <AddCalendarModal
              timeZone={listCalenderResponse?.meta?.company_timezone ?? null}
            />
          </div>
        </div>

        {/* Table */}
        <div className='rounded-lg bg-white shadow'>
          <div className='overflow-x-auto'>
            <table className='w-full'>
              <thead className='border-b hover:bg-[#E7EBF5] bg-[#F3F4F8]'>
                <tr>
                  <th className='w-12 px-4 py-3'>
                    <Checkbox
                      checked={
                        selectedCalendars.length ===
                        listCalenderResponse?.data?.length
                      }
                      onCheckedChange={(checked) => {
                        if (checked) {
                          console.log(
                            listCalenderResponse?.data?.map((calendar) =>
                              calendar.id.toString()
                            )
                          )
                          setSelectedCalendars(
                            listCalenderResponse?.data?.map(
                              (calendar) => calendar.id
                            ) ?? []
                          )
                        } else {
                          setSelectedCalendars([])
                        }
                      }}
                    />
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    {t('calendar.calendar_name')}
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    {t('calendar.duration')}
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    {t('calendar.type')}
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    {t('calendar.status')}
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    {t('calendar.date_updated')}
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    {t('calendar.action')}
                  </th>
                </tr>
              </thead>
              <tbody className='divide-y divide-gray-200'>
                {loadingCalendars || isFetchingCalendars ? (
                  <tr>
                    <td colSpan={7}>
                      <div className='flex items-center justify-center py-8'>
                        <LoaderCircle className='h-6 w-6 animate-spin text-gray-400' />
                      </div>
                    </td>
                  </tr>
                ) : listCalenderResponse?.data?.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <div className='flex flex-col items-center justify-center py-8 text-gray-500'>
                        <EmptyCardState
                          imageSrc={showEmptyIconCalender}
                          title={t('calendar.no_data_found')}
                        />
                      </div>
                    </td>
                  </tr>
                ) : (
                  listCalenderResponse?.data?.map((calendar) => (
                    <TableRow
                      key={calendar.id}
                      calendar={calendar}
                      handleDeleteCalendar={handleDeleteCalendar}
                      handleDuplicateCalendar={handleDuplicateCalendar}
                      isDeleting={isDeleting}
                      isDuplicating={isDuplicating}
                      router={router}
                      identifier={identifier}
                      handleArchieveCalendar={handleArchieveCalendar}
                      isArchiving={isArchiving}
                      toggleStatus={toggleStatus}
                      isToggling={isToggling}
                      handleSelectCalendar={handleSelectCalendar}
                      selectedCalendars={selectedCalendars}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {/* <div className='flex items-center justify-between border-t px-4 py-3'>
            <div className='flex items-center gap-2'>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className='mr-1 h-4 w-4' />
                Go Back
              </Button>
            </div>

            <div className='flex items-center gap-1'>
              {pages.map((page) => (
                <Button
                  key={page}
                  variant={currentPage === page ? 'default' : 'ghost'}
                  size='sm'
                  onClick={() => setCurrentPage(page)}
                  className={currentPage === page ? 'bg-primary' : ''}
                >
                  {page}
                </Button>
              ))}
              {totalPages > 5 && (
                <>
                  <span className='px-2 text-sm text-gray-500'>...</span>
                  <Button
                    variant='ghost'
                    size='sm'
                    onClick={() => setCurrentPage(totalPages)}
                  >
                    {totalPages}
                  </Button>
                </>
              )}
            </div>

            <div className='flex items-center gap-2'>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => setCurrentPage(Math.min(10, currentPage + 1))}
                disabled={currentPage === listCalenderResponse?.meta?.last_page}
              >
                Next
                <ChevronRight className='ml-1 h-4 w-4' />
              </Button>
              <span className='text-sm text-gray-500'>
                Showing {listCalenderResponse?.data?.length} of{' '}
                {listCalenderResponse?.meta?.total} results
              </span>
            </div>
          </div> */}
          {/* Only render pagination when data is loaded */}
          {!loadingCalendars && !isFetchingCalendars && listCalenderResponse?.data && (
            <DataTableNewPagination
              table={minimalTable as any}
              page={currentPage}
              setPage={(p) => {
                setCurrentPage(p)
                const lastPage = listCalenderResponse?.meta?.last_page ?? 1
                if (p < lastPage) {
                  queryClient.prefetchQuery({
                    queryKey: ['calendars', 'page', p + 1, filters], // ✅ Add filters
                    queryFn: async () => {
                      // If you have an API function for calendars, use it here
                      // return await getCalendarsByPage(p + 1, filters);
                      return []
                    },
                  })
                }
              }}
              fetchMeta={async (filters) => {
                return listCalendar({
                  page: 1,
                  limit: 10,
                  status: filters?.status,
                  type: filters?.type,
                  team_member: filters?.ownedBy,
                  custom_url: filters?.search,
                })
              }}
              fetchPage={async (p, filters) => {
                return listCalendar({
                  page: p,
                  limit: 10,
                  status: filters?.status,
                  type: filters?.type,
                  team_member: filters?.ownedBy,
                  custom_url: filters?.search,
                }).then((res) => res.data)
              }}
              moduleKey='calendars'
              filters={filters} // ✅ Pass filters prop
            />
          )}
          {/* Show loading state for pagination */}
          {/* {(loadingCalendars || isFetchingCalendars) && (
            <div className='flex items-center justify-center border-t px-4 py-3'>
              <LoaderCircle className='h-4 w-4 animate-spin text-gray-400' />
            </div>
          )} */}
        </div>
      </div>
    </div>
  )
}

const TableRow = ({
  calendar,
  handleDeleteCalendar,
  handleDuplicateCalendar,
  isDeleting,
  isDuplicating,
  handleArchieveCalendar,
  isArchiving,
  router,
  identifier,
  toggleStatus,
  isToggling,
  handleSelectCalendar,
  selectedCalendars,
}: any) => {
  const [actionsOpen, setActionsOpen] = useState(false)
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const permission = usePermissionStore((state) => state.permissions)
  const { t } = useTranslation()
  return (
    <tr
      key={calendar.id}
      className='cursor-pointer hover:bg-[#E7EBF5]'
      onClick={() =>
        router.navigate({
          to: '/$identifier/calendar/$id',
          params: {
            id: calendar.id?.toString(),
            identifier: identifier,
          },
        })
      }
    >
      <td className='px-4 py-4'>
        <Checkbox
          onClick={(e) => e.stopPropagation()}
          checked={selectedCalendars.includes(calendar.id)}
          onCheckedChange={(checked) => {
            handleSelectCalendar(calendar.id, checked)
          }}
        />
      </td>
      <td className='px-4 py-4'>
        <div>
          <div className='text-sm font-medium text-gray-900'>{calendar.name}</div>
          {/* <div className='text-sm text-gray-500'>id: {calendar.id}</div> */}
        </div>
      </td>
      <td className='px-4 py-4 text-sm text-gray-600'>
        {calendar.meeting_duration?.value +
          ' ' +
          calendar.meeting_duration?.unit || 'N/A'}
      </td>
      <td className='px-4 py-4 text-sm text-gray-600'>
        {calendar.type ?? 'N/A'}
      </td>
      <td className='px-4 py-4'>
        <Badge
          variant={calendar.status === 'active' ? 'default' : 'secondary'}
          className={
            calendar.status === 'active'
              ? 'bg-green-100 text-green-800 hover:bg-green-100'
              : 'bg-red-100 text-red-800 hover:bg-red-100'
          }
        >
          {calendar.status
            ? `${t('calendar.' + calendar.status.toLowerCase(), { defaultValue: calendar.status })}`
            : 'N/A'}
        </Badge>
      </td>
      <td className='px-4 py-4 text-sm text-gray-600'>
        {calendar.date_updated}
      </td>
      <td className='px-4 py-4'>
        <Popover open={actionsOpen} onOpenChange={setActionsOpen}>
          <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
            <Button variant='ghost' size='icon'>
              <MoreVertical className='h-4 w-4' />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            onClick={(e) => e.stopPropagation()}
            align='end'
            className='w-40 p-0'
          >
            <Button
              variant='ghost'
              className='w-full justify-start hover:bg-[#F3F4F8] text-sm text-muted-foreground font-medium'
              onClick={() => {
                setActionsOpen(false)
                setShareModalOpen(true)
              }}
            >
              <Share2 className="w-5 h-5" />
              {t('calendar.share')}
            </Button>
            <Button
              variant='ghost'
              className='w-full justify-start hover:bg-[#F3F4F8] text-sm text-muted-foreground font-medium'
              size='sm'
              onClick={() =>
                handleDuplicateCalendar(calendar.id?.toString()).finally(() =>
                  setActionsOpen(false)
                )
              }
              disabled={isDuplicating}
            >
              {isDuplicating ? (
                <LoaderCircle className='mr-2 h-4 w-4 animate-spin' />
              ) : null}
              <Copy className="w-5 h-5" />
              {t('calendar.duplicate')}
            </Button>
            <Button
              variant='ghost'
              className='w-full justify-start hover:bg-[#F3F4F8] text-sm text-muted-foreground font-medium'
              size='sm'
              onClick={() =>
                handleArchieveCalendar(calendar.id?.toString()).finally(() =>
                  setActionsOpen(false)
                )
              }
              disabled={isArchiving}
            >
              {isArchiving ? (
                <LoaderCircle className='mr-2 h-4 w-4 animate-spin' />
              ) : null}
              {calendar.is_archive === 1 ? <Archive className="w-5 h-5" /> : <ArchiveRestore className="w-5 h-5" />}
              {calendar.is_archive === 1 ? t('calendar.unarchive') : t('calendar.archive')}
            </Button>
            <Button
              variant='ghost'
              className='w-full justify-start hover:bg-[#F3F4F8] text-sm text-muted-foreground font-medium'
              size='sm'
              onClick={() =>
                toggleStatus(calendar.id?.toString()).finally(() =>
                  setActionsOpen(false)
                )
              }
              disabled={isToggling}
            >
              {isToggling ? (
                <LoaderCircle className='mr-2 h-4 w-4 animate-spin' />
              ) : null}
              {calendar.status?.toLowerCase() === 'active'
                ? <X className="w-5 h-5" />
                : <Check className="w-5 h-5" />}
              {calendar.status?.toLowerCase() === 'active'
                ? t('calendar.deactivate')
                : t('calendar.activate')}
            </Button>

            {permission.includes('settings.calendar_master.delete') && (
              <Button
                variant='ghost'
                className='w-full justify-start hover:bg-[#F3F4F8] text-sm text-muted-foreground font-medium'
                size='sm'
                onClick={() =>
                  handleDeleteCalendar(calendar.id?.toString()).finally(() =>
                    setActionsOpen(false)
                  )
                }
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <LoaderCircle className='mr-2 h-4 w-4 animate-spin' />
                ) : null}
                <Trash2 className="w-5 h-5" />
                {t('calendar.delete')}
              </Button>
            )}
          </PopoverContent>
        </Popover>

        <ShareCalendarModal
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          id={calendar?.id}
        />
      </td>
    </tr>
  )
}
