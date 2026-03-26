export interface SystemUser {
  id: string
  code: string
  name: string
  email: string
  password: string
  phone: string
  department: string
  role: string
  avatar?: string
  status: 'active' | 'inactive'
  createdAt: string
}
