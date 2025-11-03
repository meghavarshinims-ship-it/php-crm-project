import { Folder } from '../types'
import { FolderCard } from './folder-card'

export const FoldersSection = ({
  folders,
  onFolderSelect,
  isTrashEnabled,
}: {
  folders: Folder[]
  onFolderSelect?: (folder: Folder) => void
  isTrashEnabled?: boolean
}) => (
  <section>
    <h2 className='mb-4 text-lg font-semibold'>Folders</h2>
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'>
      {folders.map((folder) => (
        <FolderCard
          key={folder.id}
          folder={folder}
          onSelect={onFolderSelect}
          isTrashEnabled={isTrashEnabled}
        />
      ))}
    </div>
  </section>
)
