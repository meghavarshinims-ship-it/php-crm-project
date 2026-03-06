/**
 * Shared task badge color utilities
 * Used across: open-tasks.tsx, ClientActivity.tsx, editOpportunity.tsx
 *
 * Colors are blended: base color at full opacity layered over white at 95% opacity,
 * giving a very light tinted background with a vivid text color.
 */

/** STATUS badge (todo / in_progress / done / completed) */
export function getTaskStatusBadge(status: string): { bg: string; text: string } {
    const s = status.toLowerCase().replace(/[\s-]/g, '_');

    if (s === 'done' || s === 'completed') {
        // #02AA27 over white 95%
        return { bg: 'rgba(2, 170, 39, 0.08)', text: '#02AA27' };
    }
    if (s === 'in_progress' || s === 'in progress' || s === 'progress') {
        // #6500A4 over white 95%
        return { bg: 'rgba(101, 0, 164, 0.08)', text: '#6500A4' };
    }
    if (s === 'todo' || s === 'to_do') {
        // #9B0000 over white 95%
        return { bg: 'rgba(155, 0, 0, 0.08)', text: '#9B0000' };
    }
    // fallback
    return { bg: 'rgba(100, 116, 139, 0.08)', text: '#64748B' };
}

/** Get the Tailwind className string for status badge (for Badge component) */
export function getTaskStatusClass(status: string): string {
    const s = status.toLowerCase().replace(/[\s-]/g, '_');
    if (s === 'done' || s === 'completed')
        return 'bg-[#02AA270F] text-[#02AA27]';
    if (s === 'in_progress' || s === 'in progress' || s === 'progress')
        return 'bg-[#6500A40F] text-[#6500A4]';
    if (s === 'todo' || s === 'to_do')
        return 'bg-[#9B00000F] text-[#9B0000]';
    return 'bg-gray-100 text-gray-500';
}

/** PRIORITY badge (medium / high / low) */
export function getTaskPriorityBadge(priority: string): { bg: string; text: string } {
    const p = priority.toLowerCase();

    if (p === 'medium') {
        // #C45D00 over white 95%
        return { bg: 'rgba(196, 93, 0, 0.08)', text: '#C45D00' };
    }
    if (p === 'high') {
        // #880000 over white 95%
        return { bg: 'rgba(136, 0, 0, 0.08)', text: '#880000' };
    }
    if (p === 'low') {
        // #005A22 over white 95%
        return { bg: 'rgba(0, 90, 34, 0.08)', text: '#005A22' };
    }
    // fallback
    return { bg: 'rgba(100, 116, 139, 0.08)', text: '#64748B' };
}

/** Get the Tailwind className string for priority badge (for Badge component) */
export function getTaskPriorityClass(priority: string): string {
    const p = priority.toLowerCase();
    if (p === 'medium') return 'bg-[#C45D000F] text-[#C45D00]';
    if (p === 'high') return 'bg-[#8800000F] text-[#880000]';
    if (p === 'low') return 'bg-[#005A220F] text-[#005A22]';
    return 'bg-gray-100 text-gray-500';
}
