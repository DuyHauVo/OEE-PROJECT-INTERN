import { AuthGuard } from "@/features/auth/components/auth-guard"

/**
 * Protected Layout: Bao bọc tất cả các trang cần đăng nhập. 
 * AuthGuard sẽ kiểm tra token và redirect về /login nếu chưa đăng nhập.
 */
export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard>
      {children}
    </AuthGuard>
  )
}
