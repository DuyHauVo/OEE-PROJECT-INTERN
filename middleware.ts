import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const PUBLIC_ROUTES = ['/login', '/register', '/forgot-password']

// Next.js Middleware
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  const isPublic = PUBLIC_ROUTES.some((route) => pathname.startsWith(route))
  
  // Kiểm tra cookie 'isLoggedIn' (sẽ được set bởi Next.js API route khi login)
  const isLoggedIn = request.cookies.get('isLoggedIn')?.value === 'true'

  if (!isPublic && !isLoggedIn) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (isPublic && isLoggedIn) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
