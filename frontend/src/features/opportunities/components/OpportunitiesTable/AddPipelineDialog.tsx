import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { Trash2 } from "lucide-react"
import { CreatePiplines } from "@/api/Opportunity"

type Stage = {
    id: number
    name: string
    hidePie: boolean
    hideFunnel: boolean
    isInitial: boolean
}

export function AddPipelineDialog() {
    const [open, setOpen] = useState(false)
    const [pipelineName, setPipelineName] = useState("")
    const [stages, setStages] = useState<Stage[]>([
        { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
    ])
    const [visibleFunnel, setVisibleFunnel] = useState(true)
    const [visiblePie, setVisiblePie] = useState(false)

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

        try {
            const result = await CreatePiplines(payload);
            console.log("Pipeline created:", result);
            setOpen(false);
            setPipelineName("");
            setStages([
                { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
            ]);
            setVisibleFunnel(true);
            setVisiblePie(false);
        } catch (error) {
            console.error("Failed to create pipeline:", error);
            // Optionally show error toast or message
        }
    }


    return (
        <Dialog
            open={open}
            onOpenChange={(open) => {
                setOpen(open);
                if (!open) {
                    setStages([
                        { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
                    ]);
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

                <div className="space-y-4 overflow-y-auto max-h-[60vh] pr-2">
                    <div className="space-y-2">
                        <Label>Pipeline Name</Label>
                        <Input
                            placeholder="Enter Pipeline Name"
                            value={pipelineName}
                            onChange={(e) => setPipelineName(e.target.value)}
                        />
                    </div>

                    {stages.map((stage) => (
                        <div key={stage.id} className="flex flex-col sm:flex-row items-start sm:items-end gap-2 sm:gap-4">
                            <div className="flex-1 space-y-2 w-full">
                                <Label>Stage Name</Label>
                                <Input
                                    placeholder="Enter Stage Name"
                                    value={stage.name}
                                    onChange={(e) =>
                                        setStages(
                                            stages.map((s) =>
                                                s.id === stage.id ? { ...s, name: e.target.value } : s
                                            )
                                        )
                                    }
                                />
                            </div>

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
                        }}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit}>Submit</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
