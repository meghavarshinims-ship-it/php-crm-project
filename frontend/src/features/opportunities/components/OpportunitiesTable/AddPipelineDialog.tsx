import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { AlertCircle, Trash2 } from "lucide-react"
import { CreatePiplines } from "@/api/Opportunity"
import { toast } from "sonner"
import { AxiosError } from "axios"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"

type Stage = {
    id: number
    name: string
    hidePie: boolean
    hideFunnel: boolean
    isInitial: boolean
}

export function AddPipelineDialog() {
    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const setIsAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.setIsAnyThingChangedInOpportunities)
    const [open, setOpen] = useState(false)
    const [pipelineName, setPipelineName] = useState("")
    const [stages, setStages] = useState<Stage[]>([
        { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
    ])
    const [visibleFunnel, setVisibleFunnel] = useState(true)
    const [visiblePie, setVisiblePie] = useState(false)
    const [loading, setLoading] = useState(false)
    const [nameError, setNameError] = useState<string | null>(null);
    const [stageError, setStageError] = useState<string | null>(null);


    const handleAddStage = () => {
        const newStage = {
            id: Date.now(),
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

        const hasValidStage = stages.length > 0 && stages.some(stage => stage.name.trim() !== "");

        if (!hasValidStage) {
            setStageError("At least one stage name is required.");
            hasError = true;
        } else {
            setStageError(null);
        }

        if (hasError) return;

        const payload = {
            name: pipelineName,
            // visibleInFunnel: visibleFunnel,
            // visibleInPie: visiblePie,
            // stages: stages.map(stage => ({
            // name: stage.name,
            // hidePie: stage.hidePie,
            // hideFunnel: stage.hideFunnel
            // }))
            stages: stages.map(stage => stage.name)
        }
        setLoading(true)
        try {
            await CreatePiplines(payload);
            setOpen(false);
            setPipelineName("");
            setStages([
                { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
            ]);
            setVisibleFunnel(true);
            setVisiblePie(false);
            setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities)
            toast.success("Pipeline added successfully", { duration: 3000 })
        } catch (error) {
            const err = error as AxiosError<any>;
            console.error("Failed to create pipeline:", err);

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
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(open) => {
                setOpen(open);
                if (!open) {
                    setStages([
                        { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
                    ]);
                    setNameError("")
                    setStageError("")
                }
            }}
        >

            <DialogTrigger asChild>
                <Button variant="default" size="icon" className='hover:bg-gray-400 hover:shadow' onClick={() => { }}>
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
            </DialogTrigger>
            <DialogContent className="sm:max-w-[980px] w-[50vw] rounded-2xl max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>Add Pipeline</DialogTitle>
                </DialogHeader>
                {loading && (
                    <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                        <p className="mt-2 text-gray-600 text-sm">Submitting pipeline data...</p>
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
                            <p className="flex items-center gap-1 text-sm text-destructive mt-1">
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
                            {/* <div className="flex flex-row gap-2 mt-6">
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        checked={stage.hidePie}
                                        onCheckedChange={(checked) =>
                                            setStages(
                                                stages.map((s) =>
                                                    s.id === stage.id ? { ...s, hidePie: !!checked } : s
                                                )
                                            )
                                        }
                                    />
                                    <span className="text-xs">Hide from Pie Chart</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        checked={stage.hideFunnel}
                                        onCheckedChange={(checked) =>
                                            setStages(
                                                stages.map((s) =>
                                                    s.id === stage.id ? { ...s, hideFunnel: !!checked } : s
                                                )
                                            )
                                        }
                                    />
                                    <span className="text-xs">Hide from Funnel Chart</span>
                                </div>
                            </div> */}

                            {!stage.isInitial &&
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="mt-6 text-red-500 hover:text-red-600 items-center
                                "
                                    onClick={() => handleDeleteStage(stage.id)}
                                >
                                    <Trash2 className="w-4 h-4" />
                                    Delete
                                </Button>
                            }

                        </div>
                    ))}

                    <Button variant="ghost" className="flex items-center gap-2 w-full sm:w-auto" onClick={handleAddStage}>
                        <img src="/images/pipeline/addpipline.svg" alt="add-pipline" /> Add Stage
                    </Button>

                    <div className="flex items-center gap-6 mt-4">
                        <div className="flex items-center gap-2">
                            <Switch checked={visibleFunnel} onCheckedChange={setVisibleFunnel} />
                            <span className="text-sm">Visible in Funnel chart</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Switch checked={visiblePie} onCheckedChange={setVisiblePie} />
                            <span className="text-sm">Visible in Pie chart</span>
                        </div>
                    </div>
                </div>

                <DialogFooter className="flex flex-col sm:flex-row justify-end gap-2 w-full">
                    <Button variant="outline"
                        onClick={() => {
                            setOpen(false);
                            setStages([
                                { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
                            ]);
                            setNameError("")
                            setStageError("")
                        }}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit}>Submit</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
