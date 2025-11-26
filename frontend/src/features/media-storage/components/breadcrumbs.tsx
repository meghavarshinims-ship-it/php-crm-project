import React from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { BreadcrumbItem } from '../types'

interface BreadcrumbsProps {
  data?: BreadcrumbItem[]
  isTrashEnabled?: boolean
}

const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ data }) => {
  const navigate = useNavigate()
  const { identifier, storage } = useParams({
    from: "/$identifier/_authenticated/media-storage/$storage/$folderId/",
  })

  const breadcrumbs = data ?? []

  const handleClick = (id: number | string) => {
    navigate({ to: `/${identifier}/media-storage/${storage}/${id}` })
  }

  return (
    <nav className="flex items-center space-x-1 text-sm font-medium">
      {breadcrumbs.map((crumb, idx) => {
        const isLast = idx === breadcrumbs.length - 1
        return (
          <React.Fragment key={crumb.id}>
            {idx !== 0 && <span className="text-gray-400">/</span>}

            {isLast ? (
              <span className="text-gray-700">{crumb.name}</span>
            ) : (
              <button
                onClick={() => handleClick(crumb.id)}
                className="text-blue-600 hover:underline"
              >
                {crumb.name}
              </button>
            )}
          </React.Fragment>
        )
      })}
    </nav>
  )
}

export default Breadcrumbs
