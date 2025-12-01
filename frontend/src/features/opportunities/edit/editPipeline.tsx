// import { useSearch } from "@tanstack/react-router"
import { PipelineForm } from "../common/PipelineForm"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"

type AddPipelineProps = {
    pipelineToEdit?: any,
    refreshData: () => void
}

const EditPipeline = ({refreshData}: AddPipelineProps) => {
  // const { id, contact_id }: any = useSearch({ from: '/$identifier/_authenticated/opportunities/edit/opportunity' })
  const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline)
  return (
    <PipelineForm isEdit={true} editDataId={selectedPipeline} refreshData={refreshData} />
  )
}

export default EditPipeline