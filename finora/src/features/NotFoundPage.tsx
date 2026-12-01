import { Link } from 'react-router-dom'
import Button from '@/components/ui/Button'

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-cream-100 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-brand flex items-center justify-center mx-auto shadow-glow mb-6">
          <span className="text-white font-bold text-2xl">F</span>
        </div>
        <h1 className="text-6xl font-bold text-dark-800 mb-2">404</h1>
        <p className="text-dark-400 mb-6">This page does not exist</p>
        <Link to="/dashboard">
          <Button>Go to dashboard</Button>
        </Link>
      </div>
    </div>
  )
}
