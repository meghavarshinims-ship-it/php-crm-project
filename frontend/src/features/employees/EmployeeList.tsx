// import { Card, CardContent } from '@/components/ui/card'
// import { CommonTable } from '@/components/common-table/CommonTable'
// import { getEmployeeColumns } from '@/components/common-table/columns/employeecolumns'
// import { useEffect, useState } from 'react'
// import { useEmployeeStore } from '@/stores/employeeStore'
// import EmployeeTableToolbar from './EmployeeTableToolbar'

// const staticEmployees = [
//     {
//         id: 2,
//         username: "firstemployee12",
//         first_name: "John",
//         last_name: "Doe",
//         work_email: "firstemployee12@gmail.com",
//         personal_email: "firstemployee21@gmail.com",
//         mobile_no: "9876543210",
//         work_phone_no: "02212345678",
//         address: "123, Main Street, Mumbai",
//         employee_id: "EMP0002",
//         job_title: "Developer",
//         current_pay: "50000.00",
//         is_active: true,
//         role: {
//             id: 2,
//             name: "Employee"
//         }
//     },
//     {
//         id: 3,
//         username: "secondemployee23",
//         first_name: "Alice",
//         last_name: "Smith",
//         work_email: "alice.smith@gmail.com",
//         personal_email: "alice.personal@gmail.com",
//         mobile_no: "9876543222",
//         work_phone_no: "02298765432",
//         address: "456, Business Road, Pune",
//         employee_id: "EMP0003",
//         job_title: "Designer",
//         current_pay: "45000.00",
//         is_active: true,
//         role: {
//             id: 2,
//             name: "Employee"
//         }
//     }
// ]
// export const EmployeeListView = () => {
//     const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
//     // const employeeData = useEmployeeStore((state) => state.employees)
//     const setEmployees = useEmployeeStore((state) => state.setEmployees)
//     // const searchedValue = useEmployeeStore((state) => state.searchedValue)
//     // const setSearchedValue = useEmployeeStore((state) => state.setSearchedValue)
//     const [employeeData, setEmployeeData] = useState(staticEmployees)
//     const [searchedValue, setSearchedValue] = useState("")
//     const allSelected = employeeData.length > 0 && employeeData.every((d: any) => selectedRows[d.id])

//     const toggleSelectAll = () => {
//         const newState = allSelected
//             ? {}
//             : Object.fromEntries(employeeData.map((d: any) => [d.id, true])) as Record<number, boolean>
//         setSelectedRows(newState)
//     }
//     const toggleRow = (e: React.MouseEvent, row: any) => {
//         e.stopPropagation();
//         setSelectedRows(prev => {
//             const newRows = { ...prev }
//             if (newRows[row.id]) delete newRows[row.id]
//             else newRows[row.id] = true
//             return newRows
//         })
//     }
//     const fetchEmployees = async () => {
//         try {
//             // Add API replace logic
//             const response = await fetch('/api/employees') // Replace with real call
//             const data = await response.json()
//             setEmployees(data)
//         } catch (error) {
//             console.error('Failed to fetch employees:', error)
//         }
//     }
//     useEffect(() => { fetchEmployees() }, [searchedValue])
//     useEffect(() => { fetchEmployees() }, [])
//     const employeeColumns = getEmployeeColumns({ selectedRows, toggleRow, allSelected, toggleSelectAll })
//     return (
//         <Card className="w-full rounded-xl shadow-sm py-[-1px]">
//             <CardContent className="p-0">
//                 <EmployeeTableToolbar selectedRowsData={selectedRows} setSearchedValue={setSearchedValue} />
//                 {employeeData.length === 0 ? (
//                     <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
//                         <p className="text-sm mt-2">No employees found.</p>
//                     </div>
//                 ) : (
//                     <CommonTable columns={employeeColumns} data={employeeData} />
//                 )}
//             </CardContent>
//         </Card>
//     )
// }

// export default EmployeeListView 
import React, { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { CommonTable } from "@/components/common-table/CommonTable"
import { getEmployeeColumns } from "@/components/common-table/columns/employeecolumns"
import EmployeeTableToolbar from "./EmployeeTableToolbar"
import { useEmployeeStore } from '@/stores/employeeStore'

const staticEmployees = [
    {
        id: 31,
        employeeId: "31",
        first_name: "Cristofer",
        last_name: "Bergson",
        personal_email: "cristopher.bergson@example.com",
        job_title: "Manager",
        city: "Bengaluru",
        profile_picture: "/images/profiles/cristopher.jpg",
        status: "Active"
    },
    {
        id: 21,
        employeeId: "21",
        first_name: "Abdul",
        last_name: "Raz",
        personal_email: "abdul.raz@example.com",
        job_title: "Manager",
        city: "Bengaluru",
        profile_picture: "/images/profiles/abdul.jpg",
        status: "Active"
    },
    {
        id: 41,
        employeeId: "41",
        first_name: "Abdul",
        last_name: "Khan",
        personal_email: "abdul.khan@example.com",
        job_title: "Manager",
        city: "Bengaluru",
        profile_picture: "/images/profiles/khan.jpg",
        status: "InActive"
    },
    {
        id: 51,
        employeeId: "51",
        first_name: "Samantha",
        last_name: "Reed",
        personal_email: "samantha.reed@example.com",
        job_title: "Software Engineer",
        city: "Mumbai",
        profile_picture: "/images/profiles/samantha.jpg",
        status: "Active"
    },
    {
        id: 61,
        employeeId: "61",
        first_name: "Junaid",
        last_name: "Ali",
        personal_email: "junaid.ali@example.com",
        job_title: "Product Designer",
        city: "Hyderabad",
        profile_picture: "/images/profiles/junaid.jpg",
        status: "Active"
    },
    {
        id: 71,
        employeeId: "71",
        first_name: "Emily",
        last_name: "Clark",
        personal_email: "emily.clark@example.com",
        job_title: "HR Executive",
        city: "Delhi",
        profile_picture: "/images/profiles/emily.jpg",
        status: "InActive"
    },
    {
        id: 81,
        employeeId: "81",
        first_name: "Raj",
        last_name: "Malhotra",
        personal_email: "raj.malhotra@example.com",
        job_title: "DevOps Engineer",
        city: "Chennai",
        profile_picture: "/images/profiles/raj.jpg",
        status: "Active"
    },
    {
        id: 91,
        employeeId: "91",
        first_name: "Anjali",
        last_name: "Verma",
        personal_email: "anjali.verma@example.com",
        job_title: "QA Engineer",
        city: "Kolkata",
        profile_picture: "/images/profiles/anjali.jpg",
        status: "Active"
    },
    {
        id: 101,
        employeeId: "101",
        first_name: "Michael",
        last_name: "Smith",
        personal_email: "michael.smith@example.com",
        job_title: "Team Lead",
        city: "Pune",
        profile_picture: "/images/profiles/michael.jpg",
        status: "InActive"
    },
    {
        id: 111,
        employeeId: "111",
        first_name: "Fatima",
        last_name: "Kareem",
        personal_email: "fatima.kareem@example.com",
        job_title: "Scrum Master",
        city: "Bengaluru",
        profile_picture: "/images/profiles/fatima.jpg",
        status: "Active"
    },
    {
        id: 121,
        employeeId: "121",
        first_name: "Nikhil",
        last_name: "Sharma",
        personal_email: "nikhil.sharma@example.com",
        job_title: "Data Analyst",
        city: "Gurgaon",
        profile_picture: "/images/profiles/nikhil.jpg",
        status: "Active"
    },
    {
        id: 131,
        employeeId: "131",
        first_name: "Priya",
        last_name: "Das",
        personal_email: "priya.das@example.com",
        job_title: "Frontend Developer",
        city: "Bhubaneswar",
        profile_picture: "/images/profiles/priya.jpg",
        status: "InActive"
    },
    {
        id: 141,
        employeeId: "141",
        first_name: "Arjun",
        last_name: "Patel",
        personal_email: "arjun.patel@example.com",
        job_title: "Backend Developer",
        city: "Ahmedabad",
        profile_picture: "/images/profiles/arjun.jpg",
        status: "Active"
    },
    {
        id: 151,
        employeeId: "151",
        first_name: "Riya",
        last_name: "Mehta",
        personal_email: "riya.mehta@example.com",
        job_title: "UI/UX Designer",
        city: "Jaipur",
        profile_picture: "/images/profiles/riya.jpg",
        status: "Active"
    },
    {
        id: 161,
        employeeId: "161",
        first_name: "Karan",
        last_name: "Kapoor",
        personal_email: "karan.kapoor@example.com",
        job_title: "System Administrator",
        city: "Lucknow",
        profile_picture: "/images/profiles/karan.jpg",
        status: "InActive"
    },
    {
        id: 171,
        employeeId: "171",
        first_name: "Sneha",
        last_name: "Rao",
        personal_email: "sneha.rao@example.com",
        job_title: "Project Manager",
        city: "Bengaluru",
        profile_picture: "/images/profiles/sneha.jpg",
        status: "Active"
    },
    {
        id: 181,
        employeeId: "181",
        first_name: "Aditya",
        last_name: "Sen",
        personal_email: "aditya.sen@example.com",
        job_title: "Technical Lead",
        city: "Kolkata",
        profile_picture: "/images/profiles/aditya.jpg",
        status: "Active"
    },
    {
        id: 191,
        employeeId: "191",
        first_name: "Meera",
        last_name: "Naidu",
        personal_email: "meera.naidu@example.com",
        job_title: "Support Engineer",
        city: "Hyderabad",
        profile_picture: "/images/profiles/meera.jpg",
        status: "InActive"
    },
    {
        id: 201,
        employeeId: "201",
        first_name: "Rohit",
        last_name: "Chatterjee",
        personal_email: "rohit.chatterjee@example.com",
        job_title: "Cloud Architect",
        city: "Pune",
        profile_picture: "/images/profiles/rohit.jpg",
        status: "Active"
    },
    {
        id: 211,
        employeeId: "211",
        first_name: "Tanya",
        last_name: "Gupta",
        personal_email: "tanya.gupta@example.com",
        job_title: "Business Analyst",
        city: "Mumbai",
        profile_picture: "/images/profiles/tanya.jpg",
        status: "Active"
    }
];


const EmployeeListView = () => {
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    const setEmployees = useEmployeeStore((state) => state.setEmployees)
    const [employeeData, setEmployeeData] = useState(staticEmployees)
    const { searchedValue, statusFilter } = useEmployeeStore()

    const allSelected = employeeData.length > 0 && employeeData.every(emp => selectedRows[emp.id])

    const toggleSelectAll = () => {
        setSelectedRows(allSelected ? {} : Object.fromEntries(employeeData.map(emp => [emp.id, true])))
    }
    const toggleRow = (e: React.MouseEvent, row: any) => {
        e.stopPropagation();
        setSelectedRows(prev => {
            const newRows = { ...prev }
            if (newRows[row.id]) delete newRows[row.id]
            else newRows[row.id] = true
            return newRows
        })
    }

    useEffect(() => {
        setEmployees(staticEmployees)
        setEmployeeData(
            staticEmployees.filter(emp =>
                (statusFilter === "All" || emp.status === statusFilter) &&
                (
                    searchedValue === "" ||
                    emp.first_name.toLowerCase().includes(searchedValue.toLowerCase()) ||
                    emp.last_name.toLowerCase().includes(searchedValue.toLowerCase()) ||
                    emp.employeeId.toLowerCase().includes(searchedValue.toLowerCase())
                )
            )
        )
    }, [searchedValue, statusFilter, setEmployees])

    const employeeColumns = getEmployeeColumns({ selectedRows, toggleRow, allSelected, toggleSelectAll })

    return (
        <Card className="w-full rounded-xl shadow-sm bg-white">
            <CardContent className="p-0">
                <EmployeeTableToolbar />
                {employeeData.length === 0 ? (
                    <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                        <p className="text-sm mt-2">No employees found.</p>
                    </div>
                ) : (
                    <CommonTable columns={employeeColumns} data={employeeData} />
                )}
            </CardContent>
        </Card>
    )
}
export default EmployeeListView
