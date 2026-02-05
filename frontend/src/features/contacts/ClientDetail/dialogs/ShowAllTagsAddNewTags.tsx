import { createTag, getContactById, getContacts, getTags, updateContactTags } from "@/api/contact"
import { SearchableSelect } from "@/components/SearchableSelect"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { useContactStore } from "@/stores/contactStore"
import { FormattedContact, RawContact } from "@/types/contact"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { useParams } from "@tanstack/react-router"
import { transformContactData } from "../../components/ContactTable/table"
import { useTranslation } from "react-i18next"

type Props = {
    open: boolean,
    setOpen: React.Dispatch<React.SetStateAction<boolean>>,
    tagsData: { id: number, name: string }[]
}

const ShowAllTagsAddNewTags = ({ open, setOpen, tagsData }: Props) => {
    const colorClasses = [
        'bg-[#F5F8FF] text-[var(--crm-btn-color)]',
        'bg-[#FAFAFF] text-[#5925DC]',
        'bg-[#FFFAF5] text-[#C4320A]',
    ]
    const [allTags, setAllTags] = useState<{ id: number, name: string }[]>([])
    const selectedContacts = useContactStore((state) => state.selectedRows)
    const setSelectedRowsState = useContactStore((state) => state.setSelectedRows)
    const selectedTags = useContactStore((state) => state.selectedTags)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    const tag = useContactStore((state) => state.tag)
    // const { id }: any = useSearch({ from: '/$identifier/_authenticated/contacts/clientDetail' })
    const { id }: any = useParams({ from: "/$identifier/_authenticated/contacts/edit/$id" })
    const [tags, setTags] = useState<{ id: number, name: string }[]>([])
    const { t, i18n } = useTranslation()

    const fetchAllTags = async () => {
        try {
            const response = await getTags()
            setAllTags(response)
        } catch (error) {
            console.log(error)
        }
    }
    const fetchContactsById = async () => {
        const response = await getContactById(id, i18n.language)
        const data: FormattedContact[] = transformContactData([response] as unknown as RawContact[]);
        setSelectedRowsState(data)
        setTags(data[0].tags) // set tags to data[0].tags
    }
    useEffect(() => {
        fetchAllTags()
        setTags(tagsData)
    }, [])

    useEffect(() => {
        fetchAllTags()
        const name = selectedTags.map((tag) => tag.name).join('')
        if (tags.find((tag) => tag.name !== name)) {
            fetchContactsById()
        }
    }, [isAnyThingChangedInContactDetails])

    useEffect(() => {
        const createTagReq = async (tag: { name: string }) => {
            try {
                if (tag.name !== '') {
                    const response = await createTag(tag.name)
                    setAllTags([...allTags, { id: response.id, name: response.name }])
                    toast.success(t('contact.created_tag'), { duration: 3000 })
                }
            } catch (error) {
                toast.error(t('contact.tag_create_failed'), { duration: 3000 })
            }
        }
        createTagReq(tag)
    }, [tag, allTags, t])

    const handleAddTag = async () => {

        // Build payload with contact ID and updated tag IDs
        const payloadData = selectedContacts.map((contact) => {
            let updatedTagIds: number[] = contact.tags?.map(tag => tag.id) || []

            if (selectedTags.length > 0) {
                const selectedTagsIds = selectedTags.map(tag => tag.id)
                updatedTagIds = Array.from(new Set([...updatedTagIds, ...selectedTagsIds]))
            }
            return {
                id: contact.id,
                tags: updatedTagIds
            }
        })

        const request = { data: payloadData }

        try {
            await updateContactTags(request, 'contacts-tags')
            const refreshed = await getContacts({ lang: i18n.language })
            const data: FormattedContact[] = transformContactData(refreshed as unknown as RawContact[]);
            useContactStore.getState().setContacts(data)
            toast.success(t('contact.tags_update_success_add'), { duration: 3000 })
            setOpen(false)
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
        } catch (error) {
            toast.error(t('contact.tags_update_failed'), { duration: 3000 })
        }
    }
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[425px] bg-white">
                <DialogHeader>
                    <DialogTitle>{t('common.tags')}</DialogTitle>
                    <DialogDescription>
                        {tags.length > 0 && t('contact.all_tags_listed_below')}
                    </DialogDescription>
                </DialogHeader>
                <div className="flex items-center flex-wrap gap-2 sm:gap-3 max-h-[250px] min-h-[80px] overflow-y-auto">
                    {tags.map((tag, i) => (
                        <span
                            key={i}
                            className={`inline-flex items-center text-md rounded-md ${colorClasses[i % 3]} px-[15px]`}
                        >
                            <span className="pr-1 text-lg scale-[1.2]">•</span>
                            <span className="font-semibold text-xs">{tag.name}</span>
                        </span>
                    ))}
                    {tags.length === 0 && <p className="text-muted-foreground text-lg text-center w-full">{t('contact.no_tags_found')}</p>}
                </div>
                <div className="flex justify-center gap-2 mt-4">
                    <SearchableSelect tagsData={allTags} />
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">{t('common.cancel')}</Button>
                    </DialogClose>
                    <Button onClick={() => {
                        handleAddTag()
                        setOpen(false)
                    }} className="bg-[var(--crm-btn-color)]">{t('common.save')}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default ShowAllTagsAddNewTags