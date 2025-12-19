import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/test-products')({
    component: () => <div>Hello World Test</div>,
})
