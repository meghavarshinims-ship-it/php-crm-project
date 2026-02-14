import { useEffect } from 'react'

/**
 * Custom hook to set the page title dynamically
 * @param title - The page title (without the suffix)
 * @param suffix - Optional suffix (defaults to "Arches CRM")
 */
export function usePageTitle(title: string, suffix: string = 'Arches CRM') {
    useEffect(() => {
        const fullTitle = title.length > 0 ? `${title} – ${suffix}` : suffix
        document.title = fullTitle

        // Cleanup: Reset to default when component unmounts
        return () => {
            document.title = suffix
        }
    }, [title, suffix])
}
