import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'

export const Route = createFileRoute('/$identifier/_authenticated/details/params/')(
    {
        component: DetailsParams,
    },
)

function DetailsParams() {
    const navigate = useNavigate()
    const { identifier } = Route.useParams()

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search)
        const integration = urlParams.get('integration')
        const status = urlParams.get('status')

        if (integration === 'google_calendar' && status === 'success') {
            if (window.opener) {
                window.opener.postMessage('google_calendar_connected', window.location.origin)
                window.close()
            } else {
                navigate({ to: `/${identifier}/integrations` })
            }
        }
    }, [])

    return (
        <div className="flex h-screen items-center justify-center">
            <p>Connecting...</p>
        </div>
    )
}
