import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
//import { Search } from '@/components/search'
//import { ThemeSwitch } from '@/components/theme-switch'

import { TasksDialogs } from './components/tasks-dialogs'
import TasksProvider from './context/tasks-context'


export default function Tasks() {
  return (
    <TasksProvider>
      <Header fixed>
        <h2 className='text-1xl font-bold tracking-tight'>Coming Soon</h2>
        {/* <Search /> */}
        <div className='ml-auto flex items-center space-x-4'>
          {/* <ThemeSwitch /> */}
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className='mb-2 flex flex-wrap items-center justify-between space-y-2 gap-x-4'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'></h2>
            <p className='text-muted-foreground'>
              
              We&apos;re working on something new!
            </p>
          </div>
          {/* <TasksPrimaryButtons /> */}
        </div>
        <div className='-mx-4 flex-1 overflow-auto px-4 py-1 lg:flex-row lg:space-y-0 lg:space-x-12'>
          {/* <DataTable data={tasks} columns={columns} /> */}
        </div>
      </Main>

      <TasksDialogs />
    </TasksProvider>
  )
}
