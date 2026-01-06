import { useEffect, useState } from "react";

export function useMarketingAnalytics() {
    const [loading, setLoading] = useState(true);
    const [metrics, setMetrics] = useState<any[]>([]);
    const [emailChart, setEmailChart] = useState<any[]>([]);
    const [dailyMetrics, setDailyMetrics] = useState<any[]>([]);

    useEffect(() => {
        async function fetchAnalytics() {
            try {
                // 🔮 Replace with real API later
                // const res = await fetch("/api/marketing/analytics");
                // const data = await res.json();

                setMetrics([
                    {
                        title: "Email Sent",
                        value: 8452,
                        change: "+5%",
                        positive: true,
                    },
                    {
                        title: "Contacted Leads",
                        value: 2415,
                        change: "-2%",
                        positive: false,
                    },
                    {
                        title: "New Leads Contacted",
                        value: 6524,
                        change: "+12%",
                        positive: true,
                    },
                    {
                        title: "Total Completed Leads",
                        value: 154,
                        change: "+23%",
                        positive: true,
                    },
                    {
                        title: "Reply Rate (with OOO)",
                        value: "0.2%",
                        change: "-8%",
                        positive: false,
                    },

                    // -------- Second Row --------

                    {
                        title: "Positive Reply",
                        value: "0%",
                        change: "+10%",
                        positive: true,
                    },
                    {
                        title: "Reply Rate",
                        value: "0.1%",
                        change: "+13%",
                        positive: true,
                    },
                    {
                        title: "Open Rate",
                        value: "0%",
                        change: "-17%",
                        positive: false,
                    },
                    {
                        title: "Unsubscribe Rate",
                        value: "0%",
                        change: "+14%",
                        positive: true,
                    },
                    {
                        title: "Bounce Rate",
                        value: "7.1%",
                        change: "+7%",
                        positive: true,
                    },
                ]);

                setEmailChart([
                    { date: "01 Dec", newLeads: 40, followUps: 30 },
                    { date: "02 Dec", newLeads: 35, followUps: 25 },
                    { date: "03 Dec", newLeads: 50, followUps: 20 },
                    { date: "04 Dec", newLeads: 45, followUps: 35 },
                    { date: "05 Dec", newLeads: 60, followUps: 28 },
                    { date: "06 Dec", newLeads: 30, followUps: 40 },
                    { date: "07 Dec", newLeads: 55, followUps: 33 },
                    { date: "08 Dec", newLeads: 48, followUps: 29 },
                    { date: "09 Dec", newLeads: 62, followUps: 36 },
                    { date: "10 Dec", newLeads: 70, followUps: 42 },
                ]);

                setDailyMetrics([
                    {
                        date: "04 Dec",
                        replyWithOOO: 40,
                        reply: 95,
                        positive: 170,
                        bounce: 230,
                    },
                    {
                        date: "06 Dec",
                        replyWithOOO: 15,
                        reply: 25,
                        positive: 110,
                        bounce: 170,
                    },
                    {
                        date: "08 Dec",
                        replyWithOOO: 55,
                        reply: 120,
                        positive: 180,
                        bounce: 200,
                    },
                    {
                        date: "10 Dec",
                        replyWithOOO: 30,
                        reply: 40,
                        positive: 85,
                        bounce: 110,
                    },
                    {
                        date: "12 Dec",
                        replyWithOOO: 90,
                        reply: 160,
                        positive: 215,
                        bounce: 240,
                    },
                    {
                        date: "14 Dec",
                        replyWithOOO: 95,
                        reply: 130,
                        positive: 180,
                        bounce: 190,
                    },
                    {
                        date: "16 Dec",
                        replyWithOOO: 45,
                        reply: 60,
                        positive: 150,
                        bounce: 180,
                    },
                    {
                        date: "18 Dec",
                        replyWithOOO: 80,
                        reply: 170,
                        positive: 200,
                        bounce: 245,
                    },
                ]);

            } finally {
                setLoading(false);
            }
        }

        fetchAnalytics();
    }, []);

    return { metrics, emailChart, dailyMetrics, loading };
}


