import { createFileRoute } from '@tanstack/react-router'
import AddContact from '@/features/contacts/add'


export const Route = createFileRoute('/$identifier/_authenticated/contacts/addContact')({
  component: AddContact,
})
