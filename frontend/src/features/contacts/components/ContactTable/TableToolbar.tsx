import { MultiSelectDropdown } from './TableToolbar/MultiSelectDropdown'
import { SingleSelectDropdown } from './TableToolbar/SingleSelectDropdown'
import { Button } from '@/components/ui/button'
// import MultiSelect from './TableToolbar/HomeFilter'
import { FilterBlock } from './TableToolbar/ContactFilter'
import clearSvg from '@/assets/clearFilter.svg'
import { useNavigate } from '@tanstack/react-router'
import { useParams } from '@tanstack/react-router'
import { TableToolbarProps } from '../../types/index'
import TagsDialog from './dialogs/TagsDialog'
import { useEffect, useState } from 'react'
import DeleteConfirmDialog from './dialogs/DeleteConfirmDialog'
import ExportImportDialog from './dialogs/ExportImportDialog'
import { createTag, getPriorities, /*getRealtors,*/ getTags } from '@/api/contact'
import { useContactStore } from '@/stores/contactStore'
import { toast } from 'sonner';

export default function TableToolbar({ selectedRowsData }: TableToolbarProps) {
    const [ openTags, setOpenTags ] = useState(false)
    const [ openDelete, setOpenDelete ] = useState(false)
    // const [ realtors, setRealtors ] = useState<{ label: string; value: number }[]>([])
    const [ priorities, setPriorities ] = useState<{ label: string; value: number | string }[]>([])
    const [ openImportExport, setOpenImportExport ] = useState(false)
    const [ mode, setMode ] = useState('add')
    const [ clearAllFilters, setClearAllFilters ] = useState<undefined | boolean>(undefined)
    const [ tags, setTags ] = useState<{ id: number, name: string }[]>([])
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const tag = useContactStore((state) => state.tag)

    const handleAddContact = () => {
        navigate({ to: `/${identifier}/contacts/addContact` })
    }

    // type Realtor = {
    //     name: string
    //     id: number
    // }
    type Priority = string

    const changeStatusOptions = [
        { label: 'Protect', value: 'protect' },
        { label: 'Unprotect', value: 'unprotect' },
    ]
    const smaOptions = [
        { label: 'Sell through', value: '0' },
        { label: 'Lease through', value: '1' },
    ]
    const selectedRows = Object.keys(selectedRowsData).length !== 0

    const handleRemoveTags = () => {
        setOpenTags(true)
        setMode('remove')
    }

    const handleAddTags = () => {
        setOpenTags(true)
        setMode('add')
    }

    const handleDeleteContact = () => {
        setOpenDelete(true)
    }

    const handleImportExport = (mode: string) => {
        setOpenImportExport(true)
        setMode(mode)
    }
    const clearAllFiltersObj = {
        clearAllFilters,
        setClearAllFilters
    }
    // const prepareRealtorData = (data: Realtor[]) => {
    //     return data.map((realtor: Realtor) => {
    //         return {
    //             label: realtor.name,
    //             value: realtor.id
    //         }
    //     })
    // }
    const preparePrioritiesData = (data: Priority[]) => {
        return data.map((priority: Priority) => {
            const value = priority.split('-')[0] + ' - ' + priority.split('-')[1]
            return {
                label: value,
                value: priority
            }
        })
    }
    useEffect(() => {
      const fetchDropdownData = async () => {
        // const realtors = await getRealtors()
        const priorities = await getPriorities()
        const tags = await getTags()
        // if (realtors.length > 0) {
        //     const prepared = prepareRealtorData(realtors)
        //     setRealtors(prepared)
        // }
        if (priorities.length > 0) {
            const prepared = preparePrioritiesData(priorities)
            setPriorities(prepared)
        }
        if (tags.length > 0) {
            setTags(tags)
        }
      }
      fetchDropdownData()
    }, [])

    useEffect(() => {
    const createTagReq = async (tag: { name: string }) => {
        try {
        if (tag.name !== '') {
            const response = await createTag(tag.name)
            setTags([...tags, { id: response.id, name: response.name }])
            toast.success('Tag added successfully!', { duration: 3000 })
        }
        } catch (error) {
        toast.error('Failed to add tag.', { duration: 3000 })
        }
    }
    createTagReq(tag)
    }, [tag])
    
    
    return (
        <div className="flex justify-between items-center w-full p-[12px] flex-col lg:flex-row gap-3 lg:gap-0">
            {/* Left: Search + Filters */}
            <div className="flex justify-center items-center w-full lg:w-1/2 xl:w-auto flex-wrap gap-3 lg:justify-start">

                <MultiSelectDropdown label="Priority" options={priorities} widthClass="w-auto" clearAllFiltersObj={clearAllFiltersObj}/>
                <MultiSelectDropdown label="Change Status" options={changeStatusOptions} widthClass="w-auto" selectedRows={selectedRows} clearAllFiltersObj={clearAllFiltersObj}/>
                {/* <SingleSelectDropdown placeholder="Select" options={realtors} label="Realtor" clearAllFiltersObj={clearAllFiltersObj}/> */}
                <SingleSelectDropdown placeholder="Select" options={smaOptions} label="Smart Move Advantage" clearAllFiltersObj={clearAllFiltersObj}/>
                <Button
                    variant="ghost"
                    className="text-sm text-muted-foreground flex items-center gap-0"
                    onClick={()=>{setClearAllFilters(true)}}
                >
                    <img src={clearSvg} alt="" className='w-4 h-4 mr-1' />
                    Clear Filter
                </Button>

            </div>

            {/* Right: Icon Buttons */}
            <div className="flex justify-center items-center gap-3 rctlButtonSvgHeightWidth w-full lg:w-1/2 xl:w-auto flex-wrap lg:justify-end">
                <Button variant="default" size="icon" className='hover:bg-gray-400 hover:shadow' onClick={handleAddContact}>
                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 14 14"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M7.00008 12.8333C10.2217 12.8333 12.8334 10.2216 12.8334 6.99996C12.8334 3.7783 10.2217 1.16663 7.00008 1.16663C3.77842 1.16663 1.16675 3.7783 1.16675 6.99996C1.16675 10.2216 3.77842 12.8333 7.00008 12.8333ZM7.43758 5.24996C7.43758 5.00833 7.24171 4.81246 7.00008 4.81246C6.75846 4.81246 6.56258 5.00833 6.56258 5.24996L6.56258 6.56247H5.25008C5.00846 6.56247 4.81258 6.75835 4.81258 6.99997C4.81258 7.2416 5.00846 7.43747 5.25008 7.43747H6.56258V8.74996C6.56258 8.99158 6.75846 9.18746 7.00008 9.18746C7.24171 9.18746 7.43758 8.99158 7.43758 8.74996L7.43758 7.43747H8.75008C8.99171 7.43747 9.18758 7.2416 9.18758 6.99997C9.18758 6.75835 8.99171 6.56247 8.75008 6.56247H7.43758V5.24996Z"
                            fill="white"
                        />
                    </svg>
                </Button>
                <Button variant="secondary" size="icon" className='hover:bg-white hover:shadow' onClick={handleAddTags} disabled={!selectedRows}>
                    <svg width="18" height="14" viewBox="0 0 18 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11.5678 5.07423L8.92527 2.43174C8.3711 1.87757 7.60694 1.58007 6.82527 1.6209L3.9086 1.7609C2.74194 1.8134 1.81444 2.7409 1.7561 3.90173L1.6161 6.8184C1.5811 7.60007 1.87277 8.36423 2.42694 8.9184L5.06944 11.5609C6.15444 12.6459 7.9161 12.6459 9.00694 11.5609L11.5678 9.00007C12.6586 7.9209 12.6586 6.15923 11.5678 5.07423ZM5.54194 7.2209C4.62027 7.2209 3.86194 6.4684 3.86194 5.5409C3.86194 4.6134 4.62027 3.8609 5.54194 3.8609C6.4636 3.8609 7.22194 4.6134 7.22194 5.5409C7.22194 6.4684 6.4636 7.2209 5.54194 7.2209ZM10.2261 7.89173L7.89277 10.2251C7.80527 10.3126 7.69444 10.3534 7.5836 10.3534C7.47277 10.3534 7.36194 10.3126 7.27444 10.2251C7.10527 10.0559 7.10527 9.7759 7.27444 9.60673L9.60777 7.2734C9.77694 7.10423 10.0569 7.10423 10.2261 7.2734C10.3953 7.44257 10.3953 7.72257 10.2261 7.89173Z" fill="#535862" />
                        <g clipPath="url(#clip0_542_7537)">
                            <path d="M14 2.5H17" stroke="#535862" strokeLinecap="round" />
                            <path d="M15.5 4V1" stroke="#535862" strokeLinecap="round" />
                        </g>
                        <defs>
                            <clipPath id="clip0_542_7537">
                                <rect width="5" height="5" fill="white" transform="translate(13)" />
                            </clipPath>
                        </defs>
                    </svg>

                </Button>
                <Button variant="secondary" size="icon" className='hover:bg-white hover:shadow' onClick={handleRemoveTags} disabled={!selectedRows}>
                    <svg width="18" height="14" viewBox="0 0 18 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11.5678 5.07423L8.92527 2.43174C8.3711 1.87757 7.60694 1.58007 6.82527 1.6209L3.9086 1.7609C2.74194 1.8134 1.81444 2.7409 1.7561 3.90173L1.6161 6.8184C1.5811 7.60007 1.87277 8.36423 2.42694 8.9184L5.06944 11.5609C6.15444 12.6459 7.9161 12.6459 9.00694 11.5609L11.5678 9.00007C12.6586 7.9209 12.6586 6.15923 11.5678 5.07423ZM5.54194 7.2209C4.62027 7.2209 3.86194 6.4684 3.86194 5.5409C3.86194 4.6134 4.62027 3.8609 5.54194 3.8609C6.4636 3.8609 7.22194 4.6134 7.22194 5.5409C7.22194 6.4684 6.4636 7.2209 5.54194 7.2209ZM10.2261 7.89173L7.89277 10.2251C7.80527 10.3126 7.69444 10.3534 7.5836 10.3534C7.47277 10.3534 7.36194 10.3126 7.27444 10.2251C7.10527 10.0559 7.10527 9.7759 7.27444 9.60673L9.60777 7.2734C9.77694 7.10423 10.0569 7.10423 10.2261 7.2734C10.3953 7.44257 10.3953 7.72257 10.2261 7.89173Z" fill="#535862" />
                        <path d="M14 2.5H17" stroke="#535862" strokeLinecap="round" />
                    </svg>

                </Button>
                <Button variant="secondary" size="icon" className='hover:bg-white hover:shadow' onClick={handleDeleteContact} disabled={!selectedRows}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M1.75 3.72511C1.75 3.44251 1.95147 3.21342 2.2 3.21342L3.75414 3.21314C4.06293 3.20425 4.33534 2.98099 4.44041 2.65069C4.44318 2.64201 4.44635 2.6313 4.45775 2.59243L4.52471 2.36395C4.56569 2.22386 4.60139 2.10182 4.65135 1.99273C4.84872 1.56175 5.21388 1.26248 5.63586 1.18586C5.74267 1.16646 5.85578 1.16654 5.98562 1.16664H8.01448C8.14432 1.16654 8.25743 1.16646 8.36424 1.18586C8.78622 1.26248 9.15138 1.56175 9.34875 1.99273C9.39871 2.10182 9.43441 2.22386 9.47539 2.36395L9.54235 2.59243C9.55375 2.6313 9.55692 2.64201 9.55969 2.65069C9.66476 2.98099 9.99121 3.20452 10.3 3.21342H11.8C12.0485 3.21342 12.25 3.44251 12.25 3.72511C12.25 4.00771 12.0485 4.2368 11.8 4.2368H2.2C1.95147 4.2368 1.75 4.00771 1.75 3.72511Z" fill="#535862" />
                        <path fillRule="evenodd" clipRule="evenodd" d="M6.7641 12.8334H7.2359C8.85915 12.8334 9.67077 12.8334 10.1985 12.3166C10.7262 11.7998 10.7802 10.9521 10.8882 9.25666L11.0437 6.81372C11.1023 5.89381 11.1316 5.43385 10.8669 5.14238C10.6022 4.85091 10.1551 4.85091 9.26097 4.85091H4.73903C3.84491 4.85091 3.39785 4.85091 3.13311 5.14238C2.86838 5.43385 2.89767 5.89381 2.95626 6.81372L3.11185 9.25666C3.21982 10.9521 3.27381 11.7998 3.80152 12.3166C4.32923 12.8334 5.14085 12.8334 6.7641 12.8334ZM5.97699 7.10998C5.95295 6.8569 5.73856 6.67225 5.49813 6.69756C5.25771 6.72287 5.08229 6.94855 5.10634 7.20163L5.398 10.2718C5.42205 10.5249 5.63644 10.7095 5.87687 10.6842C6.11729 10.6589 6.2927 10.4332 6.26866 10.1802L5.97699 7.10998ZM8.50187 6.69756C8.74229 6.72287 8.9177 6.94855 8.89366 7.20163L8.602 10.2718C8.57795 10.5249 8.36356 10.7095 8.12313 10.6842C7.88271 10.6589 7.70729 10.4332 7.73134 10.1802L8.023 7.10998C8.04705 6.8569 8.26144 6.67225 8.50187 6.69756Z" fill="#535862" />
                    </svg>

                </Button>
                <Button variant="secondary" size="icon" className='hover:bg-white hover:shadow' onClick={()=>handleImportExport("import")}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M7.32289 1.45479C7.24001 1.36414 7.12283 1.3125 7 1.3125C6.87717 1.3125 6.76 1.36414 6.67711 1.45479L4.34378 4.00687C4.18074 4.1852 4.19313 4.46193 4.37146 4.62497C4.54978 4.78801 4.82651 4.77562 4.98955 4.59729L6.5625 2.87689V9.33333C6.5625 9.57496 6.75838 9.77083 7 9.77083C7.24163 9.77083 7.4375 9.57496 7.4375 9.33333V2.87689L9.01045 4.59729C9.17349 4.77562 9.45022 4.78801 9.62855 4.62497C9.80687 4.46193 9.81926 4.1852 9.65622 4.00687L7.32289 1.45479Z" fill="#535862" />
                        <path d="M2.1875 8.75C2.1875 8.50838 1.99163 8.3125 1.75 8.3125C1.50838 8.3125 1.3125 8.50838 1.3125 8.75V8.78201C1.31249 9.57977 1.31248 10.2228 1.38047 10.7285C1.45107 11.2536 1.60209 11.6957 1.9532 12.0468C2.30432 12.3979 2.74642 12.5489 3.27148 12.6195C3.77721 12.6875 4.42023 12.6875 5.21799 12.6875H8.78201C9.57977 12.6875 10.2228 12.6875 10.7285 12.6195C11.2536 12.5489 11.6957 12.3979 12.0468 12.0468C12.3979 11.6957 12.5489 11.2536 12.6195 10.7285C12.6875 10.2228 12.6875 9.57977 12.6875 8.78201V8.75C12.6875 8.50838 12.4916 8.3125 12.25 8.3125C12.0084 8.3125 11.8125 8.50838 11.8125 8.75C11.8125 9.58733 11.8116 10.1713 11.7523 10.6119C11.6948 11.04 11.5895 11.2666 11.4281 11.4281C11.2666 11.5895 11.04 11.6948 10.6119 11.7523C10.1713 11.8116 9.58733 11.8125 8.75 11.8125H5.25C4.41267 11.8125 3.82869 11.8116 3.38807 11.7523C2.96004 11.6948 2.73337 11.5895 2.57192 11.4281C2.41048 11.2666 2.30522 11.04 2.24767 10.6119C2.18843 10.1713 2.1875 9.58733 2.1875 8.75Z" fill="#535862" />
                    </svg>
                </Button>
                <Button variant="secondary" size="icon" className='hover:bg-white hover:shadow' onClick={()=>handleImportExport("export")}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M7.32289 9.62854C7.24001 9.7192 7.12283 9.77083 7 9.77083C6.87717 9.77083 6.76 9.7192 6.67711 9.62854L4.34378 7.07646C4.18074 6.89814 4.19313 6.6214 4.37146 6.45836C4.54978 6.29532 4.82651 6.30771 4.98955 6.48604L6.5625 8.20645V1.75C6.5625 1.50838 6.75838 1.3125 7 1.3125C7.24163 1.3125 7.4375 1.50838 7.4375 1.75V8.20645L9.01045 6.48604C9.17349 6.30771 9.45022 6.29532 9.62855 6.45836C9.80687 6.6214 9.81926 6.89814 9.65622 7.07646L7.32289 9.62854Z" fill="#535862" />
                        <path d="M2.1875 8.75C2.1875 8.50838 1.99163 8.3125 1.75 8.3125C1.50838 8.3125 1.3125 8.50838 1.3125 8.75V8.78201C1.31249 9.57977 1.31248 10.2228 1.38047 10.7285C1.45107 11.2536 1.60209 11.6957 1.9532 12.0468C2.30432 12.3979 2.74642 12.5489 3.27148 12.6195C3.77721 12.6875 4.42023 12.6875 5.21799 12.6875H8.78201C9.57977 12.6875 10.2228 12.6875 10.7285 12.6195C11.2536 12.5489 11.6957 12.3979 12.0468 12.0468C12.3979 11.6957 12.5489 11.2536 12.6195 10.7285C12.6875 10.2228 12.6875 9.57977 12.6875 8.78201V8.75C12.6875 8.50838 12.4916 8.3125 12.25 8.3125C12.0084 8.3125 11.8125 8.50838 11.8125 8.75C11.8125 9.58733 11.8116 10.1713 11.7523 10.6119C11.6948 11.04 11.5895 11.2666 11.4281 11.4281C11.2666 11.5895 11.04 11.6948 10.6119 11.7523C10.1713 11.8116 9.58733 11.8125 8.75 11.8125H5.25C4.41267 11.8125 3.82869 11.8116 3.38807 11.7523C2.96004 11.6948 2.73337 11.5895 2.57192 11.4281C2.41048 11.2666 2.30522 11.04 2.24767 10.6119C2.18843 10.1713 2.1875 9.58733 2.1875 8.75Z" fill="#535862" />
                    </svg>
                </Button>

                {/* <MultiSelect /> */}

                <FilterBlock />
                <TagsDialog open={openTags} setOpen={setOpenTags} mode={mode} tagsData={tags} />
                <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} />
                <ExportImportDialog open={openImportExport} setOpen={setOpenImportExport} mode={mode} />
            </div>
        </div>
    )
}
