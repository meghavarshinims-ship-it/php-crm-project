import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state'
import { User } from '../data/schema'

type EmployeesDialogType = 'invite' | 'add' | 'edit' | 'delete'

interface EmployeesContextType {
  open: EmployeesDialogType | null
  setOpen: (str: EmployeesDialogType | null) => void
  currentRow: User | null
  setCurrentRow: React.Dispatch<React.SetStateAction<User | null>>
}

const EmployeesContext = React.createContext<EmployeesContextType | null>(null)

interface Props {
  children: React.ReactNode
}

export default function EmployeesProvider({ children }: Props) {
  const [open, setOpen] = useDialogState<EmployeesDialogType>(null)
  const [currentRow, setCurrentRow] = useState<User | null>(null)

  return (
    <EmployeesContext value={{ open, setOpen, currentRow, setCurrentRow }}>
      {children}
    </EmployeesContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useEmployees = () => {
  const employeesContext = React.useContext(EmployeesContext)

  if (!employeesContext) {
    throw new Error('useEmployees has to be used within <EmployeesContext>')
  }

  return employeesContext
}
