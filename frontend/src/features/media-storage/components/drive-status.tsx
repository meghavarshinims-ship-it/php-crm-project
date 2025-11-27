import { Loader2 } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { STORAGE_PROVIDERS } from '../types'

type Props = {
  loading: boolean
  value: string
  handleChange: (value: STORAGE_PROVIDERS) => void
}

export default function StorageToggle({ loading, value, handleChange }: Props) {
  return (
    <ToggleGroup
      type='single'
      value={value}
      onValueChange={handleChange}
      disabled={loading} // disable while loading
    >
      <ToggleGroupItem
        value={STORAGE_PROVIDERS.FILESENTRY}
        aria-label='FilesEntry'
        className='text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground flex items-center gap-2 px-4 py-2 transition shadow-md'
      >
        FilesEntry
      </ToggleGroupItem>

      <ToggleGroupItem
        value={STORAGE_PROVIDERS.GOOGLE_DRIVE}
        aria-label='Google Drive'
        className='data-[state=on]:bg-primary data-[state=on]:text-primary-foreground flex items-center gap-2 px-4 py-2 transition shadow-md bg-muted'
      >
        {loading && value === STORAGE_PROVIDERS.GOOGLE_DRIVE ? (
          <Loader2 className='h-4 w-4 animate-spin' />
        ) : null}
        Google Drive
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
