import { useState } from "react"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SearchableSingleSelect } from "@/components/SearchableSingleSelect"

import { format } from "date-fns"
import { DatePicker } from "@/components/ui/date-picker"
import { useTranslation } from "react-i18next";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"]

export default function Schedule() {
    const { t } = useTranslation();
    const [formData, setFormData] = useState({
        profile: "",
        days: [] as number[],
        timezone: "",
        dailyStartTime: "",
        dailyEndTime: "",
        campaignStartDate: undefined as Date | undefined,
        campaignEndDate: undefined as Date | undefined,
        maxEmailsPerDay: "",
        maxLeadsPerDay: "",
    })

    const profileOptions = [
        { value: "default", label: "Default Profile" },
        { value: "india", label: "India Profile" },
        { value: "us", label: "US Profile" },
    ]

    const timezoneOptions = [
        { value: "IST", label: "IST" },
        { value: "PST", label: "PST" },
    ]

    const toggleDay = (index: number) => {
        setFormData((prev) => ({
            ...prev,
            days: prev.days.includes(index)
                ? prev.days.filter((d) => d !== index)
                : [...prev.days, index],
        }))
    }

    const handleChange = (key: string, value: string) => {
        setFormData((prev) => ({ ...prev, [key]: value }))
    }

    const handleSave = () => {
        const payload = {
            ...formData,
            days: formData.days.map((d) => DAYS[d]),
            campaignStartDate: formData.campaignStartDate
                ? format(formData.campaignStartDate, "yyyy-MM-dd")
                : null,
            campaignEndDate: formData.campaignEndDate
                ? format(formData.campaignEndDate, "yyyy-MM-dd")
                : null,
        }

        console.log("📤 Schedule Payload:", payload)
    }

    return (
        <div className=" space-y-6">
            {/* Profile */}
            <div className="flex items-end justify-between gap-4">
                {/* Left: Profile select */}
                <div className="lg:w-110 w-full">
                    <Label className="mb-2">{t("schedule.Profile")}</Label>
                    <SearchableSingleSelect
                        options={profileOptions}
                        value={formData.profile}
                        onValueChange={(v) => handleChange("profile", v)}
                        placeholder={t("schedule.profilePlaceholder")}
                    />
                </div>

                {/* Right: Create profile button */}
                <div className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md cursor-pointer h-fit">
                    <span className="text-sm font-medium">Create profile</span>
                    <img
                        src="/images/Employee/AddIcon.svg"
                        alt="Add icon"
                        className="h-4 w-4"
                    />
                </div>
            </div>




            {/* Days */}
            <div>
                <Label className="mb-2">{t("schedule.chooseDays")}</Label>
                <div className="flex gap-2 mt-2">
                    {DAYS.map((day, i) => (
                        <button
                            key={i}
                            onClick={() => toggleDay(i)}
                            className={`h-8 w-8 rounded-full text-sm
                ${formData.days.includes(i)
                                    ? "bg-blue-600 text-white"
                                    : "bg-gray-100 text-gray-600"
                                }`}
                        >
                            {day}
                        </button>
                    ))}
                </div>
            </div>
            <hr className="border-gray-200 -mx-4 sm:-mx-6 lg:-mx-0" />

            {/* Timezone */}
            <div className="lg:w-110 w-full">
                <Label className="mb-2">{t("schedule.Timezone")}</Label>
                <SearchableSingleSelect
                    options={timezoneOptions}
                    value={formData.timezone}
                    onValueChange={(v) => handleChange("timezone", v)}
                    placeholder={t("schedule.selectTimeZone")}
                />
            </div>

            {/* Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label className="mb-2">{t("schedule.Dailystarttime")}</Label>
                    <Input
                        type="time"
                        value={formData.dailyStartTime}
                        onChange={(e) =>
                            handleChange("dailyStartTime", e.target.value)
                        }
                        onClick={(e) => {
                            // 🔥 open time picker on any click
                            // @ts-ignore
                            e.currentTarget.showPicker?.()
                        }}
                    />
                </div>


                <div>
                    <Label className="mb-2">{t("schedule.Dailyendtime")}</Label>
                    <Input
                        type="time"
                        value={formData.dailyEndTime}
                        onChange={(e) =>
                            handleChange("dailyEndTime", e.target.value)
                        }
                        onClick={(e) => {
                            // 🔥 open time picker on any click
                            // @ts-ignore
                            e.currentTarget.showPicker?.()
                        }}
                    />
                </div>
            </div>

            {/* Campaign Dates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white">
                    <Label className="mb-2">{t("schedule.startDate")}</Label>
                    <DatePicker
                        value={formData.campaignStartDate}
                        className="bg-white"
                        onChange={(date) =>
                            setFormData((prev) => ({
                                ...prev,
                                campaignStartDate: date,
                                // auto-fix end date if needed
                                campaignEndDate:
                                    prev.campaignEndDate && date && date > prev.campaignEndDate
                                        ? date
                                        : prev.campaignEndDate,
                            }))
                        }
                    />

                </div>


                <div>
                    <Label className="mb-2">{t("schedule.endDate")}</Label>
                    <DatePicker
                        value={formData.campaignEndDate}
                        minDate={formData.campaignStartDate} // 🔒 KEY LINE
                        className="bg-white"
                        onChange={(date) =>
                            setFormData((prev) => ({
                                ...prev,
                                campaignEndDate: date,
                            }))
                        }
                    />

                </div>
            </div>
            <hr className="border-gray-200 -mx-4 sm:-mx-6 lg:-mx-0" />

            {/* Limits */}
            <div>
                <Label className="font-semibold mb-4"> Campaign Level Limit</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <Label className="mb-2">{t("schedule.maxEmails")}</Label>
                        <Input
                            value={formData.maxEmailsPerDay}
                            onChange={(e) =>
                                handleChange("maxEmailsPerDay", e.target.value)
                            }
                            placeholder={t("schedule.maxEmailsPlaceHolder")}
                        />
                    </div>

                    <div>
                        <Label className="mb-2">{t("schedule.maxLeads")}</Label>
                        <Input
                            value={formData.maxLeadsPerDay}
                            onChange={(e) =>
                                handleChange("maxLeadsPerDay", e.target.value)
                            }
                            placeholder={t("schedule.maxLeadsPlaceHolder")}
                        />
                    </div>
                </div>
            </div>

            {/* Save */}
            <Button onClick={handleSave} className="bg-blue-600">
                Save Schedule
            </Button>
        </div>
    )
}
