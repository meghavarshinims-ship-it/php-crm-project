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

    if (status === 'success') {
      const messageMap: Record<string, string> = {
        'google_calendar': 'google_calendar_connected',
        'outlook_calendar': 'outlook_calendar_connected',
        'slack': 'slack_connected',
        'zoom': 'zoom_connected',
        'gmail': 'gmail_connected',
        'shopify': 'shopify_connected',
        'google_drive': 'google_drive_connected',
        'google-drive': 'google_drive_connected',
        'dropbox': 'dropbox_connected',
        'dropbox-integration': 'dropbox_connected'
      }

      const message = messageMap[integration || '']

      if (message) {
        if (window.opener) {
          window.opener.postMessage(message, window.location.origin)
          window.close()
        } else {
          navigate({ to: `/${identifier}/integrations` })
        }
      } else {
        navigate({ to: `/${identifier}/integrations` })
      }
    } else if (status === 'error' || !integration) {
      navigate({ to: `/${identifier}/integrations` })
    }
  }, [])

  return (
    <div className="flex h-screen items-center justify-center">
      <p>Connecting...</p>
    </div>
  )
}
