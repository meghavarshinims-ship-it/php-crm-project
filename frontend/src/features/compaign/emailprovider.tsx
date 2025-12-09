import { googleProvider, microsoftProvider } from "@/api/compaignApi";
import { useState } from "react";

export default function EmailProviderModal({
    open, onClose, }: { open: boolean; onClose: () => void; }) {

    if (!open) return null;

    const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

    const providersLeft = [
        {
            id: "googleWorkspace",
            title: "Google Workspace",
            subtitle: "Connect using OAuth via Google Workspace APIs",
            icon: "https://www.gstatic.com/images/branding/product/1x/googleg_48dp.png",
        },
        {
            id: "microsoft365",
            title: "Microsoft 365",
            subtitle: "Connect using OAuth",
            icon: "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg",
        },
    ];

    const handleContinue = async () => {
        if (!selectedProvider) {
            alert("Please select a provider!");
            return;
        }

        try {
            let response;

            if (selectedProvider === "googleWorkspace") {
                response = await googleProvider();
            }

            if (selectedProvider === "microsoft365") {
                response = await microsoftProvider();
            }

            console.log("API Response:", response);

            // FIX: backend returns auth_url, not url
            if (response?.auth_url) {
                openCenteredPopup(response.auth_url, "Google OAuth", 600, 700);
                return;
            }



        } catch (err) {
            console.error("Error connecting provider:", err);
            alert("Failed to connect provider");
        }
    };

    const openCenteredPopup = (url: string, title: string, width: number, height: number) => {
        const left = window.screenX + (window.outerWidth - width) / 2;
        const top = window.screenY + (window.outerHeight - height) / 2;

        return window.open(
            url,
            title,
            `
      popup=yes,
      toolbar=no,
      location=no,
      status=no,
      menubar=no,
      scrollbars=yes,
      resizable=yes,
      width=${width},
      height=${height},
      top=${top},
      left=${left}
    `
        );
    };





    return (
        <div
            className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
            onClick={onClose}
        >

            <div
                className="bg-white w-[90%] max-w-4xl rounded-xl shadow-xl p-6"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex justify-between items-center mb-4">
                    <div className="text-xl font-semibold">Choose your provider</div>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700 text-2xl"
                    >
                        &times;
                    </button>
                </div>

                {/* Body */}
                <h3 className="font-semibold mb-3 text-gray-800">
                    Connect your own email accounts
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {providersLeft.map((p) => (
                        <div
                            key={p.id}
                            onClick={() => setSelectedProvider(p.id)}
                            className={`border rounded-xl p-4 cursor-pointer transition 
                                hover:shadow-md flex gap-4 items-start
                                ${selectedProvider === p.id
                                    ? "border-blue-500 bg-blue-50"
                                    : "border-gray-200"
                                }
                            `}
                        >
                            <img src={p.icon} className="w-10 h-10" />
                            <div>
                                <div className="font-medium">{p.title}</div>
                                <div className="text-sm text-gray-500">{p.subtitle}</div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* FOOTER */}
                <div className="mt-6 flex justify-end">
                    <button
                        onClick={handleContinue}
                        disabled={!selectedProvider}
                        className={`px-6 py-2 rounded-lg text-sm text-white 
                            ${selectedProvider
                                ? "bg-blue-600 hover:bg-blue-700"
                                : "bg-blue-400 cursor-not-allowed opacity-50"
                            }
                        `}
                    >
                        Continue
                    </button>
                </div>
            </div>
        </div>
    );
}
