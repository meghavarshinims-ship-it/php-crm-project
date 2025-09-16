import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import edificeCover from "@/assets/sites/edificecover.svg"
import LinqhiveCover from "@/assets/sites/linqhivecover.svg"
import edifice from "@/assets/sites/edifice.svg"
import Linqhive from "@/assets/sites/linqhive.svg"
import SitesListview from "./sitesListview";
const cardsData = [
    {
        CoverPh: edificeCover,
        logo: edifice,
        title: "edifice CMS",
        heading: "Create your Own Website",
        desc: "Build stunning, responsive websites in minutes no coding required. Customise layouts, choose from modern templates, and showcase your brand effortlessly.",
        buttonLabel: "Create Your Website",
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
    return (
        <>
            <div className="flex flex-col md:flex-row gap-8  justify-center items-stretch">
                {cardsData.map((card, idx) => (
                    <Card key={idx} className="flex-1 flex flex-col md:flex-row  bg-white rounded-lg px-4">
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
                                    <Button className="w-fit bg-white hover:bg-black text-black hover:text-white border-1 shadow-sm">{card.buttonLabel}</Button>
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
            <SitesListview />
        </>
    );
}

export default SitesView;
