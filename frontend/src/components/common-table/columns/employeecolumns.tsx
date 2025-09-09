// import { Checkbox } from '@/components/ui/checkbox'
// import { EllipsisVertical } from 'lucide-react'
// import { ColumnDef } from '@tanstack/react-table'

// interface Employee {
//   id: string
//   name: string
//   email: string
//   jobTitle: string
//   city: string
//   avatar: string
// }

// const fallBackColorClasses = [
//   'bg-[#D6E7FF] text-blue-700',
//   'bg-[#FBD6EB] text-pink-700',
//   'bg-[#DFE0E2] text-gray-700'
// ]

// export const getEmployeeColumns = ({
//   selectedRows,
//   toggleRow,
//   allSelected,
//   toggleSelectAll,
//   setShowDropdown,
//   showDropdown
// }: any): ColumnDef<Employee>[] => [
//   {
//     accessorKey: 'id',
//     header: () => (
//       <div className="flex items-center">
//         <Checkbox
//           checked={allSelected}
//           onCheckedChange={toggleSelectAll}
//           className="border border-gray-300"
//         />
//         <span className="ml-3 text-gray-900 font-semibold text-sm">
//           Employee ID
//         </span>
//       </div>
//     ),
//     cell: ({ row }) => {
//       const employee = row.original
//       return (
//         <div className="flex items-center gap-3">
//           <Checkbox
//             checked={!!selectedRows[employee.id]}
//             onClick={e => { e.stopPropagation(); toggleRow(employee) }}
//             className="border border-gray-300"
//           />
//           <span className="text-[#64748B] text-md">{employee.id}</span>
//         </div>
//       )
//     }
//   },
//   {
//     accessorKey: 'name',
//     header: () => (
//       <span className="text-gray-900 font-semibold text-sm">Name</span>
//     ),
//     cell: ({ row }) => {
//       const employee = row.original
//       const colorIndex = parseInt(employee.id.replace(/\D+/g, '')) % fallBackColorClasses.length
//       return (
//         <div className="flex items-center gap-3">
//           <img src={employee.avatar} alt="avatar" className="rounded-full w-8 h-8 object-cover" />
//           <div>
//             <div className="font-semibold text-gray-900">{employee.name}</div>
//             <div className="text-sm text-gray-500">{employee.email}</div>
//           </div>
//         </div>
//       )
//     }
//   },
//   {
//     accessorKey: 'jobTitle',
//     header: () => (
//       <span className="text-gray-900 font-semibold text-sm">Job Title</span>
//     ),
//     cell: ({ row }) => (
//       <span className="font-semibold text-sm text-[#64748B]">{row.original.jobTitle}</span>
//     )
//   },
//   {
//     accessorKey: 'city',
//     header: () => (
//       <span className="text-gray-900 font-semibold text-sm">City</span>
//     ),
//     cell: ({ row }) => (
//       <span className="font-semibold text-sm text-[#64748B]">{row.original.city}</span>
//     )
//   },
//   {
//     accessorKey: 'action',
//     header: () => (
//       <span className="text-gray-900 font-semibold text-sm">Action</span>
//     ),
//     cell: ({ row }) => (
//       <div className="relative">
//         <button
//           onClick={() => setShowDropdown(showDropdown === row.original.id ? null : row.original.id)}
//           className="p-1 hover:bg-gray-100 rounded"
//         >
//           <EllipsisVertical className="h-4 w-4" />
//         </button>
//         {showDropdown === row.original.id && (
//           <div className="absolute right-0 top-full mt-1 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
//             <button className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 first:rounded-t-lg">View Details</button>
//             <button className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50">Edit</button>
//             <button className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 last:rounded-b-lg">Delete</button>
//           </div>
//         )}
//       </div>
//     )
//   }
// ]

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
// import LockIcon from '@/assets/Employee/LockIcon.svg'

export interface Employee {
    id: number
    employeeId: string
    first_name: string
    last_name: string
    personal_email: string
    job_title: string
    city: string
    profile_picture?: string
    status?: string
}

export const getEmployeeColumns = ({
    selectedRows,
    toggleRow,
}: any): ColumnDef<Employee>[] => [
        {
            accessorKey: 'id',
            header: () => (
                <div className="pl-2 text-[#64676E] font-bold">Employee ID</div>
            ),
            cell: ({ row }) => {
                const emp = row.original
                return (
                    <div className="flex items-center gap-2 pl-2">
                        <Checkbox
                            checked={!!selectedRows[emp.id]}
                            onClick={e => {
                                e.stopPropagation()
                                toggleRow(e, emp)
                            }}
                            className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none"
                        />
                        <span className="font-bold text-[#64748B]">{`ID${emp.id}`}</span>
                    </div>
                )
            },
            size: 140,
        },
        {
            accessorKey: 'Name',
            header: () => (
                <div className="text-[#64676E] font-bold">Name</div>
            ),
            cell: ({ row }) => {
                const emp = row.original
                return (
                    <div className="flex items-center gap-3">
                        <Avatar>
                            <AvatarImage src={emp?.profile_picture || ''} />
                            <AvatarFallback className="font-bold">
                                {emp?.first_name?.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <div className="font-bold">
                                {`${emp?.first_name} ${emp?.last_name}`}
                            </div>
                            <div className="text-muted-foreground text-sm break-all">
                                {emp.personal_email}
                            </div>
                        </div>
                    </div>
                )
            },
            size: 250,
        },
        {
            accessorKey: 'job_title',
            header: () => (
                <div className="font-bold text-[#64676E]">Job Title</div>
            ),
            cell: ({ row }) => <div>{row.original.job_title}</div>,
        },
        {
            accessorKey: 'city',
            header: () => (
                <div className="font-bold text-[#64676E]">City</div>
            ),
            cell: ({ row }) => <div>{row.original.city}</div>,
        },
        // {
        //     id: 'action',
        //     header: () => (
        //         <div className="font-bold text-[#64676E]">Action</div>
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
            id: 'action',
            header: () => (
                <div className="font-bold text-[#64676E]">Action</div>
            ),
            cell: ({ row }) => {
                const emp = row.original
                const [open, setOpen] = useState(false)

                // Define your handlers here
                const onEdit = () => {
                    setOpen(false)
                    // your edit logic
                    console.log('Edit', emp)
                }

                const onTerminate = () => {
                    setOpen(false)
                    // your terminate logic
                    console.log('Terminate', emp)
                }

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
                            <PopoverContent className="w-auto pl-0 right-0 absolute">
                                <div className="flex flex-col gap-2 w-full">
                                    <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-bold"
                                        onClick={onEdit}
                                    >
                                        <img src={EditIcon} alt="editIcon" />
                                        Edit
                                    </button>
                                    <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-bold"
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
