import { redirect } from "next/navigation"

export default function Home() {
  // Mặc định user vào localhost:3000 sẽ bị đẩy sang /login trước
  redirect("/login")
}

