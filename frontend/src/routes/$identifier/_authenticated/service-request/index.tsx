import ServiceRequest from '@/features/service-request'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
    '/$identifier/_authenticated/service-request/',
)({
    component: ServiceRequest,
})
