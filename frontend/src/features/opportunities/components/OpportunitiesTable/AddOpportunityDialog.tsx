import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { ChevronDown } from "lucide-react"

export function AddOpportunityDialog({ type }: any) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="default" size="icon" className={`hover:bg-gray-400 hover:shadow ${type === "grid" ? "w-auto" : ""} px-4`}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M7.00008 12.8333C10.2217 12.8333 12.8334 10.2216 12.8334 6.99996C12.8334 3.7783 10.2217 1.16663 7.00008 1.16663C3.77842 1.16663 1.16675 3.7783 1.16675 6.99996C1.16675 10.2216 3.77842 12.8333 7.00008 12.8333ZM7.43758 5.24996C7.43758 5.00833 7.24171 4.81246 7.00008 4.81246C6.75846 4.81246 6.56258 5.00833 6.56258 5.24996L6.56258 6.56247H5.25008C5.00846 6.56247 4.81258 6.75835 4.81258 6.99997C4.81258 7.2416 5.00846 7.43747 5.25008 7.43747H6.56258V8.74996C6.56258 8.99158 6.75846 9.18746 7.00008 9.18746C7.24171 9.18746 7.43758 8.99158 7.43758 8.74996L7.43758 7.43747H8.75008C8.99171 7.43747 9.18758 7.2416 9.18758 6.99997C9.18758 6.75835 8.99171 6.56247 8.75008 6.56247H7.43758V5.24996Z"
                            fill="white"
                        />
                    </svg>
                    {type === 'grid' ? 'Add Opportunity': ''}
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-[980px] w-[50vw] p-0 overflow-hidden rounded-2xl">
                <div className="grid h-[95vh] grid-rows-[auto,1fr,auto]">
                    <div className="px-6 pt-6 pb-2">
                        <DialogHeader className="items-start">
                            <DialogTitle className="text-2xl font-semibold">Add Opportunity</DialogTitle>
                        </DialogHeader>
                    </div>
                    {/* <div className="border-t" /> */}

                    <div className="px-6 overflow-y-auto">
                        <section className="py-2">
                            <h3 className="font-semibold text-foreground mb-4 border-b-2 border-gray-200 pb-1">Contact Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>
                                        Primary Contact Name<span className="text-red-500">*</span>
                                    </Label>
                                    <Input placeholder="Enter Primary Contact Name" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Primary Email</Label>
                                    <Input placeholder="Enter Primary Email" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Primary Phone No</Label>
                                    <div className="flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300">
                                        <div className="flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[60px] bg-[#f8fafc]">
                                            <img
                                                src="/images/clientdetail/flagIcon.svg"
                                                alt="US Flag"
                                                className="w-5 h-5 object-contain"
                                            />
                                            <ChevronDown className="w-3 h-3 text-gray-500" />
                                        </div>

                                        <input
                                            type="tel"
                                            inputMode="numeric"
                                            placeholder="Enter Primary Phone No"
                                            className="w-full px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none border-none"
                                        />
                                    </div>
                                </div>

                            </div>
                        </section>


                        <section className="py-6">
                            <h3 className="font-semibold text-foreground mb-4 border-b-2 border-gray-200 pb-1">Opportunity Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>
                                        Opportunity Name<span className="text-red-500">*</span>
                                    </Label>
                                    <Input placeholder="Enter Opportunity Name" />
                                </div>

                                <div className="space-y-2">
                                    <Label>Pipeline</Label>
                                    <Select>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Pipeline" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                <SelectLabel>Pipelines</SelectLabel>
                                                <SelectItem value="sales">Sales</SelectItem>
                                                <SelectItem value="marketing">Marketing</SelectItem>
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label>Stage</Label>
                                    <Select>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Stage" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="new">New</SelectItem>
                                            <SelectItem value="negotiation">Negotiation</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label>Status</Label>
                                    <Select>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="open">Open</SelectItem>
                                            <SelectItem value="closed">Closed</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label>Value</Label>
                                    <Input placeholder="Enter Value" />
                                </div>

                                <div className="space-y-2">
                                    <Label>Owner</Label>
                                    <Select>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Owner" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="john">John</SelectItem>
                                            <SelectItem value="jane">Jane</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label>Followers</Label>
                                    <Select>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Followers" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="team1">Team 1</SelectItem>
                                            <SelectItem value="team2">Team 2</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label>Business Name</Label>
                                    <Input placeholder="Enter Business Name" />
                                </div>

                                <div className="space-y-2">
                                    <Label>Source</Label>
                                    <Input placeholder="Enter Source" />
                                </div>

                                <div className="space-y-2">
                                    <Label>Tags</Label>
                                    <Select>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Tags" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="hot">Hot</SelectItem>
                                            <SelectItem value="warm">Warm</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label>Industry Type</Label>
                                    <Select>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Industry Type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="tech">Tech</SelectItem>
                                            <SelectItem value="finance">Finance</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </section>
                    </div>

                    <div className="px-6 py-2 bg-background flex justify-end gap-3">
                        <DialogClose asChild>
                            <Button variant="outline" className="px-6">Cancel</Button>
                        </DialogClose>
                        <Button className="px-6">Create</Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
