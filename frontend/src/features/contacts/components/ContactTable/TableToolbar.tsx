import { MultiSelectDropdown } from './TableToolbar/MultiSelectDropdown'
// import { SingleSelectDropdown } from './TableToolbar/SingleSelectDropdown'
import { Button } from '@/components/ui/button'
// import MultiSelect from './TableToolbar/HomeFilter'
import { FilterBlock, handleResetFilter } from './TableToolbar/ContactFilter'
import clearSvg from '@/assets/clearFilter.svg'
import { useNavigate } from '@tanstack/react-router'
import { useParams } from '@tanstack/react-router'
import { TableToolbarProps } from '../../types/index'
import TagsDialog from './dialogs/TagsDialog'
import { useEffect, useState } from 'react'
import DeleteConfirmDialog from './dialogs/DeleteConfirmDialog'
import ExportImportDialog, { handleExport } from './dialogs/ExportImportDialog'
import { createTag, /*getContacts, getPriorities, getRealtors,*/ getTags } from '@/api/contact'
import { useContactStore } from '@/stores/contactStore'
import { toast } from '@/lib/toast-utils'
import { Search, RefreshCw } from 'lucide-react'
import { syncShopifyCustomers } from '@/api/shopify'
import { useQueryClient } from '@tanstack/react-query'

import { useTranslation } from "react-i18next";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { usePermissionStore } from '@/stores/permissionStore'
// import { useAuth } from '@/context/AuthContext'
import { Input } from "@/components/ui/input"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"


export default function TableToolbar({ selectedRowsData, setSelectedRows, searchValue, setSearchValue }: TableToolbarProps) {
    const permission = usePermissionStore((state) => state.permissions);
    const industryType = usePermissionStore((state) => state.industryType)
    const advancedFilter = useContactStore((state) => state.advancedFilters)
    const setAdvancedFilters = useContactStore((state) => state.setAdvancedFilters)
    // const setSelectedFilters = useContactStore((state) => state.setSelectedFilters)
    // const { user } = useAuth()
    const [openTags, setOpenTags] = useState(false)
    const [openDelete, setOpenDelete] = useState(false)
    // const [ realtors, setRealtors ] = useState<{ label: string; value: number }[]>([])
    // const [priorities, setPriorities] = useState<{ label: string; value: number | string }[]>([])
    const [tagsOption, setTagsOption] = useState<{ label: string; value: number | string }[]>([])
    const [openImportExport, setOpenImportExport] = useState(false)
    const [mode, setMode] = useState('add')
    const [clearAllFilters, setClearAllFilters] = useState<undefined | boolean>(undefined)
    const [tags, setTags] = useState<{ id: number, name: string }[]>([])
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const tag = useContactStore((state) => state.tag)
    const setSearchedValue = useContactStore((state) => state.setSearchedValue)
    const [lastCreatedTag, setLastCreatedTag] = useState<string>('')
    const [isSyncing, setIsSyncing] = useState(false)
    const [isShopifyNotConnected, setIsShopifyNotConnected] = useState(false)
    const queryClient = useQueryClient()

    const handleAddContact = () => {
        navigate({ to: `/${identifier}/contacts/addContact` })
    }

    // type Realtor = {
    //     name: string
    //     id: number
    // }
    // type Priority = string

    const { t, i18n } = useTranslation();
    const changeStatusOptions = [
        { label: t("contact.protect"), value: 'protect' },
        { label: t("contact.unprotect"), value: 'unprotect' },
    ]
    // const smaOptions = [
    //     { label: 'Sell through', value: '0' },
    //     { label: 'Lease through', value: '1' },
    // ]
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
        if (mode === 'export') {
            handleExport('csv', t, searchValue)
        } else {
            // setOpenImportExport(true)
            setMode(mode)
            navigate({ to: `/${identifier}/contacts/upload` })
        }
    }

    const handleSyncShopify = async () => {
        setIsSyncing(true)
        try {
            const response = await syncShopifyCustomers()
            const message = response?.message || response?.data?.message || t('contact.shopify_sync_success') || 'Contacts synced from Shopify successfully'
            toast.success(message, { duration: 3000 })
            // Invalidate contacts query to refresh the list
            queryClient.invalidateQueries({ queryKey: ["contacts"] })
        } catch (error: any) {
            const errorMessage = error?.response?.data?.message || error?.response?.data?.errorMessage || error?.message || t('contact.shopify_sync_failed') || 'Failed to sync contacts from Shopify'
            if (errorMessage === "Shopify not connected") {
                setIsShopifyNotConnected(true)
            } else {
                toast.error(errorMessage, { duration: 3000 })
            }
        } finally {
            setIsSyncing(false)
        }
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
    // const preparePrioritiesData = (data: Priority[]) => {
    //     return data.map((priority: Priority) => {
    //         const value = priority.split('-')[0] + ' - ' + priority.split('-')[1]
    //         return {
    //             label: value,
    //             value: priority
    //         }
    //     })
    // }

    const prepareTagsOptionData = (data: { id: number, name: string }[]) => {
        return data.map((tag: { id: number, name: string }) => {
            return {
                label: tag.name,
                value: tag.id
            }
        })
    }

    // const handleSearchContact = async (value: any) => {
    //     const params = new URLSearchParams()
    //     params.append("search", value)
    //     try {
    //         const response = await getContacts(params)
    //         const data: FormattedContact[] = transformContactData(response as unknown as RawContact[]);
    //         useContactStore.setState({ contacts: data })
    //     } catch (error) {

    //     }

    // }

    useEffect(() => {
        const delayDebounce = setTimeout(() => {
            setSearchedValue(searchValue);
        }, 500);

        return () => clearTimeout(delayDebounce);
    }, [searchValue]);

    useEffect(() => {
        const fetchDropdownData = async () => {
            // const realtors = await getRealtors()
            // const priorities = await getPriorities()
            const tags = await getTags({}, i18n.language);
            // if (realtors.length > 0) {
            //     const prepared = prepareRealtorData(realtors)
            //     setRealtors(prepared)
            // }
            // if (priorities.length > 0) {
            //     const prepared = preparePrioritiesData(priorities)
            //     setPriorities(prepared)
            // }
            if (tags.length > 0) {
                const prepared = prepareTagsOptionData(tags)
                setTagsOption(prepared)
                setTags(tags)

                // Auto check logic: Select tags created by the logged-in user if no filters are active
                // if (user && user.id && !useContactStore.getState().selectedFilters) {
                //     const myTags = tags.filter((t: any) => t.created_by === user.id);
                //     if (myTags.length > 0) {
                //         const myTagIds = myTags.map((t: any) => String(t.id));
                //         setSelectedFilters({ label: 'Tags', value: myTagIds });
                //     }
                // }
            }
        }
        fetchDropdownData()
    }, [i18n.language])

    useEffect(() => {
        if (!tag?.name || tag.name === lastCreatedTag) return
        const createTagReq = async (tag: { name: string }) => {
            try {
                if (tag.name !== '') {
                    const response = await createTag(tag.name)
                    setTags([...tags, { id: response.id, name: response.name }])
                    toast.success(t('contact.created_tag'), { duration: 3000 })
                    setLastCreatedTag(tag.name)
                }
            } catch (error) {
                toast.error(t('contact.tag_create_failed'), { duration: 3000 })
            }
        }
        createTagReq(tag)
    }, [tag, lastCreatedTag, t])

    useEffect(() => {
        if (clearAllFilters === true) {
            setSearchValue('')
            // handleSearchContact('') // Removed redundant/illegal call
            handleResetFilter(setAdvancedFilters)
        }
    }, [clearAllFilters, setSearchValue, setAdvancedFilters])


    return (
        <div className='pt-1'>

            {/* <div className="flex justify-start items-start lg:justify-between lg:items-top w-full pt-3 pb-3 flex-col lg:flex-row gap-3 lg:gap-0"> */}
            <div className="grid grid-cols-1 sm:grid-cols-2 pb-3 pt-3 gap-3 sm:gap-0">
                <div className='flex gap-3 flex-wrap'>
                    <div className="relative mr-3 md:mr-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
                        <Input
                            type="text"
                            placeholder={t("contact.search")}
                            value={searchValue}
                            // onChange={e => setSearchInput(e.target.value)}
                            onChange={(e) => setSearchValue(e.target.value)}
                            // onKeyUp={() => handleSearchContact(searchInput)}
                            // onKeyDown={e => {
                            //     if (e.key === "Enter") handleSearchContact(searchInput)
                            // }}
                            className="pl-10 pr-4 py-1.5 border border-gray-300 rounded-md w-full sm:w-56 lg:w-72"
                        />
                    </div>
                    <div className='flex gap-1 sm:gap-2'>
                        {/* Left: Search + Filters */}
                        <div className="flex justify-start items-center w-full xl:w-1/2 xl:w-auto flex-wrap gap-2 lg:justify-start">

                            {/* <MultiSelectDropdown label="Priority" options={priorities} widthClass="w-auto" clearAllFiltersObj={clearAllFiltersObj} /> */}
                            {industryType === 'homeBuilder' && <MultiSelectDropdown label={t("contact.change_status")} placeholder={t("common.all")} options={changeStatusOptions} widthClass="w-auto" selectedRows={selectedRows} clearAllFiltersObj={clearAllFiltersObj} setSelectedRows={setSelectedRows} filterKey="Change Status" />}
                            <MultiSelectDropdown label={t("contact.tags")} placeholder={t("common.all")} options={tagsOption} widthClass="w-auto" clearAllFiltersObj={clearAllFiltersObj} filterKey="Tags" />
                            {/* <SingleSelectDropdown placeholder="Select" options={realtors} label="Realtor" clearAllFiltersObj={clearAllFiltersObj}/> */}
                            {/* <SingleSelectDropdown placeholder="Select" options={smaOptions} label="Smart Move Advantage" clearAllFiltersObj={clearAllFiltersObj} /> */}

                            {(searchValue.length > 0 || Object.values(advancedFilter).some(value => value.length > 0)) && (
                                <Button
                                    variant="ghost"
                                    className="text-sm text-black flex items-center gap-1"
                                    onClick={() => setClearAllFilters(true)}
                                >
                                    <img src={clearSvg} alt="" className='w-4 h-4 mr-1' />
                                    {t("contact.clear_filter")}
                                </Button>
                            )}

                        </div>
                    </div>
                </div>
                {/* Right: Icon Buttons */}
                {/* <div className="flex justify-end items-center gap-1.5 md:gap-3 rctlButtonSvgHeightWidth w-full lg:w-1/2 xl:w-auto flex-wrap lg:justify-end"> */}
                <div className="flex justify-end items-center gap-1.5 md:gap-3 rctlButtonSvgHeightWidth w-full flex-wrap lg:justify-end pl-3 md:pl-0">
                    {/* <Button variant="default" size="icon" className='hover:bg-gray-400 hover:shadow bg-[var(--crm-btn-color)]' onClick={handleAddContact}>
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
                    </Button> */}

                    <TooltipProvider>
                        <div className="flex gap-1.5 md:gap-2 flex-wrap justify-end">
                            {/* Add Contact */}
                            {permission.includes('contacts.add') &&
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button className="hover:bg-(--crm-btnHover-color) bg-(--crm-btn-color) hover:shadow sm:w-auto sm:px-4" onClick={handleAddContact} variant={'default'}>
                                            <img src="/images/Employee/AddIcon.svg" alt="AddIcon" /> <span className="hidden sm:block">{t('common.add')}</span>
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>{industryType === 'homeBuilder' ? t("contact.add_buyer", "Add Buyer") : t("contact.add_contact")}</p>
                                    </TooltipContent>
                                </Tooltip>
                            }

                            {/* Add Tags */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="secondary" size="icon" className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300' onClick={handleAddTags} disabled={!selectedRows}>
                                        <svg width="16" height="15" viewBox="0 0 16 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M10.948 4.64426L10.9437 4.64424M13.0934 1.39352L9.16605 1.09142C8.81786 1.06463 8.47535 1.19134 8.22841 1.43827L1.85038 7.81631C1.38321 8.28348 1.38321 9.04091 1.85038 9.50808L6.07981 13.7375C6.54698 14.2047 7.30441 14.2047 7.77158 13.7375L14.1496 7.35948C14.3966 7.11254 14.5233 6.77003 14.4965 6.42184L14.1944 2.49451C14.1491 1.90621 13.6817 1.43877 13.0934 1.39352Z" stroke="#111322" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                                        </svg>
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t("contact.add_tags")}</p>
                                </TooltipContent>
                            </Tooltip>

                            {/* Remove Tags */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="secondary" size="icon" className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300' onClick={handleRemoveTags} disabled={!selectedRows}>
                                        <svg width="19" height="19" viewBox="0 0 19 19" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <g clip-path="url(#clip0_1108_3024)">
                                                <path d="M13.948 7.64426L13.9437 7.64424M16.0934 4.39352L12.1661 4.09142C11.8179 4.06463 11.4753 4.19134 11.2284 4.43827L4.85038 10.8163C4.38321 11.2835 4.38321 12.0409 4.85038 12.5081L9.07981 16.7375C9.54698 17.2047 10.3044 17.2047 10.7716 16.7375L17.1496 10.3595C17.3966 10.1125 17.5233 9.77003 17.4965 9.42184L17.1944 5.49451C17.1491 4.90621 16.6817 4.43877 16.0934 4.39352Z" stroke="#111322" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                                                <path d="M3 4.08789H6" stroke="#111322" stroke-linecap="round" />
                                            </g>
                                            <defs>
                                                <clipPath id="clip0_1108_3024">
                                                    <rect width="18" height="18" fill="white" transform="translate(0.5 0.0878906)" />
                                                </clipPath>
                                            </defs>
                                        </svg>
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t("contact.remove_tags")}</p>
                                </TooltipContent>
                            </Tooltip>

                            {/* Delete Contact */}
                            {permission.includes('contacts.delete') &&
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button variant="secondary" size="icon" className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300' onClick={handleDeleteContact} disabled={!selectedRows}>
                                            <svg width="14" height="16" viewBox="0 0 14 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <path d="M1.22223 3.79412H12.7778M5.55556 11.4412V6.85294M8.44445 11.4412V6.85294M9.8889 14.5H4.11112C3.31337 14.5 2.66667 13.8153 2.66667 12.9706V4.55882C2.66667 4.13649 2.99002 3.79412 3.3889 3.79412H10.6111C11.01 3.79412 11.3333 4.13649 11.3333 4.55882V12.9706C11.3333 13.8153 10.6866 14.5 9.8889 14.5ZM5.55556 3.79412H8.44445C8.84332 3.79412 9.16667 3.45175 9.16667 3.02941V2.26471C9.16667 1.84237 8.84332 1.5 8.44445 1.5H5.55556C5.15669 1.5 4.83334 1.84237 4.83334 2.26471V3.02941C4.83334 3.45175 5.15669 3.79412 5.55556 3.79412Z" stroke="#111322" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                                            </svg>

                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>{t("contact.delete_confirmation.title")}</p>
                                    </TooltipContent>
                                </Tooltip>
                            }

                            {/* Import */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="secondary" size="icon" className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300' onClick={() => handleImportExport("import")}>
                                        <svg width="14" height="15" viewBox="0 0 14 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M1 9.81428L1 12.4779C1 12.8816 1.15804 13.2687 1.43934 13.5542C1.72064 13.8396 2.10218 14 2.5 14H11.5C11.8978 14 12.2794 13.8396 12.5607 13.5542C12.842 13.2687 13 12.8816 13 12.4779V9.81428M7.00084 1V9.62511M7.00084 9.62511L10.4294 6.32949M7.00084 9.62511L3.57227 6.32949" stroke="#111322" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                                        </svg>
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t("contact.import")}</p>
                                </TooltipContent>
                            </Tooltip>

                            {/* Export */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="secondary" size="icon" className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300' onClick={() => handleImportExport("export")}>

                                        <svg width="14" height="16" viewBox="0 0 14 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M0.949463 10.4237V13.2131C0.949463 13.6359 1.10883 14.0413 1.3925 14.3402C1.67618 14.6391 2.06092 14.8071 2.4621 14.8071H11.5379C11.9391 14.8071 12.3238 14.6391 12.6075 14.3402C12.8912 14.0413 13.0505 13.6359 13.0505 13.2131V10.4237M7.00056 10.2257L7.00056 1.19336M7.00056 1.19336L3.54311 4.64457M7.00056 1.19336L10.458 4.64457" stroke="#111322" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                                        </svg>
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t("contact.export")}</p>
                                </TooltipContent>
                            </Tooltip>

                            {/* Sync Shopify */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="secondary"
                                        size="icon"
                                        className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300'
                                        onClick={handleSyncShopify}
                                        disabled={isSyncing}
                                    >
                                        <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t("contact.sync_shopify") || "Sync from Shopify"}</p>
                                </TooltipContent>
                            </Tooltip>

                            {/* Bulk Actions */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="secondary" size="icon" className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300' onClick={() => navigate({ to: `/${identifier}/contacts/bulk-actions` })}>
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M8.01562 15.784H5.21429C3.43908 15.784 2 14.5585 2 12.7614C2 10.9644 3.43908 9.50762 5.21429 9.50762C5.335 9.50762 5.45417 9.51436 5.57143 9.52748V9.50762H5.61564C5.58646 9.27074 5.57143 9.02942 5.57143 8.78455C5.57143 5.58983 8.1298 3 11.2857 3C13.4228 3 15.2859 4.1876 16.2661 5.94642C16.5056 5.91075 16.7507 5.89227 17 5.89227C19.7614 5.89227 22 8.15838 22 10.9538C22 13.5036 20.1374 15.3819 17.7143 15.7328H15.125M11.6429 9.86915V21M11.6429 21L9.10937 18.5008M11.6429 21L14.1094 18.5008" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                                        </svg>

                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t("contact.bulk_actions")}</p>
                                </TooltipContent>
                            </Tooltip>
                            <FilterBlock />
                        </div>
                    </TooltipProvider>

                    {/* <MultiSelect /> */}

                    <TagsDialog open={openTags} setOpen={setOpenTags} mode={mode} tagsData={tags} />
                    <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} />
                    <ExportImportDialog open={openImportExport} setOpen={setOpenImportExport} mode={mode} />

                    <Dialog open={isShopifyNotConnected} onOpenChange={setIsShopifyNotConnected}>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>{t("common.notifications")}</DialogTitle>
                                <DialogDescription className="text-left text-[15px] py-4 text-gray-500">
                                    {t("common.shopify_account_not_configured")} <br />{t("common.connect_your_shopify")}
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter className="flex justify-end gap-2">
                                <DialogClose asChild>
                                    <Button variant="outline">{t("common.close")}</Button>
                                </DialogClose>
                                <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md "
                                    onClick={() => navigate({ to: `/${identifier}/integrations`, search: { highlight: 'shopify' } })}
                                >
                                    {t("software_integration.connect")} {t("integrations.shopify.name")}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>
        </div>
    )
}
