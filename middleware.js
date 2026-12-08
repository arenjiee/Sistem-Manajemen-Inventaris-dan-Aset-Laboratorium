import { withAuth } from 'next-auth/middleware'

export default withAuth({
  callbacks: {
    authorized: ({ token }) => !!token,
  },
})

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/assets/:path*',
    '/categories/:path*',
    '/locations/:path*',
    '/loans/:path*',
    '/damages/:path*',
    '/maintenance/:path*',
    '/reports/:path*',
    '/scan/:path*',
    '/users/:path*',
    '/audit-logs/:path*',
    '/api/assets/:path*',
  ],
}
