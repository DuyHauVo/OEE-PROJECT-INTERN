import { getAccessToken } from "./client"
import { PageData } from "./tenant.api"

export interface TbUser {
  id: {
    entityType: "USER"
    id: string
  } | string
  tenantId: {
    entityType: "TENANT"
    id: string
  }
  customerId?: {
    entityType: "CUSTOMER"
    id: string
  } | null
  email: string
  authority: string
  name?: string
  firstName?: string
  lastName?: string
  additionalInfo?: any
}

const BASE_URL = 'http://cloud.datainsight.vn:5010/api'

export const tenantUserApi = {
  getTenantUsers: async (tenantId: string, page = 0, pageSize = 100): Promise<PageData<TbUser>> => {
    const token = getAccessToken()
    const res = await fetch(`${BASE_URL}/users/tenants/${tenantId}?page=${page}&pageSize=${pageSize}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    })

    if (!res.ok) {
      throw new Error("Không thể tải danh sách người dùng của Tenant")
    }

    return res.json()
  },

  createUser: async (data: any): Promise<TbUser> => {
    const token = getAccessToken()
    const res = await fetch(`${BASE_URL}/users`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    })

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}))
      throw new Error(errorData.message || "Lỗi khi tạo người dùng")
    }

    const json = await res.json()
    return json.data
  },

  updateUser: async (id: string, data: any): Promise<TbUser> => {
    const token = getAccessToken()
    const res = await fetch(`${BASE_URL}/users/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    })

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}))
      throw new Error(errorData.message || "Lỗi khi cập nhật người dùng")
    }

    const json = await res.json()
    return json.data
  },

  deleteUser: async (id: string): Promise<void> => {
    const token = getAccessToken()
    const res = await fetch(`${BASE_URL}/users/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}))
      throw new Error(errorData.message || "Lỗi khi xóa người dùng")
    }
  },
}
