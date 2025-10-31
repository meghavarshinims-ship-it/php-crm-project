import React, { useEffect, useState, useCallback } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import { getCompanyColumns } from "./components/CompanyColumns"
import QmiTableToolbar from "./components/CompanyTableToolbar"
import Pagination from "@/components/pagination/pagination"

function QmiTableSkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="p-0">
        <div className="flex items-center justify-between border-b p-4">
          <Skeleton className="h-8 w-40" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>

        <div className="grid grid-cols-6 gap-4 border-b px-6 py-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-4 w-20" />
          ))}
        </div>

        <div className="divide-y">
          {[...Array(6)].map((_, row) => (
            <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
              {[...Array(6)].map((_, col) => (
                <Skeleton key={col} className="h-4 w-24" />
              ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export interface Company {
  id: number
  name: string
  email: string
  contactPerson: string
  address: string
  phone: string
  resellerName: string
  package: string
  userCount: number
}

const CompanyListView: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [companies, setCompanies] = useState<Company[]>([])
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [perPage] = useState(10)

  useEffect(() => {
    setLoading(true)
    const timeout = setTimeout(() => {
      const staticData: Company[] = [
        {
          id: 1,
          name: "TechNova Solutions",
          email: "contact@technova.com",
          contactPerson: "Alice Johnson",
          address: "123 Innovation Drive, New York, USA",
          phone: "+1 555-1234",
          resellerName: "NextGen Resellers",
          package: "Enterprise",
          userCount: 120,
        },
        {
          id: 2,
          name: "BuildSmart Contractors",
          email: "info@buildsmart.io",
          contactPerson: "Michael Smith",
          address: "22 King Street, Toronto, Canada",
          phone: "+1 555-5678",
          resellerName: "PrimeTech Solutions",
          package: "Professional",
          userCount: 75,
        },
        {
          id: 3,
          name: "GreenWorld Energy",
          email: "support@greenworld.com",
          contactPerson: "Emma Brown",
          address: "77 Green Ave, London, UK",
          phone: "+44 20 9876 5432",
          resellerName: "EcoDistribute Ltd",
          package: "Starter",
          userCount: 40,
        },
        {
          id: 4,
          name: "SkyHigh Developments",
          email: "sales@skyhigh.com",
          contactPerson: "John Williams",
          address: "15 Cloud Street, Berlin, Germany",
          phone: "+49 30 223344",
          resellerName: "AeroTech Global",
          package: "Enterprise",
          userCount: 95,
        },
        {
          id: 5,
          name: "Oceanic Tech",
          email: "hello@oceanictech.com",
          contactPerson: "Sophia Davis",
          address: "89 Beach Rd, Sydney, Australia",
          phone: "+61 2 3344 5566",
          resellerName: "Pacific IT Resellers",
          package: "Business",
          userCount: 60,
        },
        {
          id: 6,
          name: "MetroBuild Group",
          email: "projects@metrobuild.com",
          contactPerson: "Liam Martinez",
          address: "300 Downtown Blvd, Chicago, USA",
          phone: "+1 555-9988",
          resellerName: "UrbanCloud Partners",
          package: "Professional",
          userCount: 80,
        },
      ]
      setCompanies(staticData)
      setLoading(false)
    }, 600)

    return () => clearTimeout(timeout)
  }, [])

  const handleDelete = useCallback((id: number) => {
    setCompanies((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const handleSearch = useCallback((query: string) => {
    setSearch(query.toLowerCase())
  }, [])

  const filteredCompanies = companies.filter(
    (c) =>
      c.name.toLowerCase().includes(search) ||
      c.email.toLowerCase().includes(search) ||
      c.contactPerson.toLowerCase().includes(search) ||
      c.address.toLowerCase().includes(search)
  )

  const paginatedData = filteredCompanies.slice((page - 1) * perPage, page * perPage)

  const companyColumns = React.useMemo(
    () => getCompanyColumns(handleDelete) as ColumnDef<Company, any>[],
    [handleDelete]
  )

  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none bg-white py-0 pt-1">
        <CardContent className="p-0">
          <QmiTableToolbar onSearch={handleSearch} />

          {loading ? (
            <QmiTableSkeleton />
          ) : filteredCompanies.length === 0 ? (
            <Card>
              <p className="py-6 text-center text-gray-500">No companies found</p>
            </Card>
          ) : (
            <CommonTable
              columns={companyColumns}
              data={paginatedData}
              disableRowClick
            />
          )}
        </CardContent>
      </Card>

      {filteredCompanies.length > 0 && (
        <Pagination
          page={page}
          total={filteredCompanies.length}
          pageSize={perPage}
          lastSize={Math.ceil(filteredCompanies.length / perPage)}
          onPageChange={setPage}
        />
      )}
    </>
  )
}

export default CompanyListView
