import { Loader2, HardDrive } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { STORAGE_PROVIDERS } from '../types'
import { useTranslation } from "react-i18next"
import clsx from 'clsx'

type Props = {
  loading: boolean
  value: string
  handleChange: (value: STORAGE_PROVIDERS) => void
  currentProvider?: STORAGE_PROVIDERS
}

export default function StorageToggle({ loading, value, handleChange, currentProvider }: Props) {
  const { t } = useTranslation();

  const isActive = (provider: STORAGE_PROVIDERS) => currentProvider === provider;

  return (
    <div className="inline-flex items-center gap-2 bg-gray-100 p-1.5 rounded-xl shadow-sm border border-gray-200/80">
      <ToggleGroup
        type='single'
        value={value}
        onValueChange={handleChange}
        disabled={loading}
        className="gap-3"
      >
        {/* FilesEntry */}
        <ToggleGroupItem
          value={STORAGE_PROVIDERS.FILESENTRY}
          aria-label='FilesEntry'
          className={clsx(
            'relative flex items-center gap-2 px-4 py-2.5 !rounded-lg text-[13px] sm:text-sm font-semibold transition-all duration-300 ease-out',
            'hover:scale-[1.02] active:scale-[0.98]',
            isActive(STORAGE_PROVIDERS.FILESENTRY)
              ? 'bg-gradient-to-br from-primary to-primary/90 !text-white shadow-md hover:shadow-lg [&>*]:!text-white'
              : 'bg-white text-gray-700 hover:bg-white hover:shadow-sm'
          )}
        >
          <HardDrive className={clsx(
            'h-4 w-4 transition-transform duration-300',
            isActive(STORAGE_PROVIDERS.FILESENTRY) && 'scale-110'
          )} />
          <span>{t("assets.filesentry")}</span>
        </ToggleGroupItem>

        {/* Google Drive */}
        <ToggleGroupItem
          value={STORAGE_PROVIDERS.GOOGLE_DRIVE}
          aria-label='Google Drive'
          className={clsx(
            'relative flex items-center gap-2 px-4 py-2.5 !rounded-lg text-[13px] sm:text-sm font-semibold transition-all duration-300 ease-out',
            'hover:scale-[1.02] active:scale-[0.98]',
            isActive(STORAGE_PROVIDERS.GOOGLE_DRIVE)
              ? 'bg-gradient-to-br from-primary to-primary/90 !text-white shadow-md hover:shadow-lg [&>*]:!text-white'
              : 'bg-white text-gray-700 hover:bg-white hover:shadow-sm'
          )}
        >
          {loading && value === STORAGE_PROVIDERS.GOOGLE_DRIVE ? (
            <Loader2 className='h-4 w-4 animate-spin' />
          ) : (
            <svg
              className={clsx(
                'h-4 w-4 transition-transform duration-300',
                isActive(STORAGE_PROVIDERS.GOOGLE_DRIVE) && 'scale-110'
              )}
              viewBox="0 -20 457.33333 457"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="15"
            >
              <path d="m158.933594 256.167969h286.265625v21.332031h-286.265625zm0 0"></path>
              <path d="m375.601562 416.167969h-293.867187l-81.734375-149.335938 146.535156-266.664062h164.265625l146.53125 266.664062zm-281.066406-21.335938h268.398438l70.132812-128-134.933594-245.332031h-138.933593l-134.933594 245.332031zm0 0"></path>
              <path d="m78.542969 400.703125 135.996093-265.757813 18.992188 9.714844-135.996094 265.761719zm0 0"></path>
              <path d="m143.792969 15.859375 18.691406-10.277344 140.769531 256.054688-18.695312 10.277343zm0 0"></path>
            </svg>
          )}
          <span>{t("assets.google_drive")}</span>
        </ToggleGroupItem>

        {/* Dropbox */}
        <ToggleGroupItem
          value={STORAGE_PROVIDERS.DROPBOX}
          aria-label='Dropbox'
          className={clsx(
            'relative flex items-center gap-2 px-4 py-2.5 !rounded-lg text-[13px] sm:text-sm font-semibold transition-all duration-300 ease-out',
            'hover:scale-[1.02] active:scale-[0.98]',
            isActive(STORAGE_PROVIDERS.DROPBOX)
              ? 'bg-gradient-to-br from-primary to-primary/90 !text-white shadow-md hover:shadow-lg [&>*]:!text-white'
              : 'bg-white text-gray-700 hover:bg-white hover:shadow-sm'
          )}
        >
          {loading && value === STORAGE_PROVIDERS.DROPBOX ? (
            <Loader2 className='h-4 w-4 animate-spin' />
          ) : (
            <svg
              className={clsx(
                'h-4 w-4 transition-transform duration-300',
                isActive(STORAGE_PROVIDERS.DROPBOX) && 'scale-110'
              )}
              viewBox="0 0 24 24"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="0.5"
            >
              <path d="M6 1.5l-6 4.5 6 4.5 6-4.5-6-4.5zm6 13.5l-6 4.5-6-4.5 6-4.5 6 4.5zm-6 6l6-4.5 6 4.5-6 4.5-6-4.5zm12-18l-6 4.5 6 4.5 6-4.5-6-4.5zm0 9l-6 4.5 6 4.5 6-4.5-6-4.5z" />
            </svg>
          )}
          <span>{t("assets.dropbox", "Dropbox")}</span>
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}
