import { Loader2 } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

type Props = {
  loading: boolean
  value: string
  handleChange: (value: string) => void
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
        value='filesentry'
        aria-label='FilesEntry'
        className='flex items-center gap-2'
      >
        {loading && value === 'filesentry' ? (
          <Loader2 className='h-4 w-4 animate-spin' />
        ) : null}
        FilesEntry
      </ToggleGroupItem>

      <ToggleGroupItem
        value='GOOGLE_DRIVE'
        aria-label='Google Drive'
        className='flex items-center gap-2'
      >
        {loading && value === 'GOOGLE_DRIVE' ? (
          <Loader2 className='h-4 w-4 animate-spin' />
        ) : null}
        Google Drive
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
