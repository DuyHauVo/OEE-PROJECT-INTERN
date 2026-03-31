export interface SystemUser {
  id: string
  code: string
  /** API may return displayName + name */
  name: string
  displayName?: string
  email: string
  phone: string
  department: string
  roleId: string
  /** Resolved role label for table */
  role?: string
  avatar?: string
  status: 'active' | 'inactive'
  createdAt?: string
}
