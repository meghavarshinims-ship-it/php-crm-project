import * as React from "react"
import { Header } from "@/components/layout/header"
// import { ThemeSwitch } from "@/components/theme-switch"
import { ProfileDropdown } from "@/components/profile-dropdown"

export function PageHeader({ children }: { children: React.ReactNode }) {
  return (
    <Header fixed>
      
      <div className="flex items-center space-x-4">
        <h1 className="text-2xl font-bold">{children}</h1>
      </div>
      <div className='ml-auto flex items-center space-x-4'>
        {/* <ThemeSwitch /> */}
        <ProfileDropdown />
      </div>

    </Header>

  )
}
