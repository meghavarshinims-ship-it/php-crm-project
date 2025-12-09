import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import StripeIcon from '@/assets/stripe.svg';
import { Link2 } from "lucide-react";
import { useTranslation } from "react-i18next";

const StripeConnect: React.FC = () => {
    const { t } = useTranslation();
    const connected = false; // 🔹 static for now — set true if you want "Connected" UI

    return (
        <div style={{ textAlign: 'left', display: 'flex' }}>
            {!connected ? (
                <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-left shadow-lg rounded-2xl py-3 gap-4">
                    <CardContent className="flex flex-col items-left px-4 pt-3 pb-2 space-y-2">
                        <div className="relative mb-4">
                            <div className="text-white p-3 rounded-lg shadow-md w-16 h-16 flex items-center">
                                <img src={StripeIcon} alt="Stripe" />
                            </div>
                        </div>

                        <div>
                            <h2 className="text-xl font-semibold">{t('software_integration.stripe.name')}</h2>
                        </div>

                        <p className="text-gray-600 text-sm leading-relaxed font-funnel text-left">
                            {t('software_integration.stripe.description')}
                        </p>

                        <hr />

                        <Button
                            // onClick={() => alert("Stripe connect clicked")}
                            className="w-fit py-2 rounded-md bg-background hover:bg-indigo-600 text-black hover:text-white"
                        >
                            <Link2 className="w-5 h-5 mr-2" />
                            {t('software_integration.connect')}
                        </Button>

                    </CardContent>
                </Card>
            ) : (
                <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-left shadow-lg rounded-2xl py-3 gap-4">
                    <CardContent className="flex flex-col items-center px-4 pt-3 pb-2 space-y-2">
                        <div className="relative mb-4">
                            <div className="text-white p-3 rounded-lg shadow-md w-16 h-16 flex items-center">
                                <img src={StripeIcon} alt="Stripe" />
                            </div>
                        </div>

                        <div>
                            <h2 className="text-xl font-semibold">{t('software_integration.stripe.name')}</h2>
                        </div>

                        <hr />

                        <Button
                            // onClick={() => alert("Stripe disconnect")}
                            className="w-fit py-2 rounded-md bg-gray-600 hover:bg-gray-700 text-white"
                        >
                            <Link2 className="w-5 h-5 mr-2" />
                            {t('software_integration.disconnect')}
                        </Button>
                    </CardContent>
                </Card>
            )}
        </div>
    );
};

export default StripeConnect;
