import { Outlet } from 'react-router-dom'

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-cream-100 via-cream-200 to-peach-50 flex items-center justify-center p-4">

      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-peach-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-peach-300/20 rounded-full blur-3xl" />
      </div>

      {/* Content */}
      <div className="relative w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-brand flex items-center justify-center mx-auto shadow-glow mb-3">
            <span className="text-white font-bold text-xl font-poppins">F</span>
          </div>
          <h1 className="text-2xl font-bold text-dark-800 font-poppins">
            FIN<span className="text-gradient">ORA</span>
          </h1>
          <p className="text-dark-400 text-sm mt-1">Your personal finance, simplified</p>
        </div>

        {/* Page content */}
        <Outlet />

      </div>
    </div>
  )
}
