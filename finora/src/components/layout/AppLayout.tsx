import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar    from './Sidebar'
import Topbar     from './Topbar'
import BottomNav  from './BottomNav'

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen bg-cream-100 overflow-hidden">

      {/* Sidebar — hidden on mobile, visible on lg+ */}
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">

        {/* Topbar */}
        <Topbar onMenuClick={() => setSidebarOpen(true)} />

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-6">
            <Outlet />
          </div>
        </main>

      </div>

      {/* Bottom navigation — mobile only */}
      <BottomNav />

    </div>
  )
}
