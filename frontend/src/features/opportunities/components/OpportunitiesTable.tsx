import { useState } from 'react'
import { getOpportunitiesColumns, getPipelineColumns } from '@/components/common-table/columns/opportunitiesColumns'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './OpportunitiesTable/TableToolbar'
import { Opportunity, Pipeline } from '@/types/opportunities'
import SwitchTabs from './OpportunitiesTable/SwitchTabs'
import SwitchView from './OpportunitiesTable/SwitchView'
// import ShowAllTagsDialog from './ContactTable/dialogs/ShowAllTagsDialog'
// import DeleteConfirmDialog from './ContactTable/dialogs/DeleteConfirmDialog'
// import { getParams } from './ContactTable/TableToolbar/toolBar'
// import { transformContactData } from './ContactTable/table'

const opportunitiesData = [
    {
        id: 1,
        contact_name: "Charles",
        email: "testq@gmail.com",
        phone_no: null,
        opportunity_name: "Skad",
        opportunity_stage_id: 1,
        opportunity_status_id: 1,
        opportunity_value: "1.10",
        owner_id: 1,
        follower_id: 1,
        business_name: "new",
        opportunity_source: "test",
        order: 1,
        won_at: null,
        lost_at: null,
        last_status_changed_at: null,
        last_stage_changed_at: null,
        is_opportunity_converted: 0,
        tags: [
            {
                id: 1,
                name: "Education"
            },
            {
                id: 2,
                name: "Fashion"
            },
            {
                id: 3,
                name: "Health"
            },
            {
                id: 4,
                name: "Travel"
            }
        ],
        opportunityStage: {
            id: 1,
            name: "stage1",
            is_contact_stage: 0
        },
        opportunityStatus: {
            id: 1,
            status: "status1"
        },
        owner: {
            id: 1,
            username: "firstemployee12",
            first_name: "John",
            last_name: "Doe",
            work_email: "firstemployee12@gmail.com",
            personal_email: "firstemployee21@gmail.com",
            mobile_no: "9876543210",
            work_phone_no: "02212345678",
            country_id: 1,
            state_id: 12,
            city_id: 587,
            address: "123, Main Street, Mumbai",
            employee_id: "EMP0001",
            profile_picture: null,
            date_of_birth: "1990-01-01T00:00:00.000000Z",
            job_title: "Developer",
            role_id: 2,
            permissions: null,
            salary_type: "Monthly",
            current_pay: "50000.00",
            salary_effective_date: "2024-06-01T00:00:00.000000Z",
            emergency_first_name: "Jane",
            emergency_last_name: "Doe",
            emergency_relationship: "Spouse",
            emergency_email: "jane.doe@gmail.com",
            emergency_mobile_no: "9876543211",
            is_active: true
        },
        follower: {
            id: 1,
            username: "firstemployee12",
            first_name: "John",
            last_name: "Doe",
            work_email: "firstemployee12@gmail.com",
            personal_email: "firstemployee21@gmail.com",
            mobile_no: "9876543210",
            work_phone_no: "02212345678",
            country_id: 1,
            state_id: 12,
            city_id: 587,
            address: "123, Main Street, Mumbai",
            employee_id: "EMP0001",
            profile_picture: null,
            date_of_birth: "1990-01-01T00:00:00.000000Z",
            job_title: "Developer",
            role_id: 2,
            permissions: null,
            salary_type: "Monthly",
            current_pay: "50000.00",
            salary_effective_date: "2024-06-01T00:00:00.000000Z",
            emergency_first_name: "Jane",
            emergency_last_name: "Doe",
            emergency_relationship: "Spouse",
            emergency_email: "jane.doe@gmail.com",
            emergency_mobile_no: "9876543211",
            is_active: true
        }
    },
    {
        id: 1,
        contact_name: "Charles",
        email: "testq@gmail.com",
        phone_no: null,
        opportunity_name: "Skad",
        opportunity_stage_id: 1,
        opportunity_status_id: 1,
        opportunity_value: "1.10",
        owner_id: 1,
        follower_id: 1,
        business_name: "new",
        opportunity_source: "test",
        order: 1,
        won_at: null,
        lost_at: null,
        last_status_changed_at: null,
        last_stage_changed_at: null,
        is_opportunity_converted: 0,
        tags: [
            {
                id: 1,
                name: "Education"
            }
        ],
        opportunityStage: {
            id: 1,
            name: "stage1",
            is_contact_stage: 0
        },
        opportunityStatus: {
            id: 1,
            status: "status1"
        },
        owner: {
            id: 1,
            username: "firstemployee12",
            first_name: "John",
            last_name: "Doe",
            work_email: "firstemployee12@gmail.com",
            personal_email: "firstemployee21@gmail.com",
            mobile_no: "9876543210",
            work_phone_no: "02212345678",
            country_id: 1,
            state_id: 12,
            city_id: 587,
            address: "123, Main Street, Mumbai",
            employee_id: "EMP0001",
            profile_picture: null,
            date_of_birth: "1990-01-01T00:00:00.000000Z",
            job_title: "Developer",
            role_id: 2,
            permissions: null,
            salary_type: "Monthly",
            current_pay: "50000.00",
            salary_effective_date: "2024-06-01T00:00:00.000000Z",
            emergency_first_name: "Jane",
            emergency_last_name: "Doe",
            emergency_relationship: "Spouse",
            emergency_email: "jane.doe@gmail.com",
            emergency_mobile_no: "9876543211",
            is_active: true
        },
        follower: {
            id: 1,
            username: "firstemployee12",
            first_name: "John",
            last_name: "Doe",
            work_email: "firstemployee12@gmail.com",
            personal_email: "firstemployee21@gmail.com",
            mobile_no: "9876543210",
            work_phone_no: "02212345678",
            country_id: 1,
            state_id: 12,
            city_id: 587,
            address: "123, Main Street, Mumbai",
            employee_id: "EMP0001",
            profile_picture: null,
            date_of_birth: "1990-01-01T00:00:00.000000Z",
            job_title: "Developer",
            role_id: 2,
            permissions: null,
            salary_type: "Monthly",
            current_pay: "50000.00",
            salary_effective_date: "2024-06-01T00:00:00.000000Z",
            emergency_first_name: "Jane",
            emergency_last_name: "Doe",
            emergency_relationship: "Spouse",
            emergency_email: "jane.doe@gmail.com",
            emergency_mobile_no: "9876543211",
            is_active: true
        }
    }
]

const pipelineData: Pipeline[] = [
    {
        id: 1,
        name: "pipeline1",
        profile_picture: ''
    }
]


export default function OpportunitiesTable() {
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    // const [openShowAllTags, setOpenShowAllTags] = useState(false)
    // const [tagsData, setTagsData] = useState<{ id: number, name: string }[]>([])
    // const [openDelete, setOpenDelete] = useState(false)
    // const navigate = useNavigate()
    // const { identifier } = useParams({ strict: false })
    // const contactData = useContactStore((state) => state.contacts)
    // const setContactData = useContactStore((state) => state.setContacts)
    // const selectedFilters = useContactStore((state) => state.selectedFilters)
    // const selectedStatus = useContactStore((state) => state.selectedStatus)
    // const setSelectedRowsState = useContactStore((state) => state.setSelectedRows)
    const allSelected = opportunitiesData.length > 0 && opportunitiesData.every(d => selectedRows[d.id])
    const [tabsValue, setTabsValue] = useState("opportunities")

    const toggleSelectAll = () => {
        const newState = allSelected
            ? {}
            : Object.fromEntries((tabsValue === "opportunities" ? opportunitiesData : pipelineData).map(d => [d.id, true])) as Record<number, boolean>
        setSelectedRows(newState)
    }

    const toggleRow = (row: Opportunity | Pipeline) => {
        setSelectedRows((prev) => {
            const newRows = { ...prev }
            if (newRows[row.id]) delete newRows[row.id]
            else newRows[row.id] = true
            return newRows
        })
    }

    const opportunitiesColumns = getOpportunitiesColumns({ selectedRows, toggleRow, allSelected, toggleSelectAll })
    const pipelineColumns = getPipelineColumns({ selectedRows, toggleRow, allSelected, toggleSelectAll })

    // const fetchContacts = async (obj?: any) => {
    //     try {
    //         const response = await getContacts(obj)
    //         if (Array.isArray(response)) {
    //             const data: FormattedContact[] = transformContactData(response as unknown as RawContact[]);
    //             setContactData(data)
    //         }
    //     } catch (error) {
    //         console.log('Error fetching contacts:', error)
    //     }
    // }

    // useEffect(() => {
    //     if (selectedFilters?.label === 'Change Status') return
    //     if (selectedFilters === null && selectedStatus !== null) {
    //         fetchContacts()
    //     } else {
    //         const paramsName = getParams(selectedFilters?.label || '', selectedFilters?.value[0] || '');
    //         const selectedValue = Array.isArray(selectedFilters?.value)
    //             ? selectedFilters.value.join(',')
    //             : selectedFilters?.value

    //         fetchContacts({ [paramsName]: selectedValue });
    //     }
    // }, [selectedFilters, selectedStatus])

    // useEffect(() => {
    //     if (!selectedRows || contactData.length < 0) return
    //     const selectedContacts = contactData.filter((contact) => selectedRows[contact.id]);
    //     setSelectedRowsState(selectedContacts);
    // }, [selectedRows, contactData]);

    // useEffect(() => {
    //   fetchContacts()
    // }, [])

    return (
        <>
            <div className='flex justify-between items-center'>
                <SwitchTabs setTabsValue={setTabsValue} />
                {tabsValue === "opportunities" && <SwitchView />}
            </div>
            {
                tabsValue === "opportunities" ?
                    (<Card className="w-full rounded-xl shadow-sm py-[-1px]">
                        <CardContent className="p-0">
                            <TableToolbar selectedRowsData={selectedRows} type="opportunity" />
                            {opportunitiesData.length === 0 ? <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                                <p className="text-sm mt-2">No contacts found.</p>
                            </div> : <CommonTable<Opportunity> columns={opportunitiesColumns} data={opportunitiesData} />}
                        </CardContent>
                        {/* <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} /> */}
                        {/* <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} /> */}
                    </Card>) :
                    (<Card className="w-full rounded-xl shadow-sm py-[-1px]">
                        <CardContent className="p-0">
                            <TableToolbar selectedRowsData={selectedRows} type="pipeline" />
                            {pipelineData.length === 0 ? <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                                <p className="text-sm mt-2">No contacts found.</p>
                            </div> : <CommonTable<Pipeline> columns={pipelineColumns} data={pipelineData} />}
                        </CardContent>
                        {/* <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} /> */}
                        {/* <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} /> */}
                    </Card>)
            }


        </>
    )
}
