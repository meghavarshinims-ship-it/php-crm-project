import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state'
import { User } from '../data/schema'

type EmployeesDialogType = 'invite' | 'add' | 'edit' | 'delete'

interface QmiContextType {
  open: EmployeesDialogType | null
  setOpen: (str: EmployeesDialogType | null) => void
  currentRow: User | null
  setCurrentRow: React.Dispatch<React.SetStateAction<User | null>>
}

const QmiContext = React.createContext<QmiContextType | null>(null)

interface Props {
  children: React.ReactNode
}

export default function QmiProvider({ children }: Props) {
  const [open, setOpen] = useDialogState<EmployeesDialogType>(null)
  const [currentRow, setCurrentRow] = useState<User | null>(null)

  return (
    <QmiContext value={{ open, setOpen, currentRow, setCurrentRow }}>
      {children}
    </QmiContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useQmi = () => {
  const qmiContext = React.useContext(QmiContext)

  if (!qmiContext) {
    throw new Error('useQmi has to be used within <QmiProvider>')
  }

  return qmiContext
}
