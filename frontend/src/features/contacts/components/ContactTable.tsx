import { useEffect, useState } from 'react'
import { Contact } from '@/components/common-table/types/tableTypes'
import { getContactColumns } from '@/components/common-table/columns/contactColumns'
import { CommonTable } from '@/components/common-table/CommonTable'
// import { data as contactData } from './constants/contactDetails'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ContactTable/TableToolbar'
import ShowAllTagsDialog from './ContactTable/dialogs/ShowAllTagsDialog'
import DeleteConfirmDialog from './ContactTable/dialogs/DeleteConfirmDialog'
import { useNavigate, useParams } from '@tanstack/react-router'
import { getContacts } from '@/api/contact'

type RawContact = {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    phone_no?: string;
    home_phone_no?: string;
    office_no?: string;
    tags?: string[];
    priority?: string;
    financial_fit?: number;
    realtorInfo?: {
        first_name: string;
        last_name: string;
    };
};

type TransformedContact = {
    id: number;
    name: string;
    email: string;
    phone: string;
    tags: string[];
    agent: {
        name: string;
        avatar: string;
    };
    date: string;
    privateProfile: boolean;
    status: string;
}

function capitalize(str: string): string {
    return str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";
}

function formatPhoneNumber(phone: string | undefined): string {
    if (!phone) return "N/A";
    // Simple formatting, you can customize it further
    return phone.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");
}

function formatDate(date: Date): string {
    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
    });
}

function getStatusFromFinancialFit(fit: number | undefined): string {
    switch (fit) {
        case 1:
            return "High";
        case 2:
            return "Medium";
        case 3:
            return "Low";
        default:
            return "Unknown";
    }
}

function transformContactData(rawData: RawContact[]): TransformedContact[] {
    return rawData.map((raw, index) => ({
        id: raw.id ?? index + 1,
        name: `${capitalize(raw.first_name || "Unknown")} ${capitalize(raw.last_name || "")}`,
        email: raw.email ?? "no-email@example.com",
        phone: formatPhoneNumber(raw.phone_no || raw.home_phone_no || raw.office_no || ""),
        tags: raw.tags && raw.tags.length > 0 ? raw.tags : ["Real Estate", "Client", "Premium"],
        agent: {
            name: raw.realtorInfo
                ? `${capitalize(raw.realtorInfo.first_name)} ${capitalize(raw.realtorInfo.last_name)}`
                : "N/A",
            avatar: `https://i.pravatar.cc/40?u=${raw.id ?? index}`,
        },
        date: formatDate(new Date()),
        privateProfile: raw.priority !== "PROTECT",
        status: getStatusFromFinancialFit(raw.financial_fit),
    }));
}





export default function ContactTable() {
    const [contactData, setContactData] = useState<TransformedContact[]>([])
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    const [openShowAllTags, setOpenShowAllTags] = useState(false)
    const [tagsData, setTagsData] = useState<string[]>([])
    const [openDelete, setOpenDelete] = useState(false)
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })

    const allSelected = contactData.length > 0 && contactData.every(d => selectedRows[d.id])

    const toggleSelectAll = () => {
        const newState = allSelected
            ? {}
            : Object.fromEntries(contactData.map(d => [d.id, true])) as Record<number, boolean>
        setSelectedRows(newState)
    }

    const toggleRow = (row: Contact) => {
        setSelectedRows((prev) => {
            const newRows = { ...prev }
            if (newRows[row.id]) delete newRows[row.id]
            else newRows[row.id] = true
            return newRows
        })
    }

    const columns = getContactColumns({ selectedRows, toggleRow, toggleSelectAll, allSelected, setOpenShowAllTags, setTagsData, setOpenDelete, navigate: (path: string) => navigate({ to: path }), identifier })

    useEffect(() => {
        const fetchContacts = async () => {
            try {
                const response = await getContacts()
                if (Array.isArray(response)) {
                    // If response is a correct RawContact[]
                    const data: TransformedContact[] = transformContactData(response as unknown as RawContact[]);

                    setContactData(data)
                }
            } catch (error) {
                // console.log('Error fetching contacts:', error)
            }
        }
        fetchContacts()
    }, [])


    return (
        <Card className="w-full rounded-xl shadow-sm py-[-1px]">
            <CardContent className="p-0">
                <TableToolbar selectedRowsData={selectedRows} />
                {contactData.length === 0 ? <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                    <p className="text-sm mt-2">No contacts found.</p>
                </div> : <CommonTable<Contact> columns={columns} data={contactData} />}
            </CardContent>
            <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} />
            <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} />
        </Card>
    )
}
