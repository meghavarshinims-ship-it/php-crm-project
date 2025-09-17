import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import edificeCover from "@/assets/sites/edificecover.svg";
import LinqhiveCover from "@/assets/sites/linqhivecover.svg";
import edifice from "@/assets/sites/edifice.svg";
import Linqhive from "@/assets/sites/linqhive.svg";
import { createEdificeAccount, getEdificeStatus, ssoLoginEdifice } from "@/api/sites";
import { toast } from 'sonner';
import CommonLoader from "@/components/common-table/commonLoader/CommonLoader";
// import SitesListView from "./sitesListview";

const cardsData = [
    {
        CoverPh: edificeCover,
        logo: edifice,
        title: "edifice CMS",
        heading: "Create your Own Website",
        desc: "Build stunning, responsive websites in minutes no coding required. Customise layouts, choose from modern templates, and showcase your brand effortlessly.",
        // buttonLabel: {statusRes.exists === false ? "Create Your VCard" : "Login via SSO"},
        linkLabel: "Connect Your Existing Domain",
    },
    {
        CoverPh: LinqhiveCover,
        logo: Linqhive,
        title: "LinqHive",
        heading: "Create your Own Website",
        desc: "Build stunning, responsive websites in minutes no coding required. Customise layouts, choose from modern templates, and showcase your brand effortlessly.",
        buttonLabel: "Create Your VCard",
        linkLabel: "Link Your Existing Profile",
    },
];

function SitesView() {
    const [loading, setLoading] = useState(false);
    const [statusEdifice, setStatusEdifice] = useState(null);

    useEffect(() => {
        const checkStatus = async () => {
            try {
                const statusRes = await getEdificeStatus();
                setStatusEdifice(statusRes.exists);
            } catch (error) {
                console.error("Error checking status:", error);
            }
        };

        checkStatus();
    }, []);

    const handleCreateWebsiteClick = async () => {
        setLoading(true);
        try {
            // const statusRes = await getEdificeStatus();
            if (statusEdifice === false) {
                const createRes = await createEdificeAccount();
                toast.success("Edifice account created successfully!");
                console.log("Account created:", createRes);
            } else if (statusEdifice === true) {
                const ssoRes = await ssoLoginEdifice();
                toast.success("Logged in via SSO successfully!");
                console.log("SSO login response:", ssoRes);
                if (ssoRes.redirect_url) {
                    window.location.href = ssoRes.redirect_url;
                } else {
                    toast.error("Unexpected response from SSO login.");
                }
            } else {
                toast.error("Unexpected response from status API");
            }
        } catch (error) {
            console.error("Error calling Edifice APIs:", error);
            toast.error("Failed to process request. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {loading && <CommonLoader />}
            <div className="flex flex-col md:flex-row gap-8 justify-center items-stretch">
                {cardsData.map((card, idx) => (
                    <Card key={idx} className="flex-1 flex flex-col md:flex-row bg-white rounded-lg px-4">
                        <div className="flex-shrink-0 flex items-center justify-center md:w-48">
                            <img src={card.CoverPh} alt={card.title} className="mb-4 md:mb-0" />
                        </div>
                        <div className="flex flex-col justify-between flex-1 ml-0 md:ml-6">
                            <CardHeader>
                                <img src={card.logo} alt={card.title} className="mb-4 md:mb-0" />
                                <CardTitle className="text-md font-bold">{card.heading}</CardTitle>
                                <CardDescription className="text-sm">{card.desc}</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex flex-col gap-3 mt-4">
                                    {card.title === "edifice CMS" ? (
                                        <Button
                                            className="w-fit bg-white hover:bg-black text-black hover:text-white border-1 shadow-sm"
                                            onClick={handleCreateWebsiteClick}
                                            disabled={loading}
                                        >
                                            {statusEdifice === null
                                                ? "Loading..."
                                                : statusEdifice === false
                                                    ? "Create Your VCard"
                                                    : "Login via SSO"}
                                        </Button>
                                    ) : (
                                        <Button className="w-fit bg-white hover:bg-black text-black hover:text-white border-1 shadow-sm">
                                            {card.buttonLabel}
                                        </Button>
                                    )}
                                    <a
                                        href="#"
                                        className="text-xs text-blue-600 underline mt-2 w-fit"
                                    >
                                        {card.linkLabel}
                                    </a>
                                </div>
                            </CardContent>
                        </div>
                    </Card>
                ))}
            </div>
            {/* <SitesListView /> */}
        </>
    );
}

export default SitesView;
