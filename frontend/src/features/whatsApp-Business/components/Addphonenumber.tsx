import { Button } from "@/components/ui/button";
import React, { useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const AddPhoneNumberDialog: React.FC<any> = ({ open, setOpen }: any) => {
    const [displayName, setDisplayName] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [error, setError] = useState("");

    const handleVerify = () => {
        // Minimal validation
        if (!phoneNumber || phoneNumber.length < 10) {
            setError("Please enter a valid phone number.");
            return;
        }
        setError("");
        // Your verification logic here
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="max-w-[400px]  rounded-xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">

                        Configure Phone Number
                    </DialogTitle>
                    <p className="text-sm text-gray-600">
                        You can choose a number from the system or use a pre-existing WhatsApp number.&nbsp;
                        <a href="#" className="text-[#5188F5] underline">Learn more about using pre-existing number.</a>
                    </p>
                </DialogHeader>

                <div className="rounded-md border bg-[#FFF7EC] px-4 py-3 my-3 flex items-center gap-3">
                    {/* <img src={warningIcon} alt="Warning" className="w-5 h-5" /> */}
                    <span className="text-[#b54608] text-base font-semibold">
                        Once you connect your WhatsApp here, you will no longer be able to use it on the WhatsApp mobile app
                    </span>
                </div>

                <div className="mt-3 mb-1">
                    <p className="text-gray-800 text-sm font-semibold">
                        Your display name should match your business name and adhere to WhatsApp Business display name guidelines.
                        <a href="#" className="text-[#5188F5] underline ml-1">Learn more about display name guidelines</a>
                    </p>
                </div>

                <input
                    type="text"
                    placeholder="Business display name"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 mt-2 mb-1 text-sm font-semibold"
                    maxLength={40}
                />

                <label className="mt-4 text-gray-700 text-sm font-semibold">
                    Add your own phone number
                </label>
                <div className="flex items-center gap-2 mt-2 relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2">
                        {/* <img src={globeIcon} alt="Globe" className="w-5 h-5" /> */}
                    </div>
                    <input
                        type="text"
                        placeholder="1 (555) 000-0000"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className={`w-full border ${error ? "border-red-500" : "border-gray-300"} rounded-lg pl-10 pr-3 py-2 text-base`}
                    />
                </div>
                {error && <p className="text-red-600 text-xs mt-1 ml-2">{error}</p>}

                <DialogFooter className="mt-6 flex gap-2">
                    <DialogClose asChild>
                        <Button variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                    </DialogClose>
                    <Button
                        className="bg-[#2970FF] text-white px-6 py-2 rounded-lg font-semibold"
                        onClick={handleVerify}
                    >
                        Proceed to verify
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
export default AddPhoneNumberDialog;