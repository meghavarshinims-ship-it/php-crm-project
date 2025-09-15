import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FaWhatsapp } from "react-icons/fa"

export default function WhatsAppConnect() {
    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
            <Card className="w-full max-w-sm  text-center shadow-lg rounded-2xl">
                <CardContent className="flex flex-col items-center p-6 space-y-6">

                    {/* WhatsApp Icon */}
                    <div className="bg-green-500 text-white p-4 rounded-full shadow-md">
                        <FaWhatsapp size={50} />
                    </div>

                    {/* Title */}
                    <h2 className="text-xl font-semibold">WhatsApp</h2>

                    {/* Description */}
                    <p className="text-gray-600 text-sm leading-relaxed">
                        Integrate WhatsApp to connect with over <b>2 billion customers</b>
                        on their favorite messaging app, and accelerate your business growth.{" "}
                        <a href="#" className="text-blue-600 hover:underline">
                            Learn More
                        </a>
                    </p>

                    {/* Button */}
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-xl">
                        Connect
                    </Button>
                </CardContent>
            </Card>
        </div>
    )
}
