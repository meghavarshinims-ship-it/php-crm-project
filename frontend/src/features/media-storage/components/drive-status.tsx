import { Loader2 } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { STORAGE_PROVIDERS } from '../types'
import { useTranslation } from "react-i18next"


type Props = {
  loading: boolean
  value: string
  handleChange: (value: STORAGE_PROVIDERS) => void
}

export default function StorageToggle({ loading, value, handleChange }: Props) {
  const { t } = useTranslation();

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
        className='text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground flex items-center gap-2 px-4 py-2 transition shadow-md text-[13px] sm:text-sm'
      >
        {t("assets.filesentry")}
      </ToggleGroupItem>

      <ToggleGroupItem
        value={STORAGE_PROVIDERS.GOOGLE_DRIVE}
        aria-label='Google Drive'
        className='data-[state=on]:bg-primary data-[state=on]:text-primary-foreground flex items-center gap-2 px-4 py-2 transition shadow-md bg-muted text-[13px] sm:text-sm'
      >
        {loading && value === STORAGE_PROVIDERS.GOOGLE_DRIVE ? (
          <Loader2 className='h-4 w-4 animate-spin' />
        ) : null}
        {t("assets.google_drive")}
      </ToggleGroupItem>

      {/*<ToggleGroupItem
        value={STORAGE_PROVIDERS.DROPBOX}
        aria-label='Dropbox'
        className='data-[state=on]:bg-primary data-[state=on]:text-primary-foreground flex items-center gap-2 px-4 py-2 transition shadow-md bg-muted text-[13px] sm:text-sm'
      >
        {loading && value === STORAGE_PROVIDERS.DROPBOX ? (
          <Loader2 className='h-4 w-4 animate-spin' />
        ) : null}
        {t("assets.dropbox", "Dropbox")}
      </ToggleGroupItem>*/}
    </ToggleGroup>
  )
}
