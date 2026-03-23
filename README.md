# OEE Management System - Frontend

Hệ thống quản lý Hiệu suất Thiết bị Tổng thể (OEE - Overall Equipment Effectiveness) dành cho nhà máy sản xuất hiện đại.

## 🚀 Công nghệ sử dụng

Dự án được xây dựng trên nền tảng các công nghệ mới nhất:

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Library**: [React 19](https://react.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) (Oxide engine)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Data Fetching**: [@tanstack/react-query](https://tanstack.com/query/latest)
- **UI Components**: [Radix UI](https://www.radix-ui.com/) & [Shadcn UI](https://ui.shadcn.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Validation**: [Zod](https://zod.dev/)
- **HTTP Client**: [Axios](https://axios-http.com/)

## 📦 Các phân hệ chính

1.  **Dashboard**: Theo dõi OEE thời gian thực, biểu đồ hiệu suất, trạng thái máy.
2.  **Master Data**: Quản lý dữ liệu gốc gồm Thiết bị (Equipment), Sản phẩm (Products), Khu vực sản xuất (Production Areas).
3.  **Production**: Quản lý lệnh sản xuất, ca làm việc và trạng thái vận hành.
4.  **Reports**: Hệ thống báo cáo OEE Index, báo cáo dừng máy và hiệu suất.
5.  **System**: Quản trị người dùng và phân quyền hệ thống.

## 🛠 Cài đặt và Chạy thử

### Yêu cầu hệ thống
- **Node.js**: >= 20.9.0
- **npm** or **pnpm**

### Các bước thực hiện

1.  **Cài đặt phụ thuộc:**
    ```bash
    npm install
    ```

2.  **Cấu hình môi trường:**
    Tạo tệp `.env.local` từ `.env` (nếu có) và điền các thông tin API Backend.

3.  **Chạy chế độ phát triển:**
    ```bash
    npm run dev
    ```
    Ứng dụng sẽ chạy tại: `http://localhost:3000`

4.  **Build sản phẩm:**
    ```bash
    npm run build
    ```

## 📂 Cấu trúc thư mục

- `/app`: Chứa các route (Next.js App Router).
- `/components`: Các UI components dùng chung (Base & UI).
- `/features`: Logic và components theo từng tính năng nghiệp vụ.
- `/hooks`: Các custom hooks.
- `/lib`: Các thư viện tiện ích (axios client, utils...).
- `/store`: Quản lý state toàn cục với Zustand.
- `/styles`: Chứa tệp CSS core và cấu hình Tailwind.

---
© 2026 OEE Management System. All rights reserved.
