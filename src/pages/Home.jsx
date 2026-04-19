import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'

export default function Home() {
  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      <p>Welcome to Recomp!</p>
      
      <div className="mt-8 flex flex-col gap-4 max-w-sm">
        <Link 
          to="/log" 
          className="rounded-[8px] bg-accent p-4 text-center font-bold text-white transition-colors hover:bg-accent-dark shadow-card"
        >
          Go to Food Log (Phase 3 Test)
        </Link>
        
        <button 
          onClick={handleLogout}
          className="rounded-[8px] border border-border p-3 font-medium text-text-secondary transition-colors hover:bg-bg-subtle"
        >
          Sign Out
        </button>
      </div>
    </div>
  )
}
