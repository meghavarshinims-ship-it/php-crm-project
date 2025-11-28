import React from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { BreadcrumbItem } from '../types'
import { Breadcrumb, BreadcrumbItem as BreadcrumbItemItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator, } from "@/components/ui/breadcrumb"
import { Folder, List } from 'lucide-react'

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

  if(breadcrumbs?.length === 0) {
    return <></>
  }

  return (
    
      <Breadcrumb className="bg-[#F0F1FE] px-3 lg:px-4 py-3 rounded-[5px] mb-3">
        <BreadcrumbList className="flex-wrap">

          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1

            return (
              <React.Fragment key={crumb.id}>
                {idx > 0 && <BreadcrumbSeparator />}

                <BreadcrumbItemItem>
                  {isLast ? (
                    // Last breadcrumb (not clickable)
                    <div className="flex gap-2 items-center text-[var(--crm-btn-color)]">
                      {/* Dynamic optional icon */}
                      {idx === 0 && <Folder className="h-4 w-4" />}
                      {idx !== 0 && <List className="h-4 w-4 hidden" />}

                      {crumb.name}
                    </div>
                  ) : (
                    // Clickable breadcrumb
                    <BreadcrumbLink
                      className="cursor-pointer"
                      onClick={() => handleClick(crumb.id)}
                    >
                      <div className="flex gap-2 items-center flex-shrink-0 text-blue-600 hover:underline">
                        {/* Dynamic optional icon */}
                        {idx === 0 && <Folder className="h-4 w-4" />}
                        {idx !== 0 && <List className="h-4 w-4 hidden" />}

                        {crumb.name}
                      </div>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItemItem>
              </React.Fragment>
            )
          })}

        </BreadcrumbList>
      </Breadcrumb>

  )
}

export default Breadcrumbs
