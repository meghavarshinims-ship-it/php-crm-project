// src/api/defaultEmailTemplatesApi.ts

import axios from "axios"

const BASE_URL = "/default-email-templates"

// 🔹 Get all templates (with optional pagination and search)
export const getDefaultEmailTemplates = async (page = 1, search = "") => {
    const { data } = await axios.get(BASE_URL, {
        params: { page, search },
    })
    return data
}

// 🔹 Get template by ID
export const getDefaultEmailTemplateById = async (id: number) => {
    const { data } = await axios.get(`${BASE_URL}/${id}`)
    return data
}

// 🔹 Create a new template
export const createDefaultEmailTemplate = async (payload: {
    template_name: string
    content: string
}) => {
    const { data } = await axios.post(BASE_URL, payload)
    return data
}

// 🔹 Update template by ID
export const updateDefaultEmailTemplate = async (
    id: number,
    payload: { template_name: string; content: string }
) => {
    const { data } = await axios.put(`${BASE_URL}/${id}`, payload)
    return data
}

// 🔹 Delete template by ID
export const deleteDefaultEmailTemplate = async (id: number) => {
    const { data } = await axios.delete(`${BASE_URL}/${id}`)
    return data
}
