import { PipelineForm } from "../common/PipelineForm"


type AddPipelineProps = {
    isEdit?: boolean
    trigger?: React.ReactNode
    refreshData?: () => void
}

export function AddPipeline({ isEdit = false, refreshData }: AddPipelineProps) {

    return (
        <div className="space-y-4 max-h-[90vh]">
            <PipelineForm isEdit={isEdit} refreshData={refreshData} />
        </div>
    )
}
