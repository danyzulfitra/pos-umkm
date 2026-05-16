import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '../lib/context/AuthContext'  // ← GANTI INI

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'SistemPro - Aplikasi Kasir Digital untuk Semua UMKM',
  description: 'Sistem Point of Sale online gratis untuk warung, toko, restoran, dan semua jenis usaha mikro kecil menengah di Indonesia',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id">
      <body className={inter.className}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}