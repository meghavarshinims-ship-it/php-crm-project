import { getContacts } from "@/api/contact"
import { Contact } from "@/types/contact";

interface Option {
    label: string
    value: string
}

export const getParams = (label: string) => {
    let paramsName = '';
    switch (label) {
        case 'Priority':
            paramsName = 'priorities';
            break;
        case 'Change Status':
            paramsName = 'status';
            break;
        case 'Smart Move Advantage':
            paramsName = 'sell_through';    
            break;
        case 'Realtor':
            paramsName = 'realtor';    
            break;
        default:
            break;
    }
    return paramsName
}
export const getRecords = async (label: string, selected: Option | string, setContacts: (contacts: Contact[]) => void) => {
    const paramsName = getParams(label || '')
    let selectedValue = '';
    if (typeof selected === 'string') {
        selectedValue = selected
    } else {
        selectedValue = selected?.value
    }
    const data = await getContacts({ [paramsName]: selectedValue });
    setContacts(data)
}