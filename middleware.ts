import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';

// Define public routes that don't require authentication
const publicRoutes = ['/login', '/register', '/'];

// Define protected routes that require authentication
const protectedRoutes = ['/dashboard'];

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const user = await getUserFromRequest(request);

  // Debug logging
  const token = request.cookies.get('auth-token')?.value;
  console.log('Middleware:', {
    pathname,
    hasToken: !!token,
    hasUser: !!user,
    tokenPreview: token ? token.substring(0, 20) + '...' : 'none'
  });

  // Check if current route is public
  const isPublicRoute = publicRoutes.some(route => 
    pathname === route || pathname.startsWith(route + '/')
  );

  // Check if current route is protected
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname === route || pathname.startsWith(route + '/')
  );

  // If user is not authenticated and trying to access protected route
  if (!user && isProtectedRoute) {
    console.log('Redirecting to login - no user for protected route');
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // If user is authenticated and trying to access auth routes
  if (user && (pathname === '/login' || pathname === '/register')) {
    console.log('Redirecting to dashboard - user accessing auth route');
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Allow the request to continue
  return NextResponse.next();
}

// Configure which paths this middleware should run on
export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
