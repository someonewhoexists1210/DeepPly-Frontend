import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'

export default function RootLayout() {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-20 top-24 h-72 w-72 rounded-full bg-ocean-500/20 blur-[100px]" />
        <div className="absolute right-0 top-72 h-80 w-80 rounded-full bg-blue-700/25 blur-[120px]" />
      </div>

      <Navbar />

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}