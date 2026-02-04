import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Mesh Map Tool',
  description: 'Interactive mesh subdivision tool for maps',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
