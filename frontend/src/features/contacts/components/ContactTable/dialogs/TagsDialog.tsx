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
import { useTranslation } from 'react-i18next'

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
  const setSelectedTags = useContactStore((state) => state.setSelectedTags)
  const [loading, setLoading] = useState(false)
  const setTag = useContactStore((state) => state.setTag)
  const setIsAnyThingChangedInContactDetails = useContactStore(
    (state) => state.setIsAnyThingChangedInContactDetails
  )
  const isAnyThingChangedInContactDetails = useContactStore(
    (state) => state.isAnyThingChangedInContactDetails
  )
  const { t, i18n } = useTranslation();
  const filteredTagsData =
    mode === 'remove'
      ? (() => {
        const allTags = selectedContacts.flatMap((contact) => contact.tags || [])
        const uniqueTags = Array.from(
          new Map(allTags.map((tag) => [tag.id, tag])).values()
        )
        return uniqueTags.length > 0 ? uniqueTags : []
      })()
      : tagsData

  const addRemoveTagsFunctionality = async () => {
    setLoading(true)

    // Build payload with contact ID and updated tag IDs
    let payloadData = selectedContacts.map((contact) => {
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
        updatedTagIds = Array.from(new Set([...updatedTagIds, ...selectedTagsIds]))
      }

      return {
        id: contact.id,
        tags: updatedTagIds,
      }
    })

    // ✅ Filter out contacts that end up with no tags
    if (mode === 'remove' && !checkRemoveAllTag) {
      payloadData = payloadData.filter((contact) => contact.tags.length > 0)
    }

    // ✅ Determine URL & Request based on logic
    let url = 'contacts-tags'
    let request: any = { data: payloadData }

    if (mode === 'remove') {
      if (checkRemoveAllTag) {
        // Case 1: Remove all tags for all contacts
        url = 'remove-contacts-tags'
        request = { ids: selectedContacts.map((c) => c.id) }
      } else {
        // Case 2: Determine whether to use remove-contacts-tags or contacts-tags
        const contactsWithSingleTag = selectedContacts.filter(
          (contact) => (contact.tags?.length || 0) === 1
        )

        // If all selected contacts originally had one tag and we remove it → remove all
        if (
          contactsWithSingleTag.length === selectedContacts.length &&
          selectedTags.length === 1
        ) {
          url = 'remove-contacts-tags'
          request = { ids: contactsWithSingleTag.map((c) => c.id) }
        } else {
          // Partial removal (some still have tags left)
          url = 'contacts-tags'
          request = { data: payloadData }
        }
      }
    }

    try {
      // ✅ Avoid sending empty data
      if (
        (url === 'contacts-tags' && (!request.data || request.data.length === 0)) ||
        (url === 'remove-contacts-tags' && (!request.ids || request.ids.length === 0))
      ) {
        toast.error(t('contact.tags_update_no_tags'), { duration: 3000 })
        setLoading(false)
        return
      }

      await updateContactTags(request, url)

      const refreshed = await getContacts({ lang: i18n.language })
      const data: FormattedContact[] = transformContactData(
        refreshed.data as unknown as RawContact[]
      )
      useContactStore.getState().setContacts(data)

      const successMessage =
        mode === 'add'
          ? t('contact.tags_update_success_add')
          : t('contact.tags_update_success_remove')

      toast.success(successMessage, { duration: 3000 })

      setOpen(false)
      setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
    } catch (error) {
      toast.error(t('contact.tags_update_failed'), { duration: 3000 })
    } finally {
      setLoading(false)
    }
  }



  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <form onSubmit={(e) => e.preventDefault()}>
        <DialogContent className='sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden bg-white px-4 sm:px-6'>
          <DialogClose asChild>
            <Button
              onClick={() => {
                setTag({ name: '' })
                setSelectedTags([])
                setOpen(false)
              }}
              className='ring-offset-background absolute top-2 right-2 rounded-sm transition-opacity hover:opacity-100 focus:outline-none'
              aria-label='Close'
              variant='ghost'
            >
              <img src={clearSvg} alt='' className='h-4 w-4' />
            </Button>
          </DialogClose>

          <DialogHeader className='text-left'>
            <DialogTitle className='mt-2 mb-2'>
              {t(`contact.tags_dialog.title.${mode}`)}
            </DialogTitle>
            {mode !== 'remove' && filteredTagsData.length !== 0 && <DialogDescription className='mb-2'>
              {t(`contact.tags_dialog.description.${mode}`)}
            </DialogDescription>}
          </DialogHeader>

          {loading ? (
            <div className='py-6 text-center'>
              <div className='mx-auto h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900'></div>
              <p className='mt-2 text-sm text-gray-600'>{t('contact.tags_dialog.loading')}</p>
            </div>
          ) : (
            <>
              {mode === 'remove' && filteredTagsData.length === 0 ? (
                <p className='text-md text-gray-500 italic w-full text-center'>{t('contact.tags_dialog.no_tags')}</p>
              ) : (
                <>
                  <div>
                    <DialogDescription className='text-md font-semibold'>
                      {t(`contact.tags_dialog.contacts_description.${mode}`)}
                    </DialogDescription>
                    <ul className='mt-2 flex items-center'>
                      {selectedContacts.slice(0, 4).map((contact) => (
                        <li
                          key={contact.id}
                          className='z-40 flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-700 ring-2 ring-white'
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

                  <div className='my-4 grid gap-4'>
                    {mode === 'remove' && (
                      <div className='flex items-start gap-2'>
                        <Checkbox
                          id='remove-all'
                          checked={checkRemoveAllTag}
                          onCheckedChange={(checked) => setCheckRemoveAllTag(!!checked)}
                          className='data-[state=checked]:border-[var(--crm-btn-color)] data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)]'
                        />
                        <div className='grid gap-2'>
                          <Label htmlFor='remove-all'>{t('contact.tags_dialog.remove_all_label')}</Label>
                          <p className='text-muted-foreground text-sm'>
                            {t('contact.tags_dialog.remove_all_description')}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className='grid w-full'>
                      <Label htmlFor='tags-1' className='mb-1 text-sm font-semibold'>
                        {t('contact.tags_dialog.tags_label')}
                      </Label>
                      <SearchableSelect tagsData={filteredTagsData} mode={mode} />
                    </div>
                  </div>

                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant='outline' onClick={() => {
                        setTag({ name: '' })
                        setSelectedTags([])
                        setOpen(false)
                        }}>
                        {t('contact.tags_dialog.cancel')}
                      </Button>
                    </DialogClose>
                    <Button
                      onClick={addRemoveTagsFunctionality}
                      className='bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]'
                      disabled={mode === 'remove' && !checkRemoveAllTag && filteredTagsData.length === 0}
                    >
                      {t(`contact.tags_dialog.button.${mode}`)}
                    </Button>
                  </DialogFooter>
                </>
              )}
            </>
          )}
        </DialogContent>
      </form>
    </Dialog>
  )
}


export default TagsDialog
