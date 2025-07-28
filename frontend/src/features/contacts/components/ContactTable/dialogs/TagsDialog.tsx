import { updateContactTags } from "@/api/contact"
import { SearchableSelect } from "@/components/SearchableSelect"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { useContactStore } from "@/stores/contactStore"

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    mode: string
    tagsData: { id: number, name: string }[]
}

const TagsDialog = ({ open, mode, setOpen, tagsData }: Props) => {
    const selectedContacts = useContactStore((state) => state.selectedRows)
    const tagIds = selectedContacts.flatMap(contact =>
        contact.tags.map(tag => tag.id)
    )
    const selectedTags = useContactStore((state) => state.selectedTags)
    let selectedTagsIds = selectedTags.map((tag) => tag.id)
    const addRemoveTagsFunctionality = async () => {
        try {
            const response = await updateContactTags({ ids: selectedContacts.map((contact) => contact.id), tags: requestedTagIds })
            console.log(response)
            setOpen(false)
        } catch (error) {
            console.log(error)
        }
    }

    if (mode === 'remove' && selectedTags.length > 0) {
        const index = tagIds.indexOf(selectedTags[0].id)
        if (index !== -1) {
            tagIds.splice(index, 1)
            selectedTagsIds = []
        }
    }
    const requestedTagIds = [...selectedTagsIds, ...tagIds]
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <form>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="mt-2 mb-2">{mode === 'add' ? 'Add Tags' : 'Remove Tags'}</DialogTitle>
                        <DialogDescription className=" mb-2">
                            Specified tags will be added to all selected contacts
                        </DialogDescription>
                    </DialogHeader>
                    <div>
                        <DialogDescription className="font-semibold text-md">
                            {mode === 'add' ? 'Add tags to following contacts' : 'Remove tags from following contacts'}
                        </DialogDescription>
                        <div className="mt-2">
                            <ul className="flex items-center">
                                {selectedContacts.slice(0, 4).map((contact) => (
                                    <li className="w-10 h-10 rounded-full bg-gray-300 text-gray-700 text-sm font-semibold flex justify-center items-center ring-2 ring-white -ml-2 z-40">
                                        {contact.name.charAt(0).toUpperCase()}
                                    </li>
                                ))}
                                {selectedContacts.length > 4 && (
                                    <li className="w-10 h-10 rounded-full bg-gray-300 text-gray-700 text-sm font-semibold flex justify-center items-center ring-2 ring-white -ml-2 z-40">
                                        +{selectedContacts.length - 4}
                                    </li>
                                )}
                            </ul>
                        </div>
                    </div>
                    <div className="grid gap-4 mt-6 mb-6">
                        {mode === 'remove' && (
                            <div className="flex items-start gap-2">
                                <Checkbox id="terms-2" />
                                <div className="grid gap-2">
                                    <Label htmlFor="terms-2">Remove all tags</Label>
                                    <p className="text-muted-foreground text-sm">
                                        All tags will be removed from the selected contacts
                                    </p>
                                </div>
                            </div>
                        )}
                        <div className="grid gap-3 w-full">
                            <Label htmlFor="tags-1" className="text-sm font-semibold mb-1">Tags</Label>
                            {tagsData.length > 0 && <SearchableSelect tagsData={tagsData} />}
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                        </DialogClose>
                        <Button onClick={addRemoveTagsFunctionality}>{mode === 'add' ? 'Add' : 'Remove'} Tags</Button>
                    </DialogFooter>
                </DialogContent>
            </form>
        </Dialog>
    )
}

export default TagsDialog