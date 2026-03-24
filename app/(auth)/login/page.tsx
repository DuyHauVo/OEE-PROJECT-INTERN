import Image from "next/image"
import { LoginForm } from "@/features/auth/components/login-form"

export default function LoginPage() {
  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      {/* Cột trái: Ảnh nền / Thương hiệu (Chỉ hiện trên màn hình lớn) */}
      <div className="relative hidden w-0 flex-1 lg:block overflow-hidden">
        {/* Lớp phủ mờ Aesthetic Gradient */}
        <div className="absolute inset-0 bg-[#07090D]/60 backdrop-blur-[2px] z-10" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090D] via-[#07090D]/40 to-transparent z-20" />
        
        {/* Bạn có thể thay đường dẫn ảnh OEE thực tế của nhà máy vào đây */}
        <Image
          className="absolute inset-0 h-full w-full object-cover"
          src="/images/oee-industrial-bg.jpg" // Đổi lại thành đường dẫn thực tế hoặc xoá nếu muốn dùng màu gradient
          alt="DI.OEE Dashboard Background"
          width={1920}
          height={1080}
          priority
        />
        
        {/* Chữ nổi bật trên nền */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 w-full px-12 text-center flex flex-col items-center">
            {/* Logo DI.OEE */}
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary shadow-xl shadow-primary/20">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-white"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
              </div>
              <span className="text-4xl font-bold tracking-tight text-white">DI.OEE</span>
            </div>
            
            <h1 className="text-3xl font-bold tracking-tight text-white mb-4 drop-shadow-lg">
              Giám Sát Sản Xuất Vận Hành
            </h1>
            <p className="text-lg text-slate-300 max-w-xl text-center leading-relaxed">
              Hệ thống quản lý hiệu suất tổng thể thiết bị. Tối ưu hóa năng lực nhà máy thông qua dữ liệu thời gian thực và phân tích chuyên sâu.
            </p>
        </div>
      </div>

      {/* Cột phải: Form Đăng nhập */}
      <div className="flex flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:flex-none lg:px-20 xl:px-24 bg-background border-l border-border">
        <div className="mx-auto w-full max-w-sm lg:w-96">
          <div className="lg:hidden flex justify-center mb-8">
            <span className="text-3xl font-extrabold tracking-tight text-primary flex items-center gap-2">
               <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
               DI.OEE
            </span>
          </div>
          
          <div className="text-center lg:text-left">
            <h2 className="mt-2 text-2xl/9 font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Đăng nhập hệ thống
            </h2>
            <p className="mt-2 text-sm/6 text-slate-500 dark:text-slate-400">
              Vui lòng điền thông tin tài khoản bên dưới
            </p>
          </div>

          <div className="mt-10">
            <LoginForm />
          </div>
        </div>
      </div>
    </div>
  )
}
