import { supabase } from '../lib/supabase'

export default function Home() {
  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      <p>Welcome to Recomp!</p>
      <button 
        onClick={handleLogout}
        className="mt-4 rounded-[8px] bg-accent px-4 py-2 font-medium text-white transition-colors hover:bg-accent-dark"
      >
        Sign Out
      </button>
    </div>
  )
}
