import { Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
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
        disabled // permanently disable FilesEntry
        className='text-muted-foreground flex cursor-not-allowed items-center gap-2 px-4 py-2'
      >
        <span>FilesEntry</span>
        <Badge variant='secondary' className='px-1.5 py-0.5 text-[10px]'>
          Coming soon
        </Badge>
      </ToggleGroupItem>

      <ToggleGroupItem
        value='GOOGLE_DRIVE'
        aria-label='Google Drive'
        className='flex items-center gap-2 px-4 py-2'
      >
        {loading && value === 'GOOGLE_DRIVE' ? (
          <Loader2 className='h-4 w-4 animate-spin' />
        ) : null}
        Google Drive
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
