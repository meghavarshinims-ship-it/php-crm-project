import { createFileRoute } from '@tanstack/react-router'
import editLot from '@/features/lot/editLot'

import { withAuth } from '@/components/withAuthAccess';

const Protected = withAuth(editLot,'home_builders.community.edit');


export const Route = createFileRoute('/$identifier/_authenticated/lot/editLot')({
  component: Protected,
})
