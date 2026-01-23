import { SearchableSingleSelect } from "@/components/SearchableSingleSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";

export default function Settings() {
    const [settings, setSettings] = useState({
        campaignName: "",
        tags: "",
        opportunityValue: "",
        prioritizeNewLeads: true,
        stopOnReply: false,
        continueOnOOO: true,
        stopSameDomainReply: false,
        openRateTracking: false,
        unsubscribeLink: true,
        sendAsPlainText: false,
        sendToRiskyEmails: false,
        autoPauseHighBounce: false,
        bounceRateLimit: "",
        fallbackDeletedAccounts: false,
        fallbackErroredAccounts: false,
        falbackDeletedAccounts: true,
        falbackErroredAccounts: false,
        sendingPreference: 0,
        ESPMatching:false

    });
    const handleChange = (key: string, value: any) => {
        setSettings((prev) => ({ ...prev, [key]: value }))
    }

    const handleSave = () => {
        console.log("📤 Settings Payload:", settings)
    }
    const profileOptions = [
        { value: "default", label: "Default Profile" },
        { value: "india", label: "India Profile" },
        { value: "us", label: "US Profile" },
    ]


    return (
        <div className=" space-y-8 bg-white">
            <div className="lg:w-110 w-full space-y-2">
                <Label>Campaign</Label>
                <Input
                    placeholder="Enter Campaign Name"
                    value={settings.campaignName}
                    onChange={(e) => handleChange("campaignName", e.target.value)}
                />
            </div>
            <hr className="border-gray-200 -mx-4 sm:-mx-6 lg:-mx-0" />
            <div className="lg:w-110 w-full space-y-2">
                <Label>Sending Email Accounts</Label>
            </div>
            <div className="lg:w-110 w-full    space-y-2">
                <Label>Add Tags</Label>
                <SearchableSingleSelect
                    options={profileOptions}
                    value={settings.tags}
                    onValueChange={(v) => handleChange("tags", v)}
                    placeholder="Select tags"
                />
            </div>
            <hr className="border-gray-200 -mx-4 sm:-mx-6 lg:-mx-0" />
            <div className="space-y-4">
                <Label>Sending Preference</Label>
                <div>


                    <p className="text-sm text-gray-600">
                        Choose to prioritize emailing new leads or following up with existing ones
                    </p>
                </div>
                <div>
                    <Slider
                        max={100}
                        step={1}
                        onValueChange={(value) =>
                            setSettings((prev) => ({
                                ...prev,
                                sendingPreference: value[0],
                            }))}
                        className="
    w-full max-w-xs
    [&_[role=slider]]:border-blue-600
    [&_[role=slider]]:bg-blue-600

  "
                    />
                </div>



                <div className="flex gap-8 text-sm font-medium">
                    <span
                        className={
                            settings.prioritizeNewLeads
                                ? "text-gray-600"
                                : "text-gray-400"
                        }
                    >
                        New Leads
                    </span>
                    <span
                        className={
                            !settings.prioritizeNewLeads
                                ? "text-blue-600"
                                : "text-gray-400"
                        }
                    >
                        Follow-ups
                    </span>
                </div>
            </div>
            <div className="space-y-4">
                {/* Section Title */}
                <Label className="text-sm font-semibold">
                    Follow-up Variation Selection Mode
                </Label>

                <RadioGroup
                    defaultValue="match"
                    className="space-y-4"
                >
                    {/* Option 1 */}
                    <div className="flex items-start gap-3">
                        <RadioGroupItem value="match" className="mt-1" />

                        <div>
                            <Label className="font-medium">
                                Match Initial Variation
                            </Label>
                            <p className="text-sm text-muted-foreground">
                                Lead stays on the variation path. Example: 1A → 2A → 3A
                            </p>
                        </div>
                    </div>

                    {/* Option 2 */}
                    <div className="flex items-start gap-3">
                        <RadioGroupItem value="round_robin" className="mt-1" />

                        <div>
                            <Label className="font-medium">
                                Round Robin
                            </Label>
                            <p className="text-sm text-muted-foreground">
                                Each step independently rotates through variations for even
                                distribution across all leads.
                            </p>
                        </div>
                    </div>
                </RadioGroup>
                <SettingRow
                    title="ESP Matching"
                    description="Email Service Provider (ESP) Matching allows you to match your sender account's provider with the recipient's ESP provider."
                    checked={settings.ESPMatching}
                    onChange={(v) => handleChange("stopSameDomainReply", v)}
                />
            </div>
              <hr className="border-gray-200 -mx-4 sm:-mx-6 lg:-mx-0" />

            {/* Opportunity Value */}
            <div className="space-y-4">
                <Label className="mb-5">Opportunity Value</Label>
                <Label className="mt-2">Dollars Value</Label>

                <div className="relative mt-1 lg:w-110 w-full space-y-2">
                    <Input
                        placeholder="Enter Value"
                        value={settings.opportunityValue}
                        onChange={(e) =>
                            handleChange("opportunityValue", e.target.value)
                        }
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                        $
                    </span>

                </div>


            </div>
            <div className="space-y-6">
                <Label>Safety Settings</Label>

                <SettingRow
                    title="Stop sending emails on reply"
                    description="When a lead replies, subsequent emails will not be sent."
                    checked={settings.stopOnReply}
                    onChange={(v) => handleChange("stopOnReply", v)}
                />

                <SettingRow
                    title="Continue sending for Out of Office replies"
                    description="Continue the sequence if an auto reply is detected."
                    checked={settings.continueOnOOO}
                    onChange={(v) => handleChange("continueOnOOO", v)}
                />

                <SettingRow
                    title="Stop sending to same domain on reply"
                    description="Further emails will not be sent to other leads from the same domain."
                    checked={settings.stopSameDomainReply}
                    onChange={(v) => handleChange("stopSameDomainReply", v)}
                />

                <SettingRow
                    title="Open Rate Tracking"
                    description="Reduce detectability by disabling open tracking."
                    checked={settings.openRateTracking}
                    onChange={(v) => handleChange("openRateTracking", v)}
                />

                <SettingRow
                    title="Unsubscribe link"
                    description="Include unsubscribe link in email body and header."
                    checked={settings.unsubscribeLink}
                    onChange={(v) => handleChange("unsubscribeLink", v)}
                />

                <SettingRow
                    title="Send as Plain Text"
                    description="Images and links will be sent as text URLs."
                    checked={settings.sendAsPlainText}
                    onChange={(v) => handleChange("sendAsPlainText", v)}
                />

                <SettingRow
                    title="Send to Risky Emails"
                    description="Allow sending to emails marked as risky."
                    checked={settings.sendToRiskyEmails}
                    onChange={(v) => handleChange("sendToRiskyEmails", v)}
                />

                <div className="space-y-4">
                    <div className="flex items-start gap-4">
                        {/* Toggle */}
                        <Switch
                            checked={settings.autoPauseHighBounce}
                            onCheckedChange={(v) =>
                                handleChange("autoPauseHighBounce", v)
                            }
                            className="mt-1"
                        />

                        {/* Content */}
                        <div className="flex-1 space-y-2">
                            <p className="text-sm font-medium text-gray-900">
                                Auto-Pause Campaign on High Bounce Rate
                            </p>

                            <p className="text-xs text-gray-500 leading-relaxed max-w-xl">
                                When the bounce rate reaches or exceeds your defined percentage and at
                                least 100 campaign emails have been sent, the campaign will automatically
                                pause. If the campaign is reactivated after being paused due to high
                                bounces, it will not pause again for the next 7 days.
                            </p>

                            {/* Conditional Input */}

                            <div className="pt-2 max-w-xs">
                                <Label className="text-xs text-gray-600">
                                    Pause Campaign when Higher Than
                                </Label>

                                <div className="relative mt-1">
                                    <Input
                                        type="number"
                                        placeholder="Enter value"
                                        value={settings.bounceRateLimit}
                                        onChange={(e) =>
                                            handleChange("bounceRateLimit", e.target.value)
                                        }
                                        className="pr-8"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                                        %
                                    </span>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>

                <SettingRow
                    title="Fallback Sending for Deleted/Removed Accounts"
                    description="This option will use a different sender account to send the lead email if theoriginal account is removed from the campaign or deleted."
                    checked={settings.falbackDeletedAccounts}
                    onChange={(v) => handleChange("falbackDeletedAccounts", v)}
                />
                <SettingRow
                    title="Fallback Sending for Errored Accounts"
                    description="This option will use a different sender account to send the lead email if the original account is in error status."
                    checked={settings.falbackErroredAccounts}
                    onChange={(v) => handleChange("falbackErroredAccounts", v)}
                />
            </div>

            <Button onClick={handleSave} className="bg-blue-600">
                Save Settings
            </Button>




        </div>
    );
}


function SettingRow({
    title,
    description,
    checked,
    onChange,
}: {
    title: string
    description: string
    checked: boolean
    onChange: (v: boolean) => void
}) {
    return (
        <div className="flex items-start  gap-4">
            <Switch checked={checked} onCheckedChange={onChange} />
            <div>
                <p className="text-sm font-medium">{title}</p>
                <p className="text-xs text-gray-500">{description}</p>
            </div>

        </div>
    )
}