import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import SequenceTable from "./components/sequenceTable"

//import React from 'react'

export default function CreateSequence() {
  return (
    <>
      <PageHeader>Sequence</PageHeader>
      <Main className='pt-3  pl-2 pr-2 lg:pl-0 lg:pr-1 h-screen bg-white'>
        <SequenceTable />
      </Main>
    </>
  )
}
