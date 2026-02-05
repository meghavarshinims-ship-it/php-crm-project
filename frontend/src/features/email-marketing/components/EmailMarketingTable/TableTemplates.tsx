"use client"

import React, { useState, useCallback, useMemo } from "react"
import { useParams } from "@tanstack/react-router"
import { ColumnDef } from "@tanstack/react-table"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import Pagination from "@/components/pagination/pagination"
import { getDocumentColumns, DocumentItem } from "./EmailTemplatesColumns"
import TableToolbar from "./TableToolbar"
import { useQuery } from "@tanstack/react-query"
import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator, } from "@/components/ui/breadcrumb"
import { Folder, List } from "lucide-react"
import axios from "axios"
import { useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

// 🧩 Fetch templates for a given folder
const fetchTemplatesByFolder = async (folderId: number, page: number, search: string, lang?: string) => {
  const { data } = await axios.get("/email-templates", {
    params: { 
      page, 
      name: search, 
      email_template_folder_id: folderId,
      lang
    },
  })
  return data
}

// 🧩 Fetch folder details (to display folder name)
const fetchFolderById = async (folderId: number) => {
  const { data } = await axios.get(`/email-template-folders/${folderId}`)
  return data
}

const DocumentListView: React.FC = () => {
  const { identifier, id } = useParams({ strict: false })
  const folderId = Number(id)

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const { i18n } = useTranslation()
  // const [activeTab, setActiveTab] = useState("Templates")

  // 📄 Fetch email templates for folder
  const {
    data: templatesData,
    isLoading: isTemplatesLoading,
    isError: isTemplatesError,
  } = useQuery({
    queryKey: ["email-templates", folderId, page, search, i18n.language],
    queryFn: () => fetchTemplatesByFolder(folderId, page, search, i18n.language),
    enabled: !!folderId,
  })

  // 📁 Fetch folder name for breadcrumb
  const {
    data: folderData,
    isLoading: isFolderLoading,
  } = useQuery({
    queryKey: ["email-folder", folderId],
    queryFn: () => fetchFolderById(folderId),
    enabled: !!folderId,
  })

  const folderName = folderData?.data?.name || "Loading..."

  // 🔗 Scoped URL: /nizar-ali/email-marketing
  const emailMarketingUrl = `/${identifier}/email-marketing`

  const handleSearch = useCallback((query: string) => {
    setSearch(query)
    setPage(1)
  }, [])

  const handleAdd = () => {
    alert("Add new email template")
  }

  const handleRefresh = () => {
    queryClient.invalidateQueries({
      queryKey: ["email-templates", folderId, page, search]
    })
  }


  // 🧾 Extract data from templates API response
  const templates = templatesData?.data || []
  const total = templatesData?.meta?.total || 0
  const perPage = templatesData?.meta?.per_page || 10
  const lastPage = templatesData?.meta?.last_page || 1

  const queryClient = useQueryClient()

  // 📊 Columns
  // const documentColumns = useMemo(
  //   () => getDocumentColumns({ folderId, onDelete: undefined }) as ColumnDef<DocumentItem, any>[],
  //   [folderId]
  // )
  const documentColumns = useMemo(
      () => getDocumentColumns({ folderId, onDelete: handleRefresh }) as ColumnDef<DocumentItem, any>[],
      [folderId, page, search]
  )
    const { t } = useTranslation();

  function EmailTemplatesTableSkeleton() {
      return (
          <div className="divide-y">
              {[...Array(3)].map((_, row) => (
                  <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
                      {[...Array(3)].map((_, col) => (
                          <Skeleton key={col} className="h-4 w-24" />
                      ))}
                  </div>
              ))}
          </div>
      );
  }

  return (
    <>
      <PageHeader className="border-b" showBackButton>{t("email_template.email_marketing")}</PageHeader>
      <Main className='pt-3 pl-2 pr-2 lg:pl-0 lg:pr-1 h-screen bg-white'>
          <div className="space-y-6 rounded-md bg-white">
              <div className="space-y-1 rounded-md bg-white pb-10">
                  {/* <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                      <TabsList className="grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-9 shadow-none py-0 rounded-none px-0">
                          <TabsTrigger value="Templates" className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6">
                              Templates
                          </TabsTrigger> */}

                          {/* <TabsTrigger value="Statistics" className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6">
                              Statistics
                          </TabsTrigger> */}
                      {/* </TabsList> */}

                      {/* <TabsContent value="Templates"> */}
                          <Breadcrumb className="bg-[#F0F1FE] px-3 lg:px-5 py-3 rounded-[5px] ml-0 lg:ml-3 mr-0 md:mr-4">
                              <BreadcrumbList className="flex-wrap">
                                  <BreadcrumbItem>
                                      <BreadcrumbLink href={emailMarketingUrl} className="hover:text-(--crm-btn-color)">
                                          <div className="flex gap-2 items-center flex-shrink-0">
                                              <Folder className="h-4 w-4" />
                                              {isFolderLoading ?t("common.loading") : folderName}
                                          </div>
                                      </BreadcrumbLink>
                                  </BreadcrumbItem>
                                  <BreadcrumbSeparator />
                                  <BreadcrumbItem>
                                      <div className="flex gap-2 items-center text-[var(--crm-btn-color)]">
                                          <List className="h-4 w-4" />
                                      {t("email_template.template_lists")}
                                      </div>
                                  </BreadcrumbItem>
                              </BreadcrumbList>
                          </Breadcrumb>

                          {/* <TableTemplates /> */}

                          {/* 🔍 Toolbar (Search + Add button) */}
                          <TableToolbar search={search} onSearch={handleSearch} onAdd={handleAdd} folderId={folderId} />

                          {/* 🧾 Table */}
                          {isTemplatesLoading ? (
                            <div className="pl-0 lg:pl-3 pr-0 md:pr-4 mt-3">
                              <div className="border rounded-md">
                                  <div className="bg-[#F3F4F8] h-[50px] border-b">
                                      <div className="grid grid-cols-6 gap-4 px-6 py-3">
                                          {[...Array(6)].map((_, i) => (
                                              <Skeleton key={i} className="h-4 w-20" />
                                          ))}
                                      </div>
                                  </div>
                                  <EmailTemplatesTableSkeleton />
                              </div>
                            </div>
                          ) : isTemplatesError ? (
                            <Card>
                              <p className="py-6 text-center text-red-500">
                                {t("email_template.failed_message")}
                              </p>
                            </Card>
                          ) : (
                            <div className="pl-0 lg:pl-3 pr-0 md:pr-4 pt-3">
                              <CommonTable 
                                columns={documentColumns} 
                                data={templates} 
                                disableRowClick 
                                emptyState={
                                  <p className="text-center text-gray-500 py-6 text-[15px]">
                                    {t("email_template.no_template")}
                                  </p>
                                }
                              />
                            </div>
                          )}

                          {/* 📄 Pagination */}
                          {templates.length > 0 && (
                            <Pagination
                              page={page}
                              total={total}
                              pageSize={perPage}
                              lastSize={lastPage}
                              onPageChange={setPage}
                            />
                          )}

                      {/* </TabsContent> */}

                      {/* <TabsContent value="Statistics">
                          <h3 className="p-4 text-gray-700">
                              Statistics
                          </h3>
                      </TabsContent> */}
                  {/* </Tabs> */}
              </div>
          </div>
      </Main>
    </>
  )
}

export default DocumentListView
