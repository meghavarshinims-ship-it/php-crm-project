import * as React from "react"
import { Header } from "@/components/layout/header"
// import { ThemeSwitch } from "@/components/theme-switch"
// import { ProfileDropdown } from "@/components/profile-dropdown"
import { ChevronLeft  } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useNavigate } from "@tanstack/react-router"

type PageHeaderProps = {
  children: React.ReactNode
  showBackButton?: boolean
  backTo?: string 
  hideSidebar?: boolean
}

export function PageHeader({ children, showBackButton, backTo, hideSidebar }: PageHeaderProps) {
  const navigate = useNavigate()

  const handleBack = () => {
    if (backTo) {
      navigate({ to: backTo })
    } else {
      navigate({ to: '/' }) 
    }
  }
  return (
    <Header fixed hideSidebar={hideSidebar} className="bg-white rounded-none border-b">
      
      <div className="flex items-center space-x-4">
       {showBackButton && (
          <Button
            onClick={handleBack}
            variant="ghost"
            size="icon"
            className="h-2 w-2"
          >
            <ChevronLeft  className="w-4 h-4" />
          </Button>
        )}
        <h1 className="text-2xl font-bold">{children}</h1>
      </div>
      <div className='ml-auto flex items-center space-x-4'>
        {/* <ThemeSwitch /> */}
        {/* <ProfileDropdown /> */}
      </div>

    </Header>

  )
}
