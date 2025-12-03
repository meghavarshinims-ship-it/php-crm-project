import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Check, EllipsisVertical, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import EditIcon from '@/assets/Employee/EditIcon.svg'
// import linkIcon from '@/assets/Employee/linkIcon.svg'
import cancelicon from '@/assets/Employee/cancelicon.svg'
import { useNavigate, useParams } from '@tanstack/react-router';
import { terminateEmployee } from '@/api/Employee';
// import LockIcon from '@/assets/Employee/LockIcon.svg'
import { toast } from '@/lib/toast-utils'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePermissionStore } from '@/stores/permissionStore';
import { avatarPalette } from './contactColumns';
import { useTranslation } from "react-i18next";


export interface Employee {
    id: number
    employeeId: string
    first_name: string
    last_name: string
    work_email: string
    job_title: string
    city: string
    profile_picture?: string
    status?: string
}


export const getEmployeeColumns = ({
    // selectedRows,
    // toggleRow,
    onStatusChangeSuccess,
}: any): ColumnDef<Employee, any>[] => {

    const { t } = useTranslation();

    return [
        {
            accessorKey: 'name',
            header: () => (
                <div className="pl-2 font-semibold w-[200px]">{t('common.name')}</div>
            ),
            cell: ({ row }) => {
                const emp = row.original

                function capitalize(str: string | undefined) {
                    if (!str) return ''
                    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
                }
                const paletteIndex = emp.id % avatarPalette.length;
                const color = avatarPalette[paletteIndex];

                return (
                    <div className="flex items-center gap-4 pl-2">
                        {/* ✅ Checkbox moved here */}
                        {/* <Checkbox
                            checked={!!selectedRows[emp.id]}
                            onClick={(e) => {
                                e.stopPropagation()
                                toggleRow(e, emp)
                            }}
                            className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none"
                        /> */}

                        {/* ✅ Name + Email section */}
                        <div className="flex items-center gap-3">
                            <Avatar>
                                <AvatarImage src={emp?.profile_picture || ''} />
                                <AvatarFallback className="font-normal" style={{ color: color.text, backgroundColor: color.bg }}>
                                    {emp?.first_name
                                        ? emp.first_name.charAt(0).toUpperCase()
                                        : "?"}
                                </AvatarFallback>
                            </Avatar>
                            <div>
                                <div className="font-semibold">
                                    {`${capitalize(emp?.first_name)} ${capitalize(emp?.last_name)}`}
                                </div>
                                <div className="text-muted-foreground text-xs break-all">
                                    {emp.work_email}
                                </div>
                            </div>
                        </div>
                    </div>
                )
            },
            size: 200,
        },
        {
            accessorKey: 'job_title',
            header: () => (
                <div className="font-semibold w-[100px]">{t('employee.job_title')}</div>
            ),
            cell: ({ row }) => <div className='text-xs text-muted-foreground'>{row.original.job_title}</div>,
        },
        {
            accessorKey: 'city',
            header: () => (
                <div className="font-semibold w-[100px]">{t('common.city')}</div>
            ),
            // cell: ({ row }) => <div>{row?.original?.city?.name ?? ''}</div>,
            cell: ({ row }) => <div className='text-xs text-muted-foreground'>{row?.original?.city || "-"}</div>,
        },
        {
            accessorKey: 'status',
            header: () => (
                <div className="font-semibold w-[100px]">{t('common.status')}</div>
            ),
            cell: ({ row }) => {
                const status = row.original.status ?? "Unknown";
                const isActive = status.toLowerCase() === "active";
                return (
                    <div
                        className={`inline-block px-2 py-1 rounded-sm text-xs font-semibold ${isActive
                            ? "bg-[#E3F8EA] text-[#2AAE6C]"
                            : "bg-[#FDE9EA] text-[#ED4C5C]"
                            }`}
                    >
                        {status}
                    </div>
                );
            },
            size: 100,
        },
        // {
        //     id: 'action',
        //     header: () => (
        //         <div className="font-semibold w-[100px]">Action</div>
        //     ),
        //     cell: ({ row }) => {
        //         const emp = row.original
        //         const ellipsisRef = useRef<HTMLDivElement>(null)
        //         const [menuOpen, setMenuOpen] = useState(false)

        //         return (
        //             <div className='flex items-center gap-4 relative'>
        //                 <div ref={ellipsisRef} className="cursor-pointer px-2" onClick={e => {
        //                     e.stopPropagation()
        //                     setMenuOpen(!menuOpen)
        //                 }}>
        //                     <EllipsisVertical className="h-4 w-4" />
        //                 </div>
        //                 {/* <ActionMenu open={menuOpen} anchorEl={ellipsisRef.current} onClose={() => setMenuOpen(false)} /> */}
        //             </div>
        //         )
        //     },
        // }


        //         {
        //             id: "action",
        //             header: () => <div className="font-semibold">Action</div>,
        //             cell: ({ row }: any) => {
        //                 const emp = row.original;
        //                 // const [open, setOpen] = useState(false);
        //                 const { identifier } = useParams({ strict: false });
        //                 const navigate = useNavigate();
        //                 const [popoverOpen, setPopoverOpen] = useState(false);
        //                 const [dialogOpen, setDialogOpen] = useState(false);
        //                 const [loading, setLoading] = useState(false);
        //                 const status = emp.status?.toLowerCase() ?? "";
        //                 const permission = usePermissionStore((state) => state.permissions);
        //                 console.log(permission);
        //                 const onEdit = () => {
        //                     setPopoverOpen(true);
        //                     navigate({ to: `/${identifier}/employees/edit/${emp.id}` });
        //                 };

        //                 const handleToggleStatus = async () => {
        //                     setLoading(true);
        //                     try {
        //                         await terminateEmployee(emp.id);
        //                         // onTerminateSuccess?.(emp.id);
        //                         const newStatus = emp.status?.toLowerCase() === "active" ? "Inactive" : "Active";
        //                         onStatusChangeSuccess?.(emp.id, newStatus);
        //                         toast.success(
        //                             newStatus === "Inactive" ? "Employee terminated successfully!" : "Employee activated successfully!", { duration: 3000 });
        //                     } catch (error) {
        //                         toast.error(
        //                             emp.status?.toLowerCase() === "active" ? "Termination failed!" : "Activation failed!", { duration: 3000 });
        //                         console.error("Termination failed", error);
        //                     } finally {
        //                         setLoading(false);
        //                         setDialogOpen(false);
        //                         setPopoverOpen(false);
        //                     }
        //                 };
        //                 useEffect(() => {
        //                     if (dialogOpen) setPopoverOpen(true);
        //                     if (!dialogOpen) setPopoverOpen(false);
        //                 }, [dialogOpen]);
        //                 // const onActivationLink = () => {
        //                 //     setOpen(false)
        //                 //     // your activation link logic
        //                 //     console.log('Activation Link', emp)
        //                 // }

        //                 // const onResetPassword = () => {
        //                 //     setOpen(false)
        //                 //     // your reset password logic
        //                 //     console.log('Reset Password', emp)
        //                 // }

        //                 return (
        //                     <div className="relative flex items-center w-full">
        //                         <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        //                             <PopoverTrigger asChild>
        //                                 <Button size="icon" variant="ghost" aria-label="Open action menu">
        //                                     <EllipsisVertical className="w-4 h-4" />
        //                                 </Button>
        //                             </PopoverTrigger>
        //                             <PopoverContent className="w-[155px] p-0 right-0 absolute" align='end'>
        //                                 <div className="flex flex-col gap-2 w-full">
        //                                     {permission.includes('employees.edit') && 
        //                                     <button
        //                                         className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm display font-semibold text-[#64748B]"
        //                                         onClick={onEdit}
        //                                     >
        //                                         <img src={EditIcon} alt="editIcon" />
        //                                         Edit
        //                                     </button>
        //                                      }
        //                                      {permission.includes('employees.delete') && 
        //                                     <button
        //                                         className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4 text-sm font-semibold text-[#64748B]"
        //                                         onClick={() => {
        //                                             // setPopoverOpen(false);
        //                                             setDialogOpen(true);
        //                                         }}
        //                                     >
        //                                         {status === "active" ? <img src={cancelicon} alt="cancelIcon" /> : <Check className='w-4 h-4' />}
        //                                         {/* <img src={cancelicon} alt="cancelIcon" /> */}
        //                                         {status === "active" ? "Terminate" : "Activate"}
        //                                     </button>
        //                                     }
        //                                     <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        //                                         <DialogContent className="sm:max-w-[425px]">
        //                                             <DialogHeader>
        //                                                 <DialogTitle>{status === "active" ? "Terminate" : "Activate"} Employee</DialogTitle>
        //                                                 <DialogDescription>
        //                                                     Are you sure you want to {status === "active" ? "terminate" : "activate"} {emp.first_name} {emp.last_name}?
        //                                                 </DialogDescription>
        //                                             </DialogHeader>
        //                                             <DialogFooter>
        //                                                 <DialogClose asChild>
        //                                                     <Button variant="outline" disabled={loading}>
        //                                                         Cancel
        //                                                     </Button>
        //                                                 </DialogClose>
        //                                                 <Button
        //                                                     onClick={handleToggleStatus}
        //                                                     variant={status === "active" ? "destructive" : "default"}
        //                                                     disabled={loading}
        //                                                 >
        //                                                     {loading ? (
        //                                                         <>
        //                                                             <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        //                                                             {status === "active" ? "Terminating..." : "Activating..."}
        //                                                         </>
        //                                                     ) : (
        //                                                         status === "active" ? "Terminate" : "Activate"
        //                                                     )}
        //                                                 </Button>
        //                                             </DialogFooter>
        //                                         </DialogContent>
        //                                     </Dialog>
        //                                     {/* <button
        //                                         className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-bold whitespace-nowrap
        // "
        //                                         onClick={onActivationLink}
        //                                     >
        //                                         <img src={linkIcon} alt="linkIcon" />
        //                                         Activation Link
        //                                     </button>
        //                                     <button
        //                                         className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-bold whitespace-nowrap
        // "
        //                                         onClick={onResetPassword}
        //                                     >
        //                                         <img src={LockIcon} alt="LockIcon" />
        //                                         Reset Password
        //                                     </button> */}
        //                                 </div>
        //                             </PopoverContent>
        //                         </Popover>
        //                     </div>
        //                 )
        //             }
        //         }



        {
            id: "action",
            header: () => <div className="font-semibold">{t('common.action')}</div>,
            cell: ({ row }: any) => {
                const emp = row.original;
                const { identifier } = useParams({ strict: false });
                const navigate = useNavigate();
                const [popoverOpen, setPopoverOpen] = useState(false);
                const [dialogOpen, setDialogOpen] = useState(false);
                const [loading, setLoading] = useState(false);
                const status = emp.status?.toLowerCase() ?? "";
                const permission = usePermissionStore((state) => state.permissions);

                // Check user permissions
                const canEdit = permission.includes('employees.edit') && emp.id !== 1;
                const canDelete = permission.includes('employees.delete') && emp.id !== 1;
                const hasAnyAction = canEdit || canDelete;

                const onEdit = () => {
                    navigate({ to: `/${identifier}/employees/edit/${emp.id}` });
                    setPopoverOpen(false);
                };

                const handleToggleStatus = async () => {
                    setLoading(true);
                    try {
                        await terminateEmployee(emp.id);
                        const newStatus = emp.status?.toLowerCase() === "active" ? "Inactive" : "Active";
                        onStatusChangeSuccess?.(emp.id, newStatus);
                        toast.success(
                            newStatus === "Inactive"
                                ? "Employee inactivate successfully!"
                                : "Employee activated successfully!",
                            { duration: 3000 }
                        );
                    } catch (error) {
                        toast.error(
                            emp.status?.toLowerCase() === "active"
                                ? "Termination failed!"
                                : "Activation failed!",
                            { duration: 3000 }
                        );
                        console.error("Termination failed", error);
                    } finally {
                        setLoading(false);
                        setDialogOpen(false);
                        setPopoverOpen(false);
                    }
                };

                useEffect(() => {
                    if (dialogOpen) setPopoverOpen(true);
                    else setPopoverOpen(false);
                }, [dialogOpen]);

                return (
                    <div className="relative flex items-center w-full">
                        {hasAnyAction && (
                            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                                <PopoverTrigger asChild>
                                    <Button size="icon" variant="ghost" aria-label="Open action menu" onClick={(e) => {
                                        e.stopPropagation(); // prevents row click events
                                        setPopoverOpen(!popoverOpen);
                                    }}>
                                        <EllipsisVertical className="w-4 h-4" />
                                    </Button>
                                </PopoverTrigger>

                                <PopoverContent className="w-[155px] p-0 right-0 absolute" align="end">
                                    <div className="flex flex-col w-full">
                                        {canEdit && (
                                            <button
                                                className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm display font-semibold text-[#64748B]"
                                                onClick={onEdit}
                                            >
                                                <img src={EditIcon} alt="editIcon" />
                                                {t('common.edit')}
                                            </button>
                                        )}

                                        {canDelete && (
                                            <button
                                                className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4 text-sm font-semibold text-[#64748B]"
                                                onClick={() => setDialogOpen(true)}
                                            >
                                                {status === "active" ? (
                                                    <img src={cancelicon} alt="cancelIcon" />
                                                ) : (
                                                    <Check className="w-4 h-4" />
                                                )}
                                                {status === "active" ? t("common.inactivate") : t("common.activate")}
                                            </button>
                                        )}

                                        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                                            <DialogContent className="sm:max-w-[425px]">
                                                <DialogHeader>
                                                    <DialogTitle>
                                                        {status === "active" ? t("common.inactivate") : t("common.activate")} {t("common.employee")}
                                                    </DialogTitle>
                                                    <DialogDescription>
                                                        {t("common.are_you_sure_u_want_to")}{" "}
                                                        {status === "active" ? t("common.inactivate") : t("common.activate")}{" "}
                                                        {emp.first_name} {emp.last_name}?
                                                    </DialogDescription>
                                                </DialogHeader>
                                                <DialogFooter>
                                                    <DialogClose asChild>
                                                        <Button variant="outline" disabled={loading}>
                                                            {t("common.cancel")}
                                                        </Button>
                                                    </DialogClose>
                                                    <Button
                                                        onClick={handleToggleStatus}
                                                        variant={status === "active" ? "destructive" : "default"}
                                                        disabled={loading}
                                                    >
                                                        {loading ? (
                                                            <>
                                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                {status === "active" ? t("common.inactivating") : t("common.activating")}
                                                            </>
                                                        ) : (
                                                            status === "active" ? t("common.inactivate") : t("common.activate")
                                                        )}
                                                    </Button>
                                                </DialogFooter>
                                            </DialogContent>
                                        </Dialog>
                                    </div>
                                </PopoverContent>
                            </Popover>
                        )}
                    </div>
                );
            },
        }
    ];
};
