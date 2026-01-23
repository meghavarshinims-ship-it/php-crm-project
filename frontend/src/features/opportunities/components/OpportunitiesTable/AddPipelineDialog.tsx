import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
// import { Switch } from "@/components/ui/switch"
import { AlertCircle, CirclePlus, Trash2 } from "lucide-react"
import { CreatePiplines, getByIdPipelines, updatePipeline, } from "@/api/Opportunity"
import { toast } from "sonner"
import { AxiosError } from "axios"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { Pipeline } from "@/types/opportunities"
import { useTranslation } from "react-i18next"

type Stage = {
    id: number
    name: string
    hidePie: boolean
    hideFunnel: boolean
    isInitial: boolean
}

type AddPipelineDialogProps = {
    editData?: Pipeline | null
    isEdit?: boolean
    trigger?: React.ReactNode
    refreshData?: () => void
}

export function AddPipelineDialog({ editData = null, isEdit = false, trigger, refreshData }: AddPipelineDialogProps) {
    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const setIsAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.setIsAnyThingChangedInOpportunities)
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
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
    const { t } = useTranslation();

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
                    toast.error(t("opportunities.pipeline_load_failed"), { duration: 3000 });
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
                toast.success(t("opportunities.pipeline_updated_successfully"), { duration: 3000 });
            } else {
                const newPipeline = await CreatePiplines(payload);
                toast.success(t("opportunities.pipeline_added_successfully"), { duration: 3000 });
                if (newPipeline && newPipeline.id) {
                    setSelectedPipeline(newPipeline.id);
                }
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
                    messages.forEach((msg) => toast.error(msg, { duration: 3000 }));
                } else {
                    toast.error(responseMessage, { duration: 3000 });
                }
            } else {
                toast.error(responseMessage, { duration: 3000 });
            }
        } finally {
            setLoading(false);
            refreshData?.();
        }
    };

    const defaultTrigger = (
        <Button variant="default" size="icon" className='hover:bg-[var(--crm-btnHover-color)] bg-[var(--crm-btn-color)] hover:shadow'>
            <CirclePlus className="h-4 w-4" />
        </Button>
    )

    return (
        <Dialog
            open={open}
            onOpenChange={(open) => {
                setOpen(open);
                if (!open) {
                    resetForm();
                }
            }}
        >
            <DialogTrigger asChild>
                {trigger || defaultTrigger}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[980px] w-[50vw] rounded-2xl max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>{isEdit ? t('common.edit_pipeline') : t('common.add_pipeline')}</DialogTitle>
                </DialogHeader>
                {loading && (
                    <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center rounded-2xl">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                        <p className="mt-2 text-gray-600 text-sm">
                            {isEdit ? t('common.updating') : t('common.submitting')} {t('common.pipeline_data')}
                        </p>
                    </div>
                )}

                <div className="space-y-4 overflow-y-auto max-h-[60vh] p-2">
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
                            <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                <AlertCircle className="w-4 h-4" />
                                {nameError}
                            </p>
                        )}
                    </div>

                    {stages.map((stage, index) => (
                        <div key={stage.id} className="flex flex-col sm:flex-row items-start sm:items-end gap-2 sm:gap-4">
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
                                    {t("common.delete")}
                                </Button>
                            )}
                        </div>
                    ))}

                    <Button variant="ghost" className="flex items-center gap-2 w-full sm:w-auto" onClick={handleAddStage}>
                        <img src="/images/pipeline/addpipline.svg" alt="add-pipline" /> Add Stage
                    </Button>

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

                <DialogFooter className="flex flex-col sm:flex-row justify-end gap-2 w-full">
                    <Button variant="outline"
                        onClick={() => {
                            setOpen(false);
                            resetForm();
                        }}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit}>
                        {isEdit ? 'Update' : 'Submit'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
