// src/components/contact/utils/contactFormUtils.ts

import { verifyEmail } from '@/api/contact';
import { toast } from '@/lib/toast-utils';
import i18n from '@/i18n';

export const formatPhoneNumber = (value: string): string => {
    const cleaned = value.replace(/\D/g, "").slice(0, 10);
    const match = cleaned.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/);

    if (!match) return value;

    let formatted = "";
    if (match[1]) formatted += `(${match[1]}`;
    if (match[1]?.length === 3) formatted += ") ";
    if (match[2]) formatted += match[2];
    if (match[2]?.length === 3) formatted += "-";
    if (match[3]) formatted += match[3];

    return formatted;
};

export const handleVerifyEmail = async (
    email: string,
    setVerified: any,
    setError: any
) => {
    try {
        const response = await verifyEmail({ email: email });
        if (response.verified) {
            setVerified(true);
        } else {
            setError(response?.details?.deliverability);
            toast.error(i18n.t('contact.details.email_invalid_toast'), { duration: 3000 });
        }
    } catch (error) {
        setError(i18n.t('contact.details.email_verify_failed'));
    } finally {
        setTimeout(() => setError(''), 3000);
    }
};