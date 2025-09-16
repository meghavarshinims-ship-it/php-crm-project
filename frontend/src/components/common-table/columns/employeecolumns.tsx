import { Checkbox } from '@/components/ui/checkbox'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { EllipsisVertical } from 'lucide-react'
import { useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import EditIcon from '@/assets/Employee/EditIcon.svg'
// import linkIcon from '@/assets/Employee/linkIcon.svg'
import cancelicon from '@/assets/Employee/cancelicon.svg'
import { useNavigate, useParams } from '@tanstack/react-router';
import { terminateEmployee } from '@/api/Employee';
// import LockIcon from '@/assets/Employee/LockIcon.svg'
import { toast } from 'sonner'

export interface City {
    id: number;
    state_id: number;
    name: string;
    created_at: string;
    updated_at: string;
}
export interface Employee {
    id: number
    employeeId: string
    first_name: string
    last_name: string
    personal_email: string
    job_title: string
    city: City
    profile_picture?: string
    status?: string
}

export const getEmployeeColumns = ({
    selectedRows,
    toggleRow,
}: any): ColumnDef<Employee, any>[] => [
        {
            accessorKey: 'id',
            header: () => (
                <div className="pl-2 font-semibold w-[100px]">Employee ID</div>
            ),
            cell: ({ row }) => {
                const emp = row.original
                return (
                    <div className="flex items-center gap-4 pl-2">
                        <Checkbox
                            checked={!!selectedRows[emp.id]}
                            onClick={e => {
                                e.stopPropagation()
                                toggleRow(e, emp)
                            }}
                            className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none"
                        />
                        <span className="font-bold text-[#64748B]">{`ID ${emp.id}`}</span>
                    </div>
                )
            },
            // size: 80,
        },
        {
            accessorKey: 'Name',
            header: () => (
                <div className="font-semibold w-[150px]">Name</div>
            ),
            cell: ({ row }) => {
                const emp = row.original
                function capitalize(str: string | undefined) {
                    if (!str) return '';
                    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
                }
                return (
                    <div className="flex items-center gap-3">
                        <Avatar>
                            <AvatarImage src={emp?.profile_picture || ''} />
                            <AvatarFallback className="font-bold">
                                {emp?.first_name ? emp.first_name.charAt(0).toUpperCase() : "?"}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <div className="font-bold">
                                {`${capitalize(emp?.first_name)} ${capitalize(emp?.last_name)}`}
                            </div>
                            <div className="text-muted-foreground text-sm break-all">
                                {emp.personal_email}
                            </div>
                        </div>
                    </div>
                )
            },
            size: 180,
        },
        {
            accessorKey: 'job_title',
            header: () => (
                <div className="font-semibold w-[100px]">Job Title</div>
            ),
            cell: ({ row }) => <div>{row.original.job_title}</div>,
        },
        {
            accessorKey: 'city',
            header: () => (
                <div className="font-semibold w-[100px]">City</div>
            ),
            cell: ({ row }) => <div>{row?.original?.city?.name ?? ''}</div>,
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
        {
            id: "action",
            header: () => <div className="font-semibold">Action</div>,
            cell: ({ row }: any) => {
                const emp = row.original;
                const [open, setOpen] = useState(false);
                const { identifier } = useParams({ strict: false });
                const navigate = useNavigate();

                const onEdit = () => {
                    setOpen(true);
                    navigate({ to: `/${identifier}/employees/edit/${emp.id}` });
                };

                const onTerminate = async () => {
                    setOpen(false);
                    try {
                        await terminateEmployee(emp.id);
                        toast.success('Employee terminated successfully!');
                    } catch (error) {
                        toast.error('Termination failed!');
                        console.error("Termination failed", error);
                    }
                };
                // const onActivationLink = () => {
                //     setOpen(false)
                //     // your activation link logic
                //     console.log('Activation Link', emp)
                // }

                // const onResetPassword = () => {
                //     setOpen(false)
                //     // your reset password logic
                //     console.log('Reset Password', emp)
                // }

                return (
                    <div className="relative flex items-center w-full">
                        <Popover open={open} onOpenChange={setOpen}>
                            <PopoverTrigger asChild>
                                <Button size="icon" variant="ghost" aria-label="Open action menu">
                                    <EllipsisVertical className="w-4 h-4" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[155px] p-0 right-0 absolute" align='end'>
                                <div className="flex flex-col gap-2 w-full">
                                    <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-Funneldisplay font-semibold text-[#64748B]"
                                        onClick={onEdit}
                                    >
                                        <img src={EditIcon} alt="editIcon" />
                                        Edit
                                    </button>
                                    <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-Funneldisplay font-semibold text-[#64748B]"
                                        onClick={onTerminate}
                                    >
                                        <img src={cancelicon} alt="cancelIcon" />
                                        Terminate
                                    </button>
                                    {/* <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-bold whitespace-nowrap
"
                                        onClick={onActivationLink}
                                    >
                                        <img src={linkIcon} alt="linkIcon" />
                                        Activation Link
                                    </button>
                                    <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-bold whitespace-nowrap
"
                                        onClick={onResetPassword}
                                    >
                                        <img src={LockIcon} alt="LockIcon" />
                                        Reset Password
                                    </button> */}
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                )
            }
        }
    ]
