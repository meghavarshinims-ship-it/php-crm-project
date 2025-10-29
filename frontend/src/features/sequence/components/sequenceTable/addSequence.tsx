import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export default function EmailActionForm({ setDrawerOpen }: { setDrawerOpen: (v: boolean) => void }) {
    const [activeField, setActiveField] = useState<"cc" | "bcc" | null>(null);

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex justify-between items-center border-b pb-3 mb-3 sticky top-0 bg-white z-20">
                <h2 className="text-lg font-semibold">Add Email Action</h2>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDrawerOpen(false)}
                    className="text-gray-600 hover:text-gray-800"
                >
                    ✕
                </Button>
            </div>

            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto pr-2">
                <form className="flex flex-col gap-5 pb-8">
                    {/* Action Name */}
                    <div>
                        <Label className="text-sm font-medium mb-1 block">
                            Action Name <span className="text-red-500">*</span>
                        </Label>
                        <Input type="text" placeholder="Thank You Email!" className="w-full" />
                    </div>

                    {/* From Name */}
                    <div>
                        <Label className="text-sm font-medium mb-1 block">From Name</Label>
                        <Input type="text" placeholder="From Name" className="w-full" />
                        <p className="text-xs text-gray-500 mt-1">
                            If “From Name” and “From Email” fields are empty then Email will be sent using Default
                            Values.
                        </p>
                    </div>

                    {/* From Email */}
                    <div>
                        <Label className="text-sm font-medium mb-1 block">From Email</Label>
                        <Input type="email" placeholder="From Email" className="w-full" />
                    </div>

                    {/* CC / BCC Buttons */}
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                setActiveField(activeField === "cc" ? null : "cc")
                            }
                            className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${activeField === "cc" ? "bg-gray-200" : "bg-white"
                                }`}
                        >
                            Cc
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                setActiveField(activeField === "bcc" ? null : "bcc")
                            }
                            className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${activeField === "bcc" ? "bg-gray-200" : "bg-white"
                                }`}
                        >
                            Bcc
                        </Button>
                    </div>

                    {/* Conditional CC/BCC */}
                    {activeField === "cc" && (
                        <div className="transition-all">
                            <Label className="text-sm font-medium mb-1 block">Cc</Label>
                            <Input
                                type="email"
                                placeholder="Enter Cc emails (comma separated)"
                                className="w-full"
                            />
                        </div>
                    )}

                    {activeField === "bcc" && (
                        <div className="transition-all">
                            <Label className="text-sm font-medium mb-1 block">Bcc</Label>
                            <Input
                                type="email"
                                placeholder="Enter Bcc emails (comma separated)"
                                className="w-full"
                            />
                        </div>
                    )}

                    {/* Subject */}
                    <div>
                        <Label className="text-sm font-medium mb-1 block">
                            Subject <span className="text-red-500">*</span>
                        </Label>
                        <Input type="text" placeholder="Thank You!" className="w-full" />
                        <p className="text-xs text-gray-500 mt-1">
                            Subject line is mandatory in email action. If empty, the subject line of the template
                            will be used.
                        </p>
                    </div>

                    {/* Templates */}
                    <div>
                        <Label className="text-sm font-medium mb-1 block">Templates</Label>
                        <Select>
                            <SelectTrigger className="w-full bg-white border-gray-300">
                                <SelectValue placeholder="Select Template" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectItem value="thankyou">Thank You Email</SelectItem>
                                    <SelectItem value="welcome">Welcome Email</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Template Preview */}
                    <div className="border rounded-md p-4 bg-gray-50">
                        <img
                            src="https://i.ibb.co/fQvJvCJ/email-template-preview.png"
                            alt="Template Preview"
                            className="rounded-md border mb-2"
                        />
                        <div className="text-xs text-gray-600">
                            <p>
                                Created On: <span className="font-medium">November 26, 2024 11:09 PM</span>
                            </p>
                            <p>
                                Updated On: <span className="font-medium">November 26, 2024 11:36 PM</span>
                            </p>
                        </div>
                    </div>

                    {/* Sync Edits Toggle */}
                    <div className="flex items-start gap-2">
                        <input type="checkbox" id="sync-edits" className="mt-1 accent-blue-600" />
                        <Label htmlFor="sync-edits" className="text-sm text-gray-700 leading-tight">
                            <span className="font-medium">Sync Edits to Template</span>
                            <br />
                            <span className="text-xs text-gray-500">
                                When enabled, any changes made in this workflow email will automatically sync with
                                the linked template and vice versa.
                            </span>
                        </Label>
                    </div>

                    {/* Linked Template */}
                    <div>
                        <Label className="text-sm font-medium mb-1 block">Linked Template</Label>
                        <div className="bg-blue-50 border border-blue-200 rounded-md p-2 text-sm text-blue-600 cursor-pointer hover:underline">
                            Thank You Email
                        </div>
                    </div>

                    {/* Add Attachments (File Input) */}
                    <div className="border-t pt-3">
                        <Label className="text-sm font-medium mb-2 block">Add Attachments</Label>
                        <input
                            type="file"
                            multiple
                            className="w-full border border-gray-300 text-sm rounded-md cursor-pointer px-3 py-2 file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                    </div>

                    {/* Test Emails */}
                    <div className="flex flex-col gap-2">
                        <Label className="text-sm font-medium mb-1 block">
                            Test Emails <span className="text-red-500">*</span>
                        </Label>
                        <div className="flex gap-2">
                            <Input type="text" placeholder="Enter test email" className="w-full" />
                            <Button className="bg-blue-600 text-white hover:bg-blue-700">
                                Send Test Mail
                            </Button>
                        </div>
                    </div>
                </form>
            </div>

            {/* Fixed Footer */}
            <div className="border-t pt-3 flex justify-between items-center bg-white sticky bottom-0 mt-auto z-20">
                <Button variant="destructive" className="bg-red-500 hover:bg-red-600 text-white">
                    Delete
                </Button>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setDrawerOpen(false)}>
                        Cancel
                    </Button>
                    <Button className="bg-blue-600 text-white hover:bg-blue-700">
                        Save Action
                    </Button>
                </div>
            </div>
        </div>
    );
}
