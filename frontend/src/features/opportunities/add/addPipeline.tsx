import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AlertCircle, Trash2 } from "lucide-react"
import { CreatePiplines, getByIdPipelines, updatePipeline, } from "@/api/Opportunity"
import { toast } from "sonner"
import { AxiosError } from "axios"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { Pipeline } from "@/types/opportunities"
import { useNavigate, useParams } from "@tanstack/react-router"

type Stage = {
    id: number
    name: string
    hidePie: boolean
    hideFunnel: boolean
    isInitial: boolean
}

type AddPipelineProps = {
    editData?: Pipeline | null
    isEdit?: boolean
    trigger?: React.ReactNode
    refreshData?: () => void
}

export function AddPipeline({ editData = null, isEdit = false, refreshData }: AddPipelineProps) {
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const setIsAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.setIsAnyThingChangedInOpportunities)
    const [open, setOpen] = useState(false)
    const [pipelineName, setPipelineName] = useState("")
    const [stages, setStages] = useState<Stage[]>([
        { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
    ])
    // const [visibleFunnel, setVisibleFunnel] = useState(true)
    // const [visiblePie, setVisiblePie] = useState(false)
    const [loading, setLoading] = useState(false)
    const [nameError, setNameError] = useState<string | null>(null);
    const [stageError, setStageError] = useState<string | null>(null);

    useEffect(() => {
        const fetchPipelineData = async () => {
            if (isEdit && editData && open) {
                try {
                    setLoading(true);
                    const data = await getByIdPipelines(editData.id);
                    setPipelineName(data.name || "");
                    const formattedStages = data.stages?.map((stage: Stage, index: number) => ({
                        id: stage.id || index + 1,
                        name: stage.name || "",
                        hidePie: false,
                        hideFunnel: false,
                        isInitial: index === 0
                    })) || [{ id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true }];
                    setStages(formattedStages);
                } catch (error) {
                    toast.error("Failed to load pipeline data");
                } finally {
                    setLoading(false);
                }
            }
        };
        fetchPipelineData();
    }, [isEdit, editData, open]);

    const resetForm = () => {
        setPipelineName("")
        setStages([
            { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
        ])
        // setVisibleFunnel(true)
        // setVisiblePie(false)
        setNameError(null)
        setStageError(null)
    }

    const handleAddStage = () => {
        const newStage = {
            id: stages.length + 1,
            name: '',
            hidePie: false,
            hideFunnel: false,
            isInitial: false
        };
        setStages([...stages, newStage]);
        // setStages([...stages, { id: Date.now(), name: "", hidePie: false, hideFunnel: false, isInitial: true }])
    }

    const handleDeleteStage = (id: number) => {
        setStages(stages.filter((stage) => stage.id !== id))
    }

    const handleSubmit = async () => {
        let hasError = false;

        if (!pipelineName.trim()) {
            setNameError("Pipeline name is required.");
            hasError = true;
        } else {
            setNameError(null);
        }

        const validStages = stages.filter(stage => stage.name.trim() !== "");

        if (validStages.length === 0) {
            setStageError("At least one stage name is required.");
            hasError = true;
        } else {
            setStageError(null);
        }

        if (hasError) return;

        const payload = isEdit
            ? {
                name: pipelineName.trim(),
                stages: validStages.map(stage => ({
                    id: stage.id,
                    name: stage.name.trim(),
                })),
            }
            : {
                name: pipelineName.trim(),
                stages: validStages.map(stage => stage.name.trim()),
            };

        setLoading(true);

        try {
            if (isEdit && editData) {
                await updatePipeline(editData.id, payload);
                toast.success("Pipeline updated successfully", { duration: 3000 });
            } else {
                await CreatePiplines(payload);
                toast.success("Pipeline added successfully", { duration: 3000 });
            }

            setOpen(false);
            resetForm();
            setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities);
        } catch (error) {
            const err = error as AxiosError<any>;
            console.error(`Failed to ${isEdit ? 'update' : 'create'} pipeline:`, err);

            const responseMessage =
                err.response?.data?.message || "Something went wrong while submitting the form.";

            const fieldErrors = err.response?.data?.errors;

            if (fieldErrors && typeof fieldErrors === "object") {
                const messages = Object.values(fieldErrors)
                    .flat()
                    .filter((msg): msg is string => typeof msg === "string");

                if (messages.length > 0) {
                    messages.forEach((msg) => toast.error(msg));
                } else {
                    toast.error(responseMessage, { duration: 3000 });
                }
            } else {
                toast.error(responseMessage, { duration: 3000 });
            }
        } finally {
            setLoading(false);
            refreshData?.();
            navigate({ to: `/${identifier}/opportunities` });
        }
    };

    return (
        <div className="space-y-4 max-h-[90vh]">
            {/* <div>
                <div>{isEdit ? 'Edit Pipeline' : 'Add Pipeline'}</div>
            </div> */}
            {loading && (
                <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center rounded-2xl">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                    <p className="mt-2 text-gray-600 text-sm">
                        {isEdit ? 'Updating' : 'Submitting'} pipeline data...
                    </p>
                </div>
            )}

            <div className="space-y-4 overflow-y-auto max-h-[70vh] p-2">
                <div className="space-y-2">
                    <Label>Pipeline Name</Label>
                    <Input
                        placeholder="Enter Pipeline Name"
                        value={pipelineName}
                        onChange={(e) => {
                            setPipelineName(e.target.value);
                            setNameError(null);
                        }}
                    />
                    {nameError && (
                        <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                            <AlertCircle className="w-4 h-4" />
                            {nameError}
                        </p>
                    )}
                </div>

                <div className="flex items-end w-full gap-2">
                    <div className="space-y-4 w-2/3">
                        {stages.map((stage, index) => (
                            <div key={stage.id} className="flex flex-col sm:flex-row items-start sm:items-end gap-2 sm:gap-4 w-full">
                                <div className="flex-1 space-y-2 w-full">
                                    <Label>Stage Name</Label>
                                    <Input
                                        placeholder="Enter Stage Name"
                                        value={stage.name}
                                        required
                                        onChange={(e) =>
                                            setStages(
                                                stages.map((s) =>
                                                    s.id === stage.id ? { ...s, name: e.target.value } : s
                                                )
                                            )
                                        }
                                    />
                                    {index === 0 && stageError && (
                                        <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                                            <AlertCircle className="w-4 h-4" />
                                            {stageError}
                                        </p>
                                    )}
                                </div>

                                {stages.length > 1 && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="mt-6 text-red-500 hover:text-red-600 items-center"
                                        onClick={() => handleDeleteStage(stage.id)}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                        Delete
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                    <Button variant="ghost" className="flex items-center gap-2 w-full sm:w-auto" onClick={handleAddStage}>
                        <img src="/images/pipeline/addpipline.svg" alt="add-pipline" /> Add Stage
                    </Button>
                </div>


                {/* <div className="flex items-center gap-6 mt-4">
                    <div className="flex items-center gap-2">
                        <Switch checked={visibleFunnel} onCheckedChange={setVisibleFunnel} />
                        <span className="text-sm">Visible in Funnel chart</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Switch checked={visiblePie} onCheckedChange={setVisiblePie} />
                        <span className="text-sm">Visible in Pie chart</span>
                    </div>
                </div> */}
            </div>
            <div className="flex justify-end gap-2">
                <Button variant="outline"
                    onClick={() => {
                        setOpen(false);
                        resetForm();
                        navigate({ to: `/${identifier}/opportunities` });
                    }}
                    className="w-[155px] h-[48px]"
                >
                    Cancel
                </Button>
                <Button onClick={handleSubmit} className="w-[155px] h-[48px] bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]">
                    {isEdit ? 'Update' : 'Submit'}
                </Button>
            </div>
        </div>
    )
}
