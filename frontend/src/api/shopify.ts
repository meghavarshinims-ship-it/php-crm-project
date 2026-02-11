import axios from 'axios'

export const getShopifyDetails = async () => {
    const { data } = await axios.get('/shopify')
    return data
}

export const saveShopifyDetails = async (body: { api_key: string; api_secret: string; shop_domain: string }) => {
    const { data } = await axios.post('/shopify', body)
    return data
}

export const installShopify = async () => {
    const { data } = await axios.get('/shopify/install')
    return data
}

export const callCallbackUrl = async (url: string) => {
    const { data } = await axios.get(url)
    return data
}

export const deleteShopifyDetails = async (id: string = '1') => {
    const { data } = await axios.delete(`/shopify/${id}`)
    return data
}

export const syncShopifyCustomers = async () => {
    const { data } = await axios.get('/shopify/customers')
    return data
}

export const syncShopifyProducts = async () => {
    const { data } = await axios.get('/products/sync-products')
    return data
}

export const syncCRMToShopify = async () => {
    const { data } = await axios.get('/products/shopify-sync-bulk')
    return data
}