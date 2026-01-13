import { Button } from "@/components/ui/button";
import React, { useEffect, useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addWhatsappPhoneNumber } from "@/api/whatsappphone";
import WarningIcon from "@/assets/whatsappNumber/alert-triangle.svg";
import LockIcon from "@/assets/whatsappNumber/lock.svg";
// import GlobalIcon from "@/assets/whatsappNumber/globe-02.svg";
import { toast } from "sonner";
import { AxiosError } from "axios";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import { useTranslation } from "react-i18next";

function AddPhoneNumberSkeleton() {
    return (
        <Card className="max-w-[400px] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-md" />
                <Skeleton className="h-6 w-3/5 rounded-md" />
            </div>

            <Skeleton className="h-4 w-full rounded-md" />
            <Skeleton className="h-4 w-full rounded-md" />
            <Skeleton className="h-4 w-4/5 rounded-md" />

            <div className="flex items-center gap-3 p-4 rounded-md border border-yellow-300 bg-yellow-50">
                <Skeleton className="h-5 w-5 rounded-full" />
                <Skeleton className="h-4 w-full max-w-xs rounded-md" />
            </div>


            <div className="h-4 w-1/2 mt-2" />

            <div className="flex gap-3 mt-6 justify-end">
                <Skeleton className="h-10 w-20 rounded-md" />
                <Skeleton className="h-10 w-32 rounded-md" />
            </div>
        </Card>
    );
}

const AddPhoneNumberDialog: React.FC<any> = ({ open, setOpen, onSuccess }: any) => {
    const { t } = useTranslation();
    const [phoneNumber, setPhoneNumber] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [defaultCountry, setDefaultCountry] = useState<string>('in')

    // const formatPhoneNumber = (value: string): string => {
    //     const cleaned = value.replace(/\D/g, '');

    //     // Remove leading 1 if user types it
    //     const digits = cleaned.startsWith('1') ? cleaned.slice(1) : cleaned;

    //     if (digits.length > 10) return value; // Don't accept more than 10 digits

    //     const match = digits.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/);
    //     if (!match) return value;

    //     let formatted = '';
    //     if (match[1]) formatted += `(${match[1]}`;
    //     if (match[1]?.length === 3) formatted += ') ';
    //     if (match[2]) formatted += match[2];
    //     if (match[2]?.length === 3) formatted += '-';
    //     if (match[3]) formatted += match[3];

    //     return formatted;
    // };

    // const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    //     const input = e.target.value;
    //     const digits = input.replace(/\D/g, '');

    //     const trimmed = digits.startsWith('1') ? digits.slice(1) : digits;

    //     if (trimmed.length > 10) {
    //         setError('Phone number must be 10 digits');
    //         return;
    //     }

    //     setError('');
    //     if (trimmed.length < phoneNumber.replace(/\D/g, '').length) {
    //         setPhoneNumber(trimmed);
    //     } else {
    //         // Else, format the input
    //         setPhoneNumber(formatPhoneNumber(trimmed));
    //     }
    // };
    const handleVerify = async () => {
        setLoading(true);

        const digitsOnlyPhoneNumber = phoneNumber.replace(/\D/g, '');
        // if (digitsOnlyPhoneNumber.length !== 10) {
        //     setError("Please enter a valid 10-digit phone number.");
        //     return;
        // }

        if (!phoneNumber || phoneNumber.length < 10) {
            setError(t('whatsapp.please_enter_valid_phone'));
            return;
        }
        // if (!displayName) {
        //     setError("Display name is required.");
        //     return;
        // }
        // setError("");


        try {
            const payload = { display_phone_number: digitsOnlyPhoneNumber };
            await addWhatsappPhoneNumber(payload);
            if (onSuccess) onSuccess();
            toast.success(t('whatsapp.phone_added_successfully'), { duration: 3000 });
            setLoading(false);
            // console.log("Phone number added:", result);
            setOpen(false);
        } catch (err: any) {
            const error = err as AxiosError<any>;
            // console.error("Add phone number failed:", error);

            const responseMessage = error.response?.data?.message || "Failed to add phone number.";
            const fieldErrors = error.response?.data?.errors;

            if (fieldErrors && typeof fieldErrors === 'object') {
                const messages = Object.values(fieldErrors)
                    .flat()
                    .filter((msg): msg is string => typeof msg === 'string');

                if (messages.length > 0) {
                    messages.forEach((msg) => toast.error(msg, { duration: 3000 }));
                } else {
                    toast.error(responseMessage || t('whatsapp.failed_to_add_phone'), { duration: 3000 });
                }
            } else {
                toast.error(responseMessage, { duration: 3000 });
            }

            setError(responseMessage);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const detectUserCountry = async () => {
            try {
                const resp = await fetch('https://ipinfo.io/json?token=168765ae763d56')
                const data = await resp.json()
                if (data?.country) {
                    const detected = String(data.country).toLowerCase()
                    setDefaultCountry(detected || 'in')
                }
            } catch {
                console.warn('IP-based detection failed, falling back to server location')
            }
        }
        detectUserCountry()
    }, [])


    return (
        <Dialog open={open}
            onOpenChange={(isOpen) => {
                if (!isOpen) {

                    setPhoneNumber('');
                    setError('');
                }
                setOpen(isOpen);
            }}
        >
            <DialogContent className="max-w-[400px]  rounded-xl">
                {loading ? <AddPhoneNumberSkeleton /> :
                    (<>
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <div className="border border-gray-200 p-2 rounded-md w-fit shadow-xs">
                                    <img src={LockIcon} alt="LockIcon" className="w-5 h-5" />
                                </div>
                            </DialogTitle>
                            <h2 className="text-lg font-semibold">{t('whatsapp.configure_phone_number')}</h2>
                            <p className="text-sm text-gray-600 mb-1">
                                {t('whatsapp.phone_number_description')}&nbsp;
                                <a href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started/migrate-existing-whatsapp-numbe…" target="_blank" className="text-[#309dda] ">{t('whatsapp.learn_more_existing_number')}</a>
                            </p>
                        </DialogHeader>

                        <div className="rounded-md border border-[#fae0b3] bg-[#fef7ed] px-4 py-3 flex items-start justify-center gap-3">
                            <img src={WarningIcon} alt="Warning" className="w-5 h-5" />
                            <span className="text-[#b54708] text-sm font-semibold">
                                {t('whatsapp.phone_warning')}
                            </span>
                        </div>

                        <div className="">
                            <p className="text-gray-600 text-sm ">
                                {t('whatsapp.display_name_guidelines')}
                                <a href="https://www.facebook.com/business/help/757569725593362" target="_blank" className="text-[#309dda]  ml-1">{t('whatsapp.learn_more_display_name')}</a>
                            </p>
                        </div>

                        {/* <input
                    type="text"
                    placeholder="Business display name"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm font-semibold"
                    maxLength={40}
                /> */}
                        <label className="text-gray-700 text-sm font-semibold border border-gray-300 rounded-lg px-3 py-2 block">
                            SkAD IT SOLUTIONS LLC
                        </label>

                        <label className=" text-gray-700 text-sm font-semibold">
                            {t('whatsapp.add_your_own_phone_number')}
                        </label>
                        <div className="flex items-center gap-2 relative">
                            <PhoneInput
                                country={defaultCountry}
                                value={phoneNumber}
                                onChange={setPhoneNumber}
                                // inputClass={`w-full border ${error ? "border-red-500" : "border-gray-300"} rounded-lg pl-10 pr-3 py-2 text-base`}
                                inputClass="flex items-center border-2 border-[var(--crm-btn-color)] ring-[0.7px] ring-[var(--crm-btn-color)] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90"
                                buttonClass="flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white"
                                dropdownClass="overflow-auto top-8"
                                // dropdownClass="z-50"
                                enableAreaCodes={true}
                                disableDropdown={false}
                                enableSearch={true}
                                masks={{ us: '(...) ...-....' }}
                            />
                        </div>

                        {error && <p className="text-red-600 text-xs mt-1 ml-2">{error}</p>}

                        <DialogFooter className="mt-6 flex gap-2">
                            <DialogClose asChild>
                                <Button variant="outline" onClick={() => setOpen(false)}>
                                    {t('whatsapp.cancel')}
                                </Button>
                            </DialogClose>
                            <Button
                                className="bg-[#2970FF] text-white px-6 py-2 rounded-lg font-semibold"
                                onClick={handleVerify}
                            >
                                {t('whatsapp.proceed_to_verify')}
                            </Button>
                        </DialogFooter>
                    </>)}

            </DialogContent>
        </Dialog>
    );
};
export default AddPhoneNumberDialog;