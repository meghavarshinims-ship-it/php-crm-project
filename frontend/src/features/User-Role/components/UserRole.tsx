'use client'

import { useEffect, useState } from 'react'
import {
  Search,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  PencilLine,
  Trash2,
  CirclePlus,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  addNewRoles,
  addRole,
  addRoles,
  addRolesPermission,
  deleteRole,
  getSearchRoleValues,
} from '@/api/userRole'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  CalendarIcon,
  ContactNewIcon,
  DashboardIcon,
  HomeSvgIcon,
  MediaStorageIcon,
  EmployeeSideBarIcon,
  OpportunityNewIcon,
  TicketIcon,
  SurveyLinkIcon,
  EmailMarketingsidebaricon,
  ProductHubIcon,
  SitesNewsidebarIcon,
  SequencesidebarIcon,
  Emailsidebaricon,
  LeadConversionsidebarIcon,
  SalesmonthreportsidebarIcon,
  LostDealsReportsidebarIcon,
  DollorIcon,
  BusinessProfileIcon,
  PhonesidebarIcon,
  SoftwareIcon,
  UserRoleIcon,
  WhatsAppBusinessIcon,
} from '@/components/icons/custom-icons'
import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState'
import showEmptyIconUserRole from "@/assets/UserRole/tableListUserRole.svg"
import { Separator } from "@radix-ui/react-separator"
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslation } from 'react-i18next'


interface Role {
  id: number
  name: string
  slug: string
  status: string
  description: string | null
  is_protected: number
  created_at: string
  updated_at: string
  permissions: any[]
}

interface PermissionActionMap {
  add: boolean
  edit: boolean
  view: boolean
  delete: boolean
  access: boolean
}

interface PermissionModule {
  key: string
  label: string
  icon: React.ElementType
  actions: Record<string, number>
}

interface PermissionGroup {
  groupName: string
  modules: PermissionModule[]
}

interface CustomPaginationProps {
  currentPage: number
  totalPages: number
  totalItems: number
  itemsPerPage: number
  onPageChange: (page: number) => void
}

function CustomPagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
}: CustomPaginationProps) {
  const generatePages = () => {
    const pages: (number | string)[] = []
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i)
    } else {
      if (currentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalPages)
      } else if (currentPage >= totalPages - 3) {
        pages.push(
          1,
          '...',
          totalPages - 4,
          totalPages - 3,
          totalPages - 2,
          totalPages - 1,
          totalPages
        )
      } else {
        pages.push(
          1,
          '...',
          currentPage - 1,
          currentPage,
          currentPage + 1,
          '...',
          totalPages
        )
      }
    }
    return pages
  }

  if (totalItems === 0) return null
  const { t } = useTranslation()
  const startItem = (currentPage - 1) * itemsPerPage + 1
  const endItem = Math.min(currentPage * itemsPerPage, totalItems)

  return (
    <div className='flex flex-col items-center justify-between gap-4 px-4 py-3 text-sm sm:flex-row'>
      <div className='flex items-center space-x-2'>
        <Button
          variant='ghost'
          size='sm'
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className='h-[40px] hover:text-blue-600 disabled:text-gray-500'
        >
          <ChevronLeft className='text-blue-600' /> {t('pagination.go_back')}
        </Button>

        <div className='flex items-center space-x-1'>
          {generatePages().map((p, idx) =>
            p === '...' ? (
              <span key={idx} className='px-2'>
                ...
              </span>
            ) : (
              <Button
                key={p}
                variant={p === currentPage ? 'default' : 'ghost'}
                size='sm'
                className={
                  p === currentPage
                    ? 'h-[40px] w-[48px] rounded bg-blue-600 text-white hover:bg-blue-700'
                    : 'text-gray-700 hover:text-blue-600'
                }
                onClick={() => onPageChange(p as number)}
              >
                {p}
              </Button>
            )
          )}
        </div>

        <Button
          variant='ghost'
          size='sm'
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className='h-[40px] hover:text-blue-600 disabled:text-gray-500'
        >
          {t('pagination.next')} <ChevronRight className='text-blue-600' />
        </Button>
      </div>

      <div className='flex items-center space-x-4'>
        <div className='font-semibold text-gray-600'>
          {t('pagination.showing')} {startItem} {t('common.to')} {endItem} {t('common.of')} {totalItems} {t('pagination.results')}
        </div>
      </div>
    </div>
  )
}

export default function UserRole() {
  const { t , i18n} = useTranslation();
  const [searchInput, setSearchInput] = useState('')
  const [roles, setRoles] = useState<Role[]>([])
  const [payload, setPayload] = useState<Role | undefined>(undefined)
  const [update_id, setUpdate_id] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(15)
  const [openDialog, setOpenDialog] = useState(false)
  const [selectedRole, setSelectedRole] = useState("")
  const [permissionList, setPermissionList] = useState<PermissionGroup[]>([])
  const [permissions, setPermissions] = useState<Record<string, PermissionActionMap>>({})
  const isAllChecked = (key: string) =>
    permissions[key] && Object.values(permissions[key]).every(Boolean)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null)


  const fetchRolesData = async () => {
    try {
      setLoading(true)
      const response = await addRoles(i18n.language)
      if (response && Array.isArray(response.data)) setRoles(response.data)
    } catch {
      toast.error(t('user_role.failed_to_load_roles'))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
      fetchRolesData()
  }, [i18n.language])

  const getPaginatedData = () => {
    const start = (currentPage - 1) * itemsPerPage
    return roles.slice(start, start + itemsPerPage)
  }

  const handleSearch = async () => {
    try {
      setLoading(true)
      setCurrentPage(1)
      const roles = await getSearchRoleValues(searchInput)
      setRoles(roles)
    } catch {
      toast.error(t('user_role.search_failed'))
    } finally {
      setLoading(false)
    }
  }

  // ✅ FIXED: Fetch grouped permissions with cleanup
  useEffect(() => {
    let isMounted = true

    const loadPermissions = async () => {
      try {
        const data = await addRolesPermission(i18n.language)

        if (!isMounted) return

        const iconMapping: Record<string, React.ElementType> = {
          dashboard: DashboardIcon,
          calendar: CalendarIcon,
          media_storage: MediaStorageIcon,
          contacts: ContactNewIcon,
          employees: EmployeeSideBarIcon,
          sites: SitesNewsidebarIcon,
          opportunities: OpportunityNewIcon,
          "model-homes": HomeSvgIcon,
          "settings.billing": DollorIcon,
          "settings.business_profile": BusinessProfileIcon,
          "settings.calendar_master": CalendarIcon,
          "settings.phone": PhonesidebarIcon,
          "settings.software_integration": SoftwareIcon,
          "settings.user_role": UserRoleIcon,
          "settings.whatsapp_setup": WhatsAppBusinessIcon,
          "help.bug_reporting": TicketIcon,
          survey: SurveyLinkIcon,
          email: EmailMarketingsidebaricon,
          products: ProductHubIcon,
          "automation.sequence": SequencesidebarIcon,
          "automation.email_templates": Emailsidebaricon,
          "reports.lead_conversion": LeadConversionsidebarIcon,
          "reports.lost_deals": SalesmonthreportsidebarIcon,
          "reports.opportunity_conversion": LostDealsReportsidebarIcon,
          "reports.sales_month": SalesmonthreportsidebarIcon
        }

        const groups: Record<string, PermissionModule[]> = {}

        Object.entries(data).forEach(([groupName, modules]: any) => {
          groups[groupName] = modules.map((mod: any) => {
            const actions = mod.permissions.reduce((acc: any, perm: any) => {
              acc[perm.action] = perm.id
              return acc
            }, {})

            return {
              key: mod.module,
              label: mod.display_name,
              icon: iconMapping[mod.module] || DashboardIcon,
              actions,
            }
          })
        })

        const groupedList = Object.entries(groups).map(([groupName, modules]) => ({
          groupName,
          modules,
        }))

        setPermissionList(groupedList)

        const initialPermissions = Object.fromEntries(
          groupedList.flatMap((g) =>
            g.modules.map((p) => [
              p.key,
              { add: false, edit: false, view: false, delete: false, access: false },
            ])
          )
        )
        setPermissions(initialPermissions)
      } catch (err) {
        console.error(t('user_role.error_loading_permission'), err)
      }
    }

    loadPermissions()

    return () => {
      isMounted = false
    }
  }, [i18n.language])

  useEffect(() => {
    const delay = setTimeout(() => {
      if (searchInput.trim()) {
        handleSearch()
      } else {
        // 👈 VERY IMPORTANT: restore original data
        fetchRolesData()
      }
    }, 500)
    return () => clearTimeout(delay)
  }, [searchInput])

  const handleTogglePermission = (key: string, action: keyof PermissionActionMap) => {
    setPermissions((prev) => {
      const newPerms = {
        ...prev,
        [key]: {
          ...prev[key],
          [action]: !prev[key]?.[action],
        },
      }

      if (action === "access") {
        const newValue = newPerms[key][action]
        newPerms[key] = {
          add: newValue,
          edit: newValue,
          view: newValue,
          delete: newValue,
          access: newValue,
        }
      } else {
        const allChecked = ["add", "edit", "view", "delete"].every(
          (a) => newPerms[key][a as keyof PermissionActionMap]
        )
        newPerms[key].access = allChecked
      }

      return newPerms
    })
  }

  const handleSaveRole = async () => {
    if (!selectedRole) {
      return toast.error(t('user_role.role_name_validation'))
    }
    
    const permissionsArray = Object.entries(permissions)
      .flatMap(([key, actions]) =>
        Object.entries(actions)
          .filter(([_, value]) => value)
          .map(([action]) => permissionList
            .flatMap((g) => g.modules)
            .find((p) => p.key === key)?.actions[action] || null)
      )
      .filter((id) => id !== null)

    if (permissionsArray.length === 0) {
      return toast.error(t('user_role.permission_validation'))
    }

    const obj = { name: selectedRole, permissions: permissionsArray }
    const editObj = { role_name: selectedRole, permissions: permissionsArray }

    try {
      if (update_id) {
        await addNewRoles(update_id, editObj)
      } else {
        await addRole(obj)
      }

      toast.success(update_id ? t('user_role.role_updated') : t('user_role.role_added'), {duration: 3000})

      // ✅ IMPORTANT PART
      await fetchRolesData()   // 🔥 refresh table
      setCurrentPage(1)        // optional: go to first page
      setOpenDialog(false)
      setSelectedRole('')
      setUpdate_id(null)
      setPayload(undefined)
    } catch {
      toast.error(update_id ? t('user_role.update_failed') : t('user_role.add_failed'), {duration: 3000})
    }
  }

  const handleEdit = (role: Role) => {
    setPayload(role)
    setUpdate_id(role.id)
    setSelectedRole(role.name)
    setOpenDialog(true)
  }

  useEffect(() => {
  if (!payload || permissionList.length === 0) return

  const rolePermissions = Object.fromEntries(
      permissionList.flatMap((group) =>
        group.modules.map((module) => {
          const perms: PermissionActionMap = {
            add: false,
            edit: false,
            view: false,
            delete: false,
            access: false,
          }

          Object.entries(module.actions).forEach(([action, id]) => {
            perms[action as keyof PermissionActionMap] =
              payload.permissions?.some((p: any) => p.id === id) || false
          })

          perms.access =
            perms.add && perms.edit && perms.view && perms.delete

          return [module.key, perms]
        })
      )
    )
    setPermissions(rolePermissions)
  }, [payload, permissionList])


  const handleDelete = async () => {
    if (!roleToDelete) return

    try {
      await deleteRole(roleToDelete.id, payload)

      setRoles((prev) => prev.filter((r) => r.id !== roleToDelete.id))

      toast.success(t('user_role.role_deleted'), {duration: 3000})
    } catch {
      toast.error(t('user_role.failed_to_delete'), {duration: 3000})
    } finally {
      setDeleteDialogOpen(false)
      setRoleToDelete(null)
    }
  }

  function UserRoleTableSkeleton() {
    return (
        <Card className="w-full rounded-xl shadow-sm bg-white">
            <CardContent className="p-0">
                <div className="flex items-center justify-between p-4">
                    <Skeleton className="h-8 w-40" />
                    <div className="flex gap-2">
                        <Skeleton className="h-8 w-24" />
                        <Skeleton className="h-8 w-24" />
                    </div>
                </div>

                {/* Table header skeleton */}
                <div className="grid grid-cols-12 gap-4 px-6 py-3 w-full">
                    {[...Array(4)].map((_, i) => (
                        <Skeleton key={i} className="h-4 w-20" />
                    ))}
                </div>

                {/* Table rows skeleton */}
                <div className="divide-y">
                    {[...Array(4)].map((_, row) => (
                        <div key={row} className="grid grid-cols-12 gap-4 px-6 py-4 w-full">
                            {[...Array(4)].map((_, col) => (
                                <Skeleton key={col} className="h-4 w-24" />
                            ))}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

function UserRoleTableContentSkeleton() {
    return (
        <div className="divide-y">
            {[...Array(4)].map((_, row) => (
                <div key={row} className="grid grid-cols-12 gap-4 px-6 py-4 w-full">
                    {[...Array(4)].map((_, col) => (
                        <Skeleton key={col} className="h-4 w-24" />
                    ))}
                </div>
            ))}
        </div>
    );
}

  const [loading, setLoading] = useState(true)

  // ✅ Loading and not found logic
  const showNotFound = roles.length === 0 && searchInput.trim() !== ""

  if (loading && roles.length === 0) {
    return <UserRoleTableSkeleton />
  }

  return (
    <div className='space-y-4 pl-0 pr-1 lg:pl-0 lg:pr-1'>
      {/* Search and Add */}
      <div className='flex flex-col items-end sm:items-center justify-between gap-3 sm:flex-row'>
        <div className='relative w-full sm:w-[20rem] lg:w-[24rem]'>
          <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400' />
          <Input
            type='text'
            placeholder={t('user_role.search_roles')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className='pl-10 border-gray-300 border'
          />
        </div>

        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                <Button
                    onClick={() => {
                    setSelectedRole("")
                    setUpdate_id(null)
                    setPermissions((prev) =>
                        Object.fromEntries(
                        Object.keys(prev).map((key) => [
                            key,
                            { add: false, edit: false, view: false, delete: false, access: false },
                        ])
                        )
                    )
                    setOpenDialog(true)
                    }}
                    className="p-2 bg-[var(--crm-btn-color)] text-white hover:bg-blue-700 rounded-md shadow"
                >
                    <CirclePlus className="w-5 h-5" />
                </Button>
                </TooltipTrigger>
                <TooltipContent>
                <p>{t('user_role.add_role')}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
        
      </div>
      {showNotFound ? (
        <div className="border rounded-md">
          <p className="text-center text-gray-500 py-6">
             {t('user_role.no_role_found')}
          </p>
        </div>
      ) : loading ? (
        <div className="border rounded-md">
          {/* Header skeleton */}
          <div className="bg-[#F3F4F8] h-[20px] border-b">
            <div className="grid grid-cols-2 gap-4 px-6 py-3">
              <div className="h-4 w-20 bg-gray-200 animate-pulse rounded" />
            </div>
          </div>
          {/* Table body skeleton */}
          <UserRoleTableContentSkeleton />
        </div>
      ) : roles.length === 0 && !loading ? (
        <div className="border rounded-md">
          <EmptyCardState
            imageSrc={showEmptyIconUserRole}
            title={t('user_role.no_role_found')}
          />
        </div>
      ) : (

          <div className='overflow-hidden rounded-lg border'>
            <Table>
              <TableHeader>
                <TableRow className='data-[state=selected]:bg-muted border-b group h-[50px] transition-colors duration-150 hover:bg-[#E7EBF5]'>
                  <TableHead className='bg-[#F3F4F8] duration-150 group-hover:bg-[#E7EBF5]'>{t('user_role.user_role')}</TableHead>
                  <TableHead className='bg-[#F3F4F8] duration-150 group-hover:bg-[#E7EBF5] text-right'>{t('user_role.action')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {getPaginatedData().length > 0 ? (
                  getPaginatedData().map((role) => (
                    <TableRow key={role.id} >
                    {/* <TableRow key={role.id} onClick={() => handleEdit(role)}> */}
                      <TableCell className='font-medium'>{role.name}</TableCell>
                      <TableCell className='text-right'>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant='ghost' size='sm'>
                              <MoreVertical className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end'>
                            <DropdownMenuItem className='cursor-pointer font-medium text-muted-foreground data-[highlighted]:bg-[#F3F4F8] data-[highlighted]:text-muted-foreground' onClick={() => handleEdit(role)}>
                              <PencilLine className="w-5 h-5 text-muted-foreground" />
                              {t('user_role.edit')}
                            </DropdownMenuItem>
                            {role.is_protected !== 1 && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setRoleToDelete(role)
                                  setDeleteDialogOpen(true)
                                }}
                                className='text-muted-foreground cursor-pointer font-medium data-[highlighted]:bg-[#F3F4F8] data-[highlighted]:text-muted-foreground'
                              >
                                <Trash2 className="w-5 h-5 text-muted-foreground" />
                                {t('user_role.delete')}
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : null}
              </TableBody>
            </Table>
          </div>
      )}
      {roles.length > 0 && (
        <CustomPagination
          currentPage={currentPage}
          totalPages={Math.ceil(roles.length / itemsPerPage)}
          totalItems={roles.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
        />
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className='w-[95vw] max-w-xl sm:max-w-6xl overflow-hidden'>
          <div className='max-h-[80vh] max-w-xl sm:max-w-6xl grid grid-rows-[auto,1fr,auto]'>
              <DialogHeader className='mb-3'>
                <DialogTitle>
                  {update_id ? t('user_role.edit_user_role') : t('user_role.add_user_role')}
                </DialogTitle>
              </DialogHeader>

              <Separator className="bg-gray-300 h-[1px] mb-3" />
              <div className='space-y-4 overflow-y-auto'>
                <div>
                  <Label>{t('user_role.role_name')}</Label>
                  <Input
                    type='text'
                    placeholder={t('user_role.enter_role_name')}
                    readOnly={payload?.is_protected === 1}
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className='mt-1 w-full sm:w-[70%] md:w-[50%] lg:w-[40%]'
                  />
                  {payload?.is_protected === 1 && (
                    <p className='mt-1 text-sm text-gray-500'>
                      {t('user_role.protected_role_renamed')}
                    </p>
                  )}
                </div>

                {/* Permissions Table */}
                <div className='mt-6 space-y-3'>
                  <div className='grid grid-cols-[220px_repeat(5,100px)] sm:grid-cols-[auto_repeat(5,100px)] border-b pb-2 text-sm font-medium text-gray-600'>
                    <span>{t('user_role.module_permission')}</span>
                    <span className='text-center'>{t('user_role.add')}</span>
                    <span className='text-center'>{t('user_role.edit')}</span>
                    <span className='text-center'>{t('user_role.view')}</span>
                    <span className='text-center'>{t('user_role.delete')}</span>
                    <span className='text-center'>{t('user_role.all')}</span>
                  </div>

                  {permissionList.map(({ groupName, modules }) => (
                    <div key={groupName} className="space-y-2">
                      {modules.length > 1 && (
                        <div className="bg-gray-100 font-medium px-4 py-2 rounded flex items-center justify-between">
                          <span>{groupName}</span>
                        </div>
                      )}

                      {modules.map((module) => {
                        const perms = permissions[module.key] || {}

                        return (
                          <div
                            key={module.key}
                            className={`grid grid-cols-[220px_repeat(5,100px)] sm:grid-cols-[auto_repeat(5,100px)] items-center border-b py-3 text-sm ${
                              modules.length > 1 ? "pl-2 md:pl-5" : ""
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <module.icon className="w-5 h-5 text-gray-500" />
                              <span className="font-medium">{module.label}</span>
                            </div>

                            {(["add", "edit", "view", "delete", "access"] as (
                              keyof PermissionActionMap
                            )[]).map((action) => (
                              <div key={action} className="flex justify-center">
                                {/* <Switch
                                  checked={perms[action] || false}
                                  onCheckedChange={() => handleTogglePermission(module.key, action)}
                                  disabled={
                                    action !== "access" && !module.actions?.[action]
                                  }
                                /> */}

                                <Switch
                                    checked={
                                      action === "access"
                                        ? isAllChecked(module.key)
                                        : perms[action] || false
                                    }
                                    onCheckedChange={() => handleTogglePermission(module.key, action)}
                                    disabled={
                                      action !== "access" && !module.actions?.[action]
                                    }
                                    className="
                                      data-[state=checked]:bg-primary
                                      data-[state=unchecked]:bg-gray-300
                                    "
                                  />
                              </div>
                            ))}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <DialogFooter className="flex justify-end space-x-2 mt-3">
                <Button
                  className='mr-0'
                  variant="outline"
                  onClick={() => {
                    setOpenDialog(false)
                    setUpdate_id(null)
                    setSelectedRole("")
                  }}
                >
                  {t('user_role.cancel')}
                </Button>
                <Button onClick={handleSaveRole}>{update_id ? t('user_role.update') : t('user_role.add')}</Button>
              </DialogFooter>
            </div>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('user_role.delete')} {t('user_role.user_role')}</DialogTitle>
          </DialogHeader>

          <p className="text-sm text-gray-600">
            {t('email_template.desc_template')}
            <span className="font-semibold"> {roleToDelete?.name}</span>?
          </p>

          <DialogFooter className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false)
                setRoleToDelete(null)
              }}
            >
              {t('user_role.cancel')}
            </Button>

            <Button
              variant="destructive"
              onClick={handleDelete}
            >
              {t('user_role.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  )
}
