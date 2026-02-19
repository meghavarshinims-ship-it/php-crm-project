import { useState, useEffect } from 'react'
import { ChevronDown } from 'lucide-react'
import { Folder } from '../types'
import { FolderCard } from './folder-card'
import { useTranslation } from 'react-i18next'
useTranslation

export const FoldersSection = ({
  folders,
  onFolderSelect,
  isTrashEnabled,
}: {
  folders: Folder[]
  onFolderSelect?: (folder: Folder) => void
  isTrashEnabled?: boolean
}) => {

  const { t } = useTranslation();
  const [open, setOpen] = useState<boolean>(() => {
    const saved = localStorage.getItem("folders-section-open")
    return saved ? JSON.parse(saved) : true
  })

  // Save to localStorage whenever changed
  useEffect(() => {
    localStorage.setItem("folders-section-open", JSON.stringify(open))
  }, [open])

  return (
    <section className="mb-6">


      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((s) => !s)}
        className="w-full flex items-center gap-2 px-0 py-2 text-xl font-bold text-gray-800 text-left hover:text-primary transition-colors duration-200"
      >


        <span>{t("common.folders")} </span>

        {/* Arrow (directly after title, still left-aligned) */}
        <ChevronDown
          className={`h-5 w-5 text-primary transition-transform duration-300 ${open ? 'rotate-180' : 'rotate-0'
            }`}
        />
      </button>

      {/* Content */}
      {open && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">

          {folders.map((folder) => (
            <FolderCard
              key={folder.id}

              folder={folder}
              onSelect={onFolderSelect}
              isTrashEnabled={isTrashEnabled}
            />
          ))}
        </div>
      )}
    </section>
  )
}
