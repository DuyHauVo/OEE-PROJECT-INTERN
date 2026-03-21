"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { Loader2, Eye, EyeOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import apiClient, { setAccessToken } from "@/lib/api/client"
import { jwtDecode } from "jwt-decode"
import { useAuthStore } from "@/store/authStore"

// Khai báo Schema Validate Form (tương đương Yup)
const loginSchema = z.object({
  username: z.string().min(1, { message: "Vui lòng nhập tên đăng nhập." }),
  password: z.string().min(1, { message: "Vui lòng nhập mật khẩu." }),
  rememberMe: z.boolean().default(false),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginForm() {
  const router = useRouter()
  const [isLoading, setIsLoading] = React.useState<boolean>(false)
  const [showPassword, setShowPassword] = React.useState<boolean>(false)
  const setAuth = useAuthStore(state => state.setAuth)

  // Khởi tạo Form React Hook Form + Zod Resolver
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
      rememberMe: false,
    },
  })

  // Load state Remember Me (Ghi nhớ đăng nhập) từ Local Storage giống dự án cũ
  React.useEffect(() => {
    const savedEmail = localStorage.getItem('savedEmail');
    const savedPassword = localStorage.getItem('savedPassword');
    const savedRememberMe = localStorage.getItem('rememberMe') === 'true';

    if (savedRememberMe) {
      form.setValue('username', savedEmail || '')
      form.setValue('password', savedPassword || '')
      form.setValue('rememberMe', true)
    }
  }, [form])

  async function onSubmit(data: LoginFormValues) {
    setIsLoading(true)

    try {
      // Direct call to Backend via Rewrite (proxy handles the path)
      const response = await apiClient.post('/login', {
        username: data.username, 
        password: data.password
      })
      
      const resData = response.data || response; // axios responses unwrap via interceptor to res.data if not overridden, wait my unified client.ts didn't return response.data like api.ts did.

      // We need to check if the unified client returns response or response.data. In our client interceptor `(response) => response`. So we get `response.data`.
      const token = resData.token || resData.accessToken;
      const refreshToken = resData.refreshToken;

      // Access Token (8h)
      setAccessToken(token);
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
      document.cookie = "isLoggedIn=true; path=/; max-age=28800";
      
      // Decode để lấy role và lưu localStorage
      const decodedToken: any = jwtDecode(token)
      const role = decodedToken.user ? decodedToken.user.role : decodedToken.role;
      localStorage.setItem('role', role)

      // Update Zustand
      setAuth({
        id: decodedToken.id || '',
        username: data.username,
        role: role,
        token: token,
      })
      localStorage.setItem('role', role)

      // Xử lý Ghi nhớ thông tin (Chỉ lưu user credentials cho Auto-fill)
      if (data.rememberMe) {
        localStorage.setItem('savedEmail', data.username)
        localStorage.setItem('savedPassword', data.password)
        localStorage.setItem('rememberMe', 'true')
      } else {
        localStorage.removeItem('savedEmail')
        localStorage.removeItem('savedPassword')
        localStorage.setItem('rememberMe', 'false')
      }

      toast.success('Đăng nhập thành công!', {
         description: `Chào mừng bạn quay trở lại, quyền hệ thống: ${role}`,
      })
      
      // Refresh trang để state AuthGuard update hoặc redirect
      if (role === 'CNVH') {
          window.location.href = '/dashboard/mobile';
      } else {
          window.location.href = '/dashboard';
      }

    } catch (error: any) {
        console.error("Login failed: ", error);
        toast.error('Lỗi kết nối máy chủ');
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="grid gap-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          {/* Tên đăng nhập */}
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-slate-700 dark:text-slate-300">Tên đăng nhập</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Nhập tên đăng nhập"
                    autoCapitalize="none"
                    autoComplete="username"
                    autoCorrect="off"
                    disabled={isLoading}
                    className="h-11 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-slate-200 dark:border-slate-800"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Mật khẩu */}
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-slate-700 dark:text-slate-300">Mật khẩu</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      autoCapitalize="none"
                      autoComplete="current-password"
                      disabled={isLoading}
                      className="h-11 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-slate-200 dark:border-slate-800 pr-10"
                      {...field}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-5 w-5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Ghi nhớ tài khoản */}
          <div className="flex items-center justify-between mt-6">
            <FormField
              control={form.control}
              name="rememberMe"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                      className="border-slate-300 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 rounded"
                    />
                  </FormControl>
                  <FormLabel className="text-sm font-normal text-slate-600 dark:text-slate-400 cursor-pointer">
                    Ghi nhớ đăng nhập
                  </FormLabel>
                </FormItem>
              )}
            />

            <a href="#" className="text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300 transition-colors">
              Quên mật khẩu?
            </a>
          </div>

          <Button 
            disabled={isLoading} 
            type="submit" 
            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20 transition-all font-medium text-base mt-2"
          >
            {isLoading && (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            )}
            Đăng nhập
          </Button>
        </form>
      </Form>
    </div>
  )
}
