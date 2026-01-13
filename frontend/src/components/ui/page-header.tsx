"use client"

import * as React from "react"
import { Header } from "@/components/layout/header"
import { ProfileDropdown } from "@/components/profile-dropdown"
import { NotificationPopup } from "@/components/notifications/notification-popup"
import { ChevronLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useNavigate } from "@tanstack/react-router"
// import { useAuth } from '@/context/AuthContext'
import { cn } from "@/lib/utils"

type PageHeaderProps = {
  children: React.ReactNode
  showBackButton?: boolean
  backTo?: string
  hideSidebar?: boolean
  onclick?: () => void
  className?: string
}

export function PageHeader({
  children,
  showBackButton,
  backTo,
  hideSidebar,
  onclick,
  className
}: PageHeaderProps) {
  const navigate = useNavigate()
  // const { company } = useAuth()

  const handleBack = () => {
    if (backTo) {
      navigate({ to: backTo })
      onclick?.()
    } else {
      // ✅ Otherwise, just go back in history
      if (window.history.length > 1) {
        window.history.back()
      } else {
        // fallback — if no history (e.g., first page opened directly)
        navigate({ to: "/" })
      }
    }
  }

  return (
    <Header fixed hideSidebar={hideSidebar} className={cn("bg-white rounded-none", className)}>
      <div className="flex items-center space-x-4">
        {showBackButton && (
          <Button
            onClick={handleBack}
            variant="ghost"
            size="icon"
            className="h-8 w-8 mr-1"
            aria-label="Go Back"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
        )}
        <h1 className="text-xs md:text-lg lg:text-xl font-bold hidden sm:block">{children} </h1>
      </div>
      <div className="ml-auto flex items-center space-x-4">
        {/* {company?.crm_type !== "admin" && <NotificationPopup />} */}
        <NotificationPopup />
        <ProfileDropdown />
      </div>
    </Header>
  )
}
