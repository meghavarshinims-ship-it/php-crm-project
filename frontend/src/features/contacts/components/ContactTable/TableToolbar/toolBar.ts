import { getContacts } from "@/api/contact"
import { ContactList } from "@/types/contact";

interface Option {
    label: string
    value: string
}

export const getParams = (label: string, value: string) => {
    let paramsName = '';
    switch (label) {
        case 'Priority':
            paramsName = 'priorites';
            break;
        case 'Change Status':
            paramsName = 'status';
            break;
        case 'Smart Move Advantage':
            if (value === '0') {
                paramsName = 'sell_through';    
            } else {
                paramsName = 'lease_through';
            }
            break;
        case 'Realtor':
            paramsName = 'realtor';    
            break;
        case 'Tags':
            paramsName = 'tags';    
            break;
        default:
            break;
    }
    return paramsName
}
export const getRecords = async (label: string, selected: Option | string, setContacts: (contacts: ContactList[]) => void) => {
    const paramsName = getParams(label || '', '')
    let selectedValue = '';
    if (typeof selected === 'string') {
        selectedValue = selected
    } else {
        selectedValue = selected?.value
    }
    const data = await getContacts({ [paramsName]: selectedValue });
    setContacts(data.data)
}