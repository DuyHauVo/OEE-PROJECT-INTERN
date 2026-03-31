import type { SystemUser } from '@/features/system-users/types'

/** Chỉ dùng cho story/dev; trang thật lấy từ API */
export const mockSystemUsers: SystemUser[] = [
  {
    id: 'u-1',
    code: 'USR001',
    name: 'Nguyễn Văn An',
    email: 'an.nguyen@company.com',
    phone: '0901234567',
    department: 'Sản xuất',
    roleId: '',
    role: 'Quản lý',
    status: 'active',
    createdAt: '2024-01-15',
  },
  {
    id: 'u-2',
    code: 'USR002',
    name: 'Trần Thị Bình',
    email: 'binh.tran@company.com',
    phone: '0912345678',
    department: 'Kỹ thuật',
    roleId: '',
    role: 'Nhân viên',
    status: 'active',
    createdAt: '2024-02-20',
  },
]
