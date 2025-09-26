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
import { Search, MoreHorizontal, Plus } from "lucide-react"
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
import {
    LayoutDashboard,
    Calendar,
    Users,
    Briefcase,
    Map,
    // Mail,
    Folder,
    MessageCircle,
    // Home,
    Settings,
    // User,
    // Building,
    // Phone,
    Plug,
    MessageSquare,
    // Inbox,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { /*addNewRoles,*/ addRole, addRoles } from "@/api/userRole"
import { toast } from "sonner"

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

export default function UserRole() {
    const [searchInput, setSearchInput] = useState("")
    const [roles, setRoles] = useState<Role[]>([])
    const [payload, setPayload] = useState<Role | undefined>(undefined)
    console.log("payloda========>", payload);

    const [update_id, setUpdate_id] = useState(null as any)
    console.log("roles=======>", roles);


    const [openDialog, setOpenDialog] = useState(false)
    const [selectedRole, setSelectedRole] = useState("")
    console.log("selectedRole======>", selectedRole);


    const permissionList = [
        { id: "1", key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { id: "2", key: "calendar", label: "Calendar", icon: Calendar },
        { id: "3", key: "mediaStorage", label: "Media Storage", icon: Folder },
        { id: "4", key: "contact", label: "Contact", icon: Users },
        { id: "5", key: "employee", label: "Employee", icon: Briefcase },
        { id: "6", key: "sites", label: "Sites", icon: Map },
        { id: "7", key: "opportunity", label: "Opportunity", icon: Map },
        { id: "8", key: "modelHomes", label: "modelHomes", icon: MessageCircle },
        { id: "9", key: "settings", label: "Settings", icon: Settings },
        { id: "10", key: "softwareIntegration", label: "Software Integration", icon: Plug },
        { id: "11", key: "whatsapp", label: "WhatsApp", icon: MessageSquare },

        // { id: "7", key: "emailMarketing", label: "Email Marketing", icon: Mail },


        // { id: "10", key: "lots", label: "Lots", icon: Home },
        // { id: "11", key: "homeDesign", label: "Home Design", icon: Home },

        // { id: "13", key: "profile", label: "Profile", icon: User },
        // { id: "14", key: "businessProfile", label: "Business Profile", icon: Building },
        // { id: "15", key: "phoneNumber", label: "Phone Number", icon: Phone },


        // { id: "18", key: "email", label: "Email", icon: Inbox },
    ]
    console.log("permissionList=====>", permissionList);


    const [permissions, setPermissions] = useState(
        Object.fromEntries(permissionList.map((p) => [p.key, true]))
    )
    console.log("permisssione-====ygedtfytvd===>", permissions);


    const handleSearch = () => {
        console.log("Searching:", searchInput)
    }

    const handleOpenDialog = () => {
        setSelectedRole("")
        setUpdate_id(null) // Reset update_id to ensure it's in "add" mode
        setPermissions(Object.fromEntries(permissionList.map((p) => [p.key, false]))) // Set all toggles to false
        setOpenDialog(true)
    }

    const handleTogglePermission = (key: string) => {
        console.log("2222222222222222");

        setPermissions((prev) => ({
            ...prev,
            [key]: !prev[key as keyof typeof prev],
        }))
    }
    const [newId, setNewId] = useState(null as any)
    console.log("newId====>", newId);


    const handleSaveRole = () => {
        if (!selectedRole) return;

        const permissionsArray = Object.keys(permissions)
            .filter(key => permissions[key])
            .map(key => {
                const matchedPermission = permissionList.find(item => item.key === key);
                return matchedPermission ? Number(matchedPermission.id) : null;
            })
            .filter(id => id !== null);

        console.log("permissionsArray---->", permissionsArray);

        if (update_id) {
            // Edit existing role
            setRoles(prev => prev.map(role =>
                role.id === update_id
                    ? {
                        ...role,
                        name: selectedRole,
                        slug: selectedRole.toLowerCase().replace(/\s+/g, "_"),
                        updated_at: new Date().toISOString(),
                        permissions: permissionsArray,
                    }
                    : role
            ));

            try {
                let obj = {
                    "name": selectedRole,
                    "permissions": permissionsArray,
                }

                // You'll need an update API call here instead of addRole
                addRole(obj).then((res) => {
                    console.log("Update res---->", res);
                    toast.success("Role updated successfully", { duration: 3000 });
                });
            } catch (err) {
                console.error(err);
                toast.error("Failed to update role", { duration: 3000 });
            }
        } else {
            // Add new role
            const newRole = {
                id: Date.now(),
                name: selectedRole,
                slug: selectedRole.toLowerCase().replace(/\s+/g, "_"),
                status: "active",
                description: null,
                is_protected: 0,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                permissions: permissionsArray,
            };

            setRoles(prev => [...prev, newRole]);

            try {
                let obj = {
                    "name": selectedRole,
                    "permissions": permissionsArray,
                }

                addRole(obj).then((res) => {
                    console.log("Add res---->", res);
                    setNewId(res.data.id);
                    toast.success("Role added successfully", { duration: 3000 });
                });
            } catch (err) {
                console.error(err);
                toast.error("Failed to add role", { duration: 3000 });
            }
        }

        // Reset form state
        setOpenDialog(false);
        setUpdate_id(null);
        setSelectedRole("");
        setPermissions(Object.fromEntries(permissionList.map((p) => [p.key, false]))); // Reset to disabled state
    }



    const handleEdit = (role: Role) => {
        console.log("Edit role:", role);
        setPayload(role);
        setUpdate_id(role.id);
        setSelectedRole(role.name);

        // Create permissions object based on role's permissions
        const rolePermissions = Object.fromEntries(
            permissionList.map((p) => [
                p.key,
                Array.isArray(role.permissions)
                    ? role.permissions.some(perm => {
                        // Check if perm is an object with id property or just the ID itself
                        const permId = typeof perm === 'object' ? perm.id : perm;
                        return permId === parseInt(p.id);
                    })
                    : false
            ])
        );

        console.log("Role permissions mapping:", rolePermissions);
        setPermissions(rolePermissions);
        setOpenDialog(true);
    }

    const handleDelete = (role: Role) => {
        setRoles(roles.filter((r) => r.id !== role.id))
    }

    useEffect(() => {
        addRoles().then((data) => {
            console.log("dataaa======>", data)
            if (Array.isArray(data)) {
                setRoles(data)
            }
        })
    }, [])



    return (
        <div className="p-4 space-y-4">
            {/* Header row */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                {/* Search */}
                <div className="relative w-full sm:w-[20rem] lg:w-[31rem]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") handleSearch()
                        }}
                        className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-full"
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
                            <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {roles.length > 0 ? (
                            roles.map((role) => (
                                <TableRow key={role.id}>
                                    <TableCell>
                                        <Checkbox />
                                    </TableCell>
                                    <TableCell>{role.name}</TableCell>
                                    <TableCell className="text-right">
                                        {/* Dropdown for actions */}
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="sm">
                                                    <MoreHorizontal className="w-5 h-5" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleEdit(role)}>
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => handleDelete(role)}
                                                    className="text-red-600"
                                                >
                                                    Delete
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={3} className="text-center">
                                    No roles found
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* --- Add Role Dialog --- */}
            <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogContent className="max-w-lg sm:max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{update_id ? "Edit User Role" : "Add User Role"}</DialogTitle>
                    </DialogHeader>
                    {/* Role Input */}
                    <div className="space-y-4">
                        <Label>User Role</Label>
                        <Input
                            type="text"
                            placeholder="Enter user role"
                            value={selectedRole}
                            onChange={(e) => setSelectedRole(e.target.value)}
                            className="w-full"
                        />
                    </div>

                    {/* Controls */}
                    <div className="mt-6 space-y-3">
                        <div className="flex justify-between font-medium text-sm text-gray-600">
                            <span>Controls</span>
                            <span>Access</span>
                        </div>
                        {permissionList.map(({ key, label, icon: Icon }) => (
                            <div
                                key={key}
                                className="flex justify-between items-center border-b py-2"
                            >
                                <div className="flex items-center gap-3">
                                    <Icon className="w-5 h-5 text-gray-500" />
                                    <span className="text-sm">{label}</span>
                                </div>
                                <Switch
                                    checked={permissions[key as keyof typeof permissions]}
                                    onCheckedChange={() => handleTogglePermission(key)}
                                />
                            </div>
                        ))}
                    </div>

                    <DialogFooter className="mt-6">
                        <Button variant="outline" onClick={() => setOpenDialog(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSaveRole}
                            className="bg-blue-600 text-white"
                            disabled={!selectedRole}
                        >
                            {update_id ? "Update Role" : "Save Role"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
