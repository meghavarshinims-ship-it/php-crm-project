import axios from 'axios'
import { Product } from '@/features/products/types/product'

export interface ProductsResponse {
  data: Product[]
  meta: {
    current_page: number
    from: number
    last_page: number
    links: {
      url: string | null
      label: string
      active: boolean
    }[]
    path: string
    per_page: number
    to: number
    total: number
  }
  links: {
    first: string
    last: string
    prev: string | null
    next: string | null
  }
}

export const getProducts = async (
  params?: Record<string, string | number> | URLSearchParams,
  lang?: string
): Promise<ProductsResponse> => {
  const { data } = await axios.get<ProductsResponse>(`/products`, {
    headers: {
      'Content-Type': 'application/json',
    },
    params: {
      ...params,
      lang,
    },
  })
  return data
}

export const createProduct = async (formData: FormData): Promise<Product> => {
  const { data } = await axios.post<{ data: Product }>(`/products`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return data.data
}

export const deleteProducts = async (ids: number[]) => {
  const { data } = await axios.post(`/products/bulk-delete`, { ids }, {
    headers: {
        'Content-Type': 'application/json',
    }
  })
  return data
}

export const deleteProduct = async (id: number) => {
    const { data } = await axios.delete(`/products/${id}`)
    return data
}

export const getProduct = async (id: number, lang?: string): Promise<Product> => {
  const { data } = await axios.get<{ data: Product }>(`/products/${id}`, {
    params: {
      lang,
    },
  })
  return data.data
}

export const updateProduct = async (id: number, formData: FormData): Promise<Product> => {
  // Laravel often requires POST with _method=PUT for FormData with files
  formData.append('_method', 'PUT') 
  const { data } = await axios.post<{ data: Product }>(`/products/${id}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return data.data
}

