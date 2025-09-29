"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { Search, MoreHorizontal, Plus, ChevronLeft, ChevronRight } from "lucide-react"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { addNewRoles, addRole, addRoles, addRolesPermission, deleteRole, getSearchRoleValues } from "@/api/userRole"
import { toast } from "sonner"
import { CalendarIcon, ContactIcon, DashboardIcon, HomeSvgIcon, MediaStorageIcon, OpportunityIcon, SettingsIcon, UserSettingIcon } from "@/components/icons/custom-icons"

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

interface CustomPaginationProps {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
    onPageChange: (page: number) => void
    onItemsPerPageChange?: (itemsPerPage: number) => void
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
                pages.push(1, 2, 3, 4, 5, "...", totalPages)
            } else if (currentPage >= totalPages - 3) {
                pages.push(
                    1,
                    "...",
                    totalPages - 4,
                    totalPages - 3,
                    totalPages - 2,
                    totalPages - 1,
                    totalPages
                )
            } else {
                pages.push(
                    1,
                    "...",
                    currentPage - 1,
                    currentPage,
                    currentPage + 1,
                    "...",
                    totalPages
                )
            }
        }
        return pages
    }

    if (totalItems === 0) return null

    const startItem = (currentPage - 1) * itemsPerPage + 1
    const endItem = Math.min(currentPage * itemsPerPage, totalItems)

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 text-sm gap-4">
            {/* Left section - Page navigation */}
            <div className="flex items-center space-x-2">
                {/* Previous button */}
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => onPageChange(currentPage - 1)}
                    className="hover:text-blue-600 disabled:text-gray-500 h-[40px]"
                >
                    <ChevronLeft className="text-blue-600" /> Go Back
                </Button>

                {/* Page numbers */}
                <div className="flex items-center space-x-1">
                    {generatePages().map((p, idx) =>
                        p === "..." ? (
                            <span key={idx} className="px-2">
                                ...
                            </span>
                        ) : (
                            <Button
                                key={p}
                                variant={p === currentPage ? "default" : "ghost"}
                                size="sm"
                                className={
                                    p === currentPage
                                        ? "bg-blue-600 text-white rounded w-[48px] h-[40px] hover:bg-blue-700"
                                        : "text-gray-700 hover:text-blue-600"
                                }
                                onClick={() => onPageChange(p as number)}
                            >
                                {p}
                            </Button>
                        )
                    )}
                </div>

                {/* Next button */}
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => onPageChange(currentPage + 1)}
                    className="hover:text-blue-600 disabled:text-gray-500 h-[40px]"
                >
                    Next <ChevronRight className="text-blue-600" />
                </Button>
            </div>

            {/* Right section - Results count and items per page */}
            <div className="flex items-center space-x-4">
                {/* Results count */}
                <div className="text-gray-600 font-semibold">
                    Showing {startItem} to {endItem} of {totalItems} results
                </div>
            </div>
        </div>
    )
}

export default function UserRole() {
    const [searchInput, setSearchInput] = useState("")
    const [roles, setRoles] = useState<Role[]>([])
    const [payload, setPayload] = useState<Role | undefined>(undefined)
    const [update_id, setUpdate_id] = useState<number | null>(null)

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1)
    const [itemsPerPage, setItemsPerPage] = useState(15)
    const totalItems = roles.length
    const totalPages = Math.ceil(totalItems / itemsPerPage)

    const [openDialog, setOpenDialog] = useState(false)
    const [selectedRole, setSelectedRole] = useState("")

    useEffect(() => {
        addRolesPermission().then((data) => {
            const transformedPermissions = data.map((permission: { id: number; module: string; display_name: string }) => {
                const keyMapping: { [key: string]: string } = {
                    'dashboard': 'DashboardIcon',
                    'calendar': 'calendar',
                    'media_storage': 'mediaStorage',
                    'contacts': 'contact',
                    'employees': 'employee',
                    'sites': 'sites',
                    'opportunities': 'OpportunityIcon',
                    'model-homes': 'model homes',
                    'settings': 'settings',
                    'software-integration': 'Software Integration Settings',
                    'whatsapp': 'whatsapp',
                };

                const iconMapping: { [key: string]: React.ElementType } = {
                    'dashboard': DashboardIcon,
                    'calendar': CalendarIcon,
                    'media_storage': MediaStorageIcon,
                    'contacts': ContactIcon,
                    'employees': UserSettingIcon,
                    'sites': SettingsIcon,
                    'opportunities': OpportunityIcon,
                    'model-homes': HomeSvgIcon,
                    'Business Profile Settings': SettingsIcon,
                    'Software Integration Settings': UserSettingIcon,
                    'whatsapp': UserSettingIcon,
                };
                return {
                    id: permission.id.toString(),
                    key: keyMapping[permission.module],
                    label: permission.display_name,
                    icon: iconMapping[permission.module] || DashboardIcon
                }
            });
            setPermissionList(transformedPermissions);

            const initialPermissions = Object.fromEntries(
                transformedPermissions.map((p: { key: any }) => [p.key, false])
            );
            setPermissions(initialPermissions);

            setPermissionList(transformedPermissions);
        });
    }, []);

    interface PermissionItem {
        id: string;
        key: string;
        label: string;
        icon: React.ElementType;
    }
    const [permissionList, setPermissionList] = useState<PermissionItem[]>([]);

    const [permissions, setPermissions] = useState(
        Object.fromEntries(permissionList.map((p) => [p.key, false]))
    )

    const getPaginatedData = () => {
        const startIndex = (currentPage - 1) * itemsPerPage
        const endIndex = startIndex + itemsPerPage
        return roles.slice(startIndex, endIndex)
    }

    const handleSearch = async () => {
        try {
            setCurrentPage(1)

            const roles = await getSearchRoleValues(searchInput)
            setRoles(roles)
        } catch (error) {
            console.error("Error fetching search results:", error)
        }
    }

    useEffect(() => {
        const delayDebounce = setTimeout(() => {
            if (searchInput.trim() !== "") {
                handleSearch()
            } else {
                fetchRolesData()
            }
        }, 500)

        return () => clearTimeout(delayDebounce)
    }, [searchInput])

    const handleOpenDialog = () => {
        setSelectedRole("")
        setUpdate_id(null)
        setPermissions(Object.fromEntries(permissionList.map((p) => [p.key, false])))
        setOpenDialog(true)
    }

    const handleTogglePermission = (key: string) => {
        setPermissions((prev) => ({
            ...prev,
            [key]: !prev[key as keyof typeof prev],
        }))
    }

    const fetchRolesData = async () => {
        try {
            const response = await addRoles()

            if (response && Array.isArray(response.data)) {
                setRoles(response.data)
                setCurrentPage(1)
            }
        } catch (error) {
            toast.error("Failed to load roles")
        }
    }

    const handleSaveRole = async () => {
        if (!selectedRole) {
            toast.error("Please enter a role name")
            return
        }

        const permissionsArray = Object.keys(permissions)
            .filter(key => permissions[key])
            .map(key => {
                const matchedPermission = permissionList.find(item => item.key === key)
                return matchedPermission ? Number(matchedPermission.id) : null
            })
            .filter(id => id !== null)

        if (permissionsArray.length === 0) {
            toast.error("Please select at least one permission")
            return
        }

        const obj = {
            name: selectedRole,
            permissions: permissionsArray,
        }

        const editname = {
            role_name: selectedRole,
            permissions: permissionsArray,
        }

        try {
            let res: any;
            if (update_id) {
                res = await addNewRoles(update_id, editname);
            } else {
                res = await addRole(obj);
            }
            await fetchRolesData()

            toast.success(update_id ? "Role updated successfully" : "Role added successfully", { duration: 3000 })

            setOpenDialog(false)
            setUpdate_id(null)
            setSelectedRole("")
            setPermissions(Object.fromEntries(permissionList.map((p) => [p.key, false])))
        } catch (err) {
            console.error("Error in handleSaveRole:", err)
            toast.error(update_id ? "Failed to update role" : "Failed to add role", { duration: 3000 })
        }
    }

    const handleEdit = (role: Role) => {
        setPayload(role)
        setUpdate_id(role.id)
        setSelectedRole(role.name)

        const rolePermissions = Object.fromEntries(
            permissionList.map((p) => [
                p.key,
                Array.isArray(role.permissions)
                    ? role.permissions.some(perm => {
                        const permId = typeof perm === 'object' ? perm.id : perm
                        return permId === parseInt(p.id)
                    })
                    : false
            ])
        )

        setPermissions(rolePermissions)
        setOpenDialog(true)
    }

    const handleDelete = async (role: Role) => {
        try {
            await deleteRole(role.id, payload);

            setRoles(prev => prev.filter(r => r.id !== role.id));
            toast.success("Role deleted successfully", { duration: 3000 });

            if (getPaginatedData().length === 0 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to delete role", { duration: 3000 });
        }
    };

    const handleItemsPerPageChange = (newItemsPerPage: number) => {
        setItemsPerPage(newItemsPerPage)
        setCurrentPage(1)
    }

    const handlePageChange = (newPage: number) => {
        setCurrentPage(newPage)
    }

    useEffect(() => {
        fetchRolesData()
    }, [])

    const paginatedRoles = getPaginatedData()

    return (
        <div className="p-4 space-y-4">
            {/* Header row */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                {/* Search */}
                <div className="relative w-full sm:w-[20rem] lg:w-[31rem]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                        type="text"
                        placeholder="Search roles..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") handleSearch()
                        }}
                        className="pl-10"
                    />
                </div>

                {/* Add Button with Tooltip */}
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                onClick={handleOpenDialog}
                                className="p-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg shadow"
                            >
                                <Plus className="w-5 h-5" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Add Role</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>

            {/* Table */}
            <div className="border rounded-lg overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-12">
                                <Checkbox />
                            </TableHead>
                            <TableHead>User Role</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {paginatedRoles.length > 0 ? (
                            paginatedRoles.map((role) => (
                                <TableRow key={role.id}>
                                    <TableCell>
                                        <Checkbox />
                                    </TableCell>
                                    <TableCell className="font-medium">{role.name}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="sm">
                                                    <MoreHorizontal className="w-4 h-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleEdit(role)}>
                                                    Edit
                                                </DropdownMenuItem>
                                                {role.is_protected !== 1 && (
                                                    <DropdownMenuItem
                                                        onClick={() => handleDelete(role)}
                                                        className="text-red-600 hover:bg-red-500 hover:text-white"
                                                    >
                                                        Delete
                                                    </DropdownMenuItem>
                                                )}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                    {roles.length === 0 ? "No roles found. Create your first role!" : "No roles match your search."}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Custom Pagination */}
            {roles.length > 0 && (
                <CustomPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={totalItems}
                    itemsPerPage={itemsPerPage}
                    onPageChange={handlePageChange}
                    onItemsPerPageChange={handleItemsPerPageChange}
                />
            )}

            {/* Add/Edit Role Dialog */}
            <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogContent className="max-w-lg sm:max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{update_id ? "Edit User Role" : "Add User Role"}</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="role-name">Role Name</Label>
                            <Input
                                id="role-name"
                                type="text"
                                placeholder="Enter user role"
                                readOnly={payload?.is_protected === 1}
                                value={selectedRole}
                                onChange={(e) => setSelectedRole(e.target.value)}
                                className="w-full mt-1"
                            />
                            {payload?.is_protected === 1 && (
                                <p className="text-sm text-gray-500 mt-1">
                                    This is a protected role and cannot be renamed.
                                </p>
                            )}
                        </div>
                        <div className="mt-6 space-y-3">
                            <div className="flex justify-between font-medium text-sm text-gray-600 pb-2 border-b">
                                <span>Module Permissions</span>
                                <span>Access</span>
                            </div>
                            {permissionList.map(({ key, label, icon: Icon }) => (
                                <div
                                    key={key}
                                    className="flex justify-between items-center border-b py-3"
                                >
                                    <div className="flex items-center gap-3">
                                        <Icon className="w-5 h-5 text-gray-500" />
                                        <span className="text-sm font-medium">{label}</span>
                                    </div>
                                    <Switch
                                        checked={permissions[key as keyof typeof permissions]}
                                        onCheckedChange={() => handleTogglePermission(key)}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    <DialogFooter className="mt-6">
                        <Button variant="outline" onClick={() => setOpenDialog(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSaveRole}
                            className="bg-blue-600 text-white hover:bg-blue-700"
                            disabled={!selectedRole.trim()}
                        >
                            {update_id ? "Update Role" : "Save Role"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}