import { useState } from 'react'
import { FormattedContact, RawContact } from '@/types/contact'
import { toast } from 'sonner'
import clearSvg from '@/assets/clearFilter.svg'
import { updateContactTags, getContacts } from '@/api/contact'
import { useContactStore } from '@/stores/contactStore'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { SearchableSelect } from '@/components/SearchableSelect'
import { transformContactData } from '../table'

type Props = {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  mode: string
  tagsData: { id: number; name: string }[]
}

const TagsDialog = ({ open, mode, setOpen, tagsData }: Props) => {
  const [checkRemoveAllTag, setCheckRemoveAllTag] = useState(false)
  const selectedContacts = useContactStore((state) => state.selectedRows)
  const selectedTags = useContactStore((state) => state.selectedTags)
  const [loading, setLoading] = useState(false)
  const setIsAnyThingChangedInContactDetails = useContactStore(
    (state) => state.setIsAnyThingChangedInContactDetails
  )
  const isAnyThingChangedInContactDetails = useContactStore(
    (state) => state.isAnyThingChangedInContactDetails
  )

  const addRemoveTagsFunctionality = async () => {
    setLoading(true)

    // Build payload with contact ID and updated tag IDs
    const payloadData = selectedContacts.map((contact) => {
      let updatedTagIds: number[] = contact.tags?.map((tag) => tag.id) || []

      // Remove specific tag if in remove mode
      if (mode === 'remove' && selectedTags.length > 0) {
        const removeTagId = selectedTags[0]?.id
        updatedTagIds = updatedTagIds.filter((id) => id !== removeTagId)
      }

      // Remove all tags if checkbox is checked
      if (mode === 'remove' && checkRemoveAllTag) {
        updatedTagIds = []
      }

      // Add selected tags in add mode
      if (mode === 'add' && selectedTags.length > 0) {
        const selectedTagsIds = selectedTags.map((tag) => tag.id)
        updatedTagIds = Array.from(
          new Set([...updatedTagIds, ...selectedTagsIds])
        )
      }
      return {
        id: contact.id,
        tags: updatedTagIds,
      }
    })

    const url =
      mode === 'remove' && checkRemoveAllTag
        ? 'remove-contacts-tags'
        : 'contacts-tags'
    const request =
      mode === 'remove' && checkRemoveAllTag
        ? { ids: selectedContacts.map((c) => c.id) }
        : { data: payloadData }

    try {
      await updateContactTags(request, url)
      const refreshed = await getContacts()
      const data: FormattedContact[] = transformContactData(
        refreshed as unknown as RawContact[]
      )
      useContactStore.getState().setContacts(data)
      toast.success(
        `Tags successfully ${mode === 'add' ? 'added to' : 'removed from'} selected contacts`,
        { duration: 3000 }
      )
      setOpen(false)
      setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
    } catch (error) {
      toast.error('Failed to update tags. Please try again.', {
        duration: 3000,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <form onSubmit={(e) => e.preventDefault()}>
        <DialogContent className='sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden'>
          <DialogClose asChild>
            <Button
              onClick={() => setOpen(false)}
              className='ring-offset-background absolute top-2 right-2 rounded-sm transition-opacity hover:opacity-100 focus:outline-none'
              aria-label='Close'
              variant='ghost'
            >
              <img src={clearSvg} alt='' className='h-4 w-4' />
            </Button>
          </DialogClose>
          <DialogHeader>
            <DialogTitle className='mt-2 mb-2'>
              {mode === 'add' ? 'Add Tags' : 'Remove Tags'}
            </DialogTitle>
            <DialogDescription className='mb-2'>
              Specified tags will be{' '}
              {mode === 'add' ? 'added to' : 'removed from'} all selected
              contacts.
            </DialogDescription>
          </DialogHeader>
          {loading ? (
            <div className='py-6 text-center'>
              <div className='mx-auto h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900'></div>
              <p className='mt-2 text-sm text-gray-600'>
                Loading contact data...
              </p>
            </div>
          ) : (
            <>
              <div>
                <DialogDescription className='text-md font-semibold'>
                  {mode === 'add'
                    ? 'Add tags to the following contacts'
                    : 'Remove tags from the following contacts'}
                </DialogDescription>
                <ul className='mt-2 flex items-center'>
                  {selectedContacts.slice(0, 4).map((contact) => (
                    <li
                      key={contact.id}
                      className='z-40 -ml-2 flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-700 ring-2 ring-white'
                    >
                      {contact.name?.charAt(0)?.toUpperCase() ?? '?'}
                    </li>
                  ))}
                  {selectedContacts.length > 4 && (
                    <li
                      key='more-contacts'
                      className='z-40 -ml-2 flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-700 ring-2 ring-white'
                    >
                      +{selectedContacts.length - 4}
                    </li>
                  )}
                </ul>
              </div>

              <div className='mt-6 mb-6 grid gap-4'>
                {mode === 'remove' && (
                  <div className='flex items-start gap-2'>
                    <Checkbox
                      id='remove-all'
                      checked={checkRemoveAllTag}
                      onCheckedChange={(checked) =>
                        setCheckRemoveAllTag(!!checked)
                      }
                      className='data-[state=checked]:border-[var(--crm-btn-color)] data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)]'
                    />
                    <div className='grid gap-2'>
                      <Label htmlFor='remove-all'>Remove all tags</Label>
                      <p className='text-muted-foreground text-sm'>
                        All tags will be removed from the selected contacts
                      </p>
                    </div>
                  </div>
                )}

                <div className='grid w-full gap-3'>
                  <Label
                    htmlFor='tags-1'
                    className='mb-1 text-sm font-semibold'
                  >
                    Tags
                  </Label>
                  <SearchableSelect tagsData={tagsData} />
                </div>
              </div>

              <DialogFooter>
                <DialogClose asChild>
                  <Button variant='outline' onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  onClick={addRemoveTagsFunctionality}
                  className='bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]'
                >
                  {mode === 'add' ? 'Add' : 'Remove'} Tags
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </form>
    </Dialog>
  )
}

export default TagsDialog
