import homeDesign from '@/features/Home-Design'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/Home-Design/',)(
    {
        component: homeDesign,
    }
)

