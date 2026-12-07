import './globals.css'
import Providers from '@/components/Providers'

export const metadata = {
  title: 'Sistem Manajemen Inventaris Lab',
  description: 'Sistem Manajemen Inventaris dan Aset Laboratorium',
}

export default function RootLayout({ children }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
