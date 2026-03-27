"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { LoginForm } from "@/features/auth/components/LoginForm"

export default function LoginPage() {
  const router = useRouter()

  useEffect(() => {
    const token = localStorage.getItem("accessToken")
    if (token) {
      router.replace("/dashboard")
    }
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-black p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center flex flex-col items-center">
          <img src="/logo.png" alt="OEE Management Logo" className="h-16 object-contain mb-4" />
          <h2 className="text-3xl font-bold text-white tracking-tight">OEE Management</h2>
          <p className="mt-2 text-zinc-400">Đăng nhập tài khoản của bạn</p>
        </div>
        <div className="mt-8 bg-zinc-900/50 p-8 rounded-2xl border border-zinc-800 shadow-2xl backdrop-blur-xl">
          <LoginForm />
        </div>
      </div>
    </div>
  )
}
