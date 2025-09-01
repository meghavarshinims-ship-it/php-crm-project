import { useEffect, useState } from 'react'
// import { Pipeline } from '@/types/opportunities'
import SwitchTabs from './OpportunitiesTable/SwitchTabs'
import SwitchView from './OpportunitiesTable/SwitchView'
import KanbanBoard from './OpportunitiesTable/KanbanBoard'
import { ListView } from './OpportunitiesTable/ListView'
import { getOpportunity, getPipelines } from '@/api/Opportunity'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
// import ShowAllTagsDialog from './ContactTable/dialogs/ShowAllTagsDialog'
// import DeleteConfirmDialog from './ContactTable/dialogs/DeleteConfirmDialog'
// import { getParams } from './ContactTable/TableToolbar/toolBar'
// import { transformContactData } from './ContactTable/table'

// const opportunitiesData = [
//     {
//         id: 1,
//         contact_name: "Charles",
//         email: "testq@gmail.com",
//         phone_no: null,
//         opportunity_name: "Skad",
//         opportunity_stage_id: 1,
//         opportunity_status_id: 1,
//         opportunity_value: "1.10",
//         owner_id: 1,
//         follower_id: 1,
//         business_name: "new",
//         opportunity_source: "test",
//         order: 1,
//         won_at: null,
//         lost_at: null,
//         last_status_changed_at: null,
//         last_stage_changed_at: null,
//         is_opportunity_converted: 0,
//         tags: [
//             {
//                 id: 1,
//                 name: "Education"
//             },
//             {
//                 id: 2,
//                 name: "Fashion"
//             },
//             {
//                 id: 3,
//                 name: "Health"
//             },
//             {
//                 id: 4,
//                 name: "Travel"
//             }
//         ],
//         opportunityStage: {
//             id: 1,
//             name: "stage1",
//             is_contact_stage: 0
//         },
//         opportunityStatus: {
//             id: 1,
//             status: "status1"
//         },
//         owner: {
//             id: 1,
//             username: "firstemployee12",
//             first_name: "John",
//             last_name: "Doe",
//             work_email: "firstemployee12@gmail.com",
//             personal_email: "firstemployee21@gmail.com",
//             mobile_no: "9876543210",
//             work_phone_no: "02212345678",
//             country_id: 1,
//             state_id: 12,
//             city_id: 587,
//             address: "123, Main Street, Mumbai",
//             employee_id: "EMP0001",
//             profile_picture: null,
//             date_of_birth: "1990-01-01T00:00:00.000000Z",
//             job_title: "Developer",
//             role_id: 2,
//             permissions: null,
//             salary_type: "Monthly",
//             current_pay: "50000.00",
//             salary_effective_date: "2024-06-01T00:00:00.000000Z",
//             emergency_first_name: "Jane",
//             emergency_last_name: "Doe",
//             emergency_relationship: "Spouse",
//             emergency_email: "jane.doe@gmail.com",
//             emergency_mobile_no: "9876543211",
//             is_active: true
//         },
//         follower: {
//             id: 1,
//             username: "firstemployee12",
//             first_name: "John",
//             last_name: "Doe",
//             work_email: "firstemployee12@gmail.com",
//             personal_email: "firstemployee21@gmail.com",
//             mobile_no: "9876543210",
//             work_phone_no: "02212345678",
//             country_id: 1,
//             state_id: 12,
//             city_id: 587,
//             address: "123, Main Street, Mumbai",
//             employee_id: "EMP0001",
//             profile_picture: null,
//             date_of_birth: "1990-01-01T00:00:00.000000Z",
//             job_title: "Developer",
//             role_id: 2,
//             permissions: null,
//             salary_type: "Monthly",
//             current_pay: "50000.00",
//             salary_effective_date: "2024-06-01T00:00:00.000000Z",
//             emergency_first_name: "Jane",
//             emergency_last_name: "Doe",
//             emergency_relationship: "Spouse",
//             emergency_email: "jane.doe@gmail.com",
//             emergency_mobile_no: "9876543211",
//             is_active: true
//         }
//     },
//     {
//         id: 1,
//         contact_name: "Charles",
//         email: "testq@gmail.com",
//         phone_no: null,
//         opportunity_name: "Skad",
//         opportunity_stage_id: 1,
//         opportunity_status_id: 1,
//         opportunity_value: "1.10",
//         owner_id: 1,
//         follower_id: 1,
//         business_name: "new",
//         opportunity_source: "test",
//         order: 1,
//         won_at: null,
//         lost_at: null,
//         last_status_changed_at: null,
//         last_stage_changed_at: null,
//         is_opportunity_converted: 0,
//         tags: [
//             {
//                 id: 1,
//                 name: "Education"
//             }
//         ],
//         opportunityStage: {
//             id: 1,
//             name: "stage1",
//             is_contact_stage: 0
//         },
//         opportunityStatus: {
//             id: 1,
//             status: "status1"
//         },
//         owner: {
//             id: 1,
//             username: "firstemployee12",
//             first_name: "John",
//             last_name: "Doe",
//             work_email: "firstemployee12@gmail.com",
//             personal_email: "firstemployee21@gmail.com",
//             mobile_no: "9876543210",
//             work_phone_no: "02212345678",
//             country_id: 1,
//             state_id: 12,
//             city_id: 587,
//             address: "123, Main Street, Mumbai",
//             employee_id: "EMP0001",
//             profile_picture: null,
//             date_of_birth: "1990-01-01T00:00:00.000000Z",
//             job_title: "Developer",
//             role_id: 2,
//             permissions: null,
//             salary_type: "Monthly",
//             current_pay: "50000.00",
//             salary_effective_date: "2024-06-01T00:00:00.000000Z",
//             emergency_first_name: "Jane",
//             emergency_last_name: "Doe",
//             emergency_relationship: "Spouse",
//             emergency_email: "jane.doe@gmail.com",
//             emergency_mobile_no: "9876543211",
//             is_active: true
//         },
//         follower: {
//             id: 1,
//             username: "firstemployee12",
//             first_name: "John",
//             last_name: "Doe",
//             work_email: "firstemployee12@gmail.com",
//             personal_email: "firstemployee21@gmail.com",
//             mobile_no: "9876543210",
//             work_phone_no: "02212345678",
//             country_id: 1,
//             state_id: 12,
//             city_id: 587,
//             address: "123, Main Street, Mumbai",
//             employee_id: "EMP0001",
//             profile_picture: null,
//             date_of_birth: "1990-01-01T00:00:00.000000Z",
//             job_title: "Developer",
//             role_id: 2,
//             permissions: null,
//             salary_type: "Monthly",
//             current_pay: "50000.00",
//             salary_effective_date: "2024-06-01T00:00:00.000000Z",
//             emergency_first_name: "Jane",
//             emergency_last_name: "Doe",
//             emergency_relationship: "Spouse",
//             emergency_email: "jane.doe@gmail.com",
//             emergency_mobile_no: "9876543211",
//             is_active: true
//         }
//     }
// ]

// const pipelineData: Pipeline[] = [
//     {
//         id: 1,
//         name: "pipeline1",
//         profile_picture: ''
//     }
// ]


export default function OpportunitiesTable() {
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
    const [tabsValue, setTabsValue] = useState("opportunities")
    const [viewValue, setViewValue] = useState("list")
    // const [opportunitiesData, setOpportunitiesData] = useState([]);
    const opportunitiesData = useOpportunitiesStore((state) => state.opportunities)
    const setOpportunitiesData = useOpportunitiesStore((state) => state.setOpportunities)
    const [pipelineData, setPipelineData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [opps, pipes] = await Promise.all([
                    getOpportunity({}),
                    getPipelines()
                ]);
                setOpportunitiesData(opps);
                setPipelineData(pipes);

            } catch (err) {
                setError("Failed to fetch data.");
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);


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
                <SwitchTabs setTabsValue={setTabsValue} setViewValue={setViewValue} />
                {tabsValue === "opportunities" && <SwitchView setViewValue={setViewValue} />}
            </div>
            {/* {
                viewValue === "list" ? (
                    <ListView tabsValue={tabsValue} opportunitiesData={opportunitiesData} pipelineData={pipelineData} />
                ) : (
                    <KanbanBoard type={viewValue} data={tabsValue === "opportunities" ? opportunitiesData : pipelineData} />
                )
            } */}
            {loading ? (
                <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                    <p className="mt-2 text-gray-600 text-sm">Loading...</p>
                </div>
            ) : error ? (
                <p className="text-center text-red-500 mt-8">{error}</p>
            ) : viewValue === "list" ? (
                <ListView
                    tabsValue={tabsValue}
                    opportunitiesData={opportunitiesData}
                    pipelineData={pipelineData}
                />
            ) : (
                <KanbanBoard
                    type={viewValue}
                    data={tabsValue === "opportunities" ? opportunitiesData : pipelineData}
                    opportunitiesData={opportunitiesData}
                />
            )}


        </>
    )
}
