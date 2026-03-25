import { getAccessToken } from "./client"

export interface TenantId {
  entityType: "TENANT"
  id: string
}

export interface Tenant {
  id: TenantId
  createdTime: number
  title: string
  name: string
  region: string
  tenantProfileId: {
    entityType: "TENANT_PROFILE"
    id: string
  }
  country?: string
  state?: string
  city?: string
  address?: string
  address2?: string
  zip?: string
  phone?: string
  email?: string
  code?: string
  imageUrl?: string
  description?: string
  additionalInfo?: any
}

export interface PageData<T> {
  data: T[]
  totalPages: number
  totalElements: number
  hasNext: boolean
}

const BASE_URL = 'http://cloud.datainsight.vn:5010/api'

export const tenantApi = {
  getTenants: async (page = 0, pageSize = 100): Promise<PageData<Tenant>> => {
    const token = getAccessToken()
    const res = await fetch(`${BASE_URL}/tenants?page=${page}&pageSize=${pageSize}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    })

    if (!res.ok) {
      throw new Error("Không thể tải danh sách Tenant")
    }

    return res.json()
  },

  getTenantById: async (id: string): Promise<Tenant> => {
    const token = getAccessToken()
    const res = await fetch(`${BASE_URL}/tenants/${id}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (!res.ok) {
      throw new Error("Không thể tải thông tin Tenant")
    }

    return res.json()
  },

  createTenant: async (data: any): Promise<Tenant> => {
    const token = getAccessToken()
    const res = await fetch(`${BASE_URL}/tenants`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    })

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || "Lỗi khi tạo Tenant")
    }

    return res.json()
  },

  updateTenant: async (id: string, data: any): Promise<Tenant> => {
    const token = getAccessToken()
    const res = await fetch(`${BASE_URL}/tenants/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    })

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || "Lỗi khi cập nhật Tenant")
    }

    return res.json()
  },

  deleteTenant: async (tenantId: string): Promise<void> => {
    const token = getAccessToken()
    const res = await fetch(`${BASE_URL}/tenants/${tenantId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (!res.ok) {
      throw new Error("Lỗi khi xóa Tenant")
    }
  },
}
