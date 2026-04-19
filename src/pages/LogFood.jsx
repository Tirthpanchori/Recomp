import { useState, useEffect, useMemo } from 'react'
import { useProfile } from '../hooks/useProfile'
import { useFoodLog } from '../hooks/useFoodLog'
import DailyFoodView from '../components/FoodLog/DailyFoodView'
import MacroBar from '../components/FoodLog/MacroBar'
import ManualSearch from '../components/FoodLog/ManualSearch'
import PhotoUpload from '../components/FoodLog/PhotoUpload'
import QuickAdd from '../components/FoodLog/QuickAdd'
import { Plus, X, Search, Camera, Clock } from 'lucide-react'

export default function LogFood() {
  const { session, profile } = useProfile()
  const { getDailyLogs, saveFoodLog } = useFoodLog()
  
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  
  // Modal state
  const [isAdding, setIsAdding] = useState(false)
  const [addMethod, setAddMethod] = useState(null) // 'search', 'photo', 'quick'
  const [mealType, setMealType] = useState('snack')

  const dateStr = new Date().toLocaleDateString('en-CA')

  const loadLogs = async () => {
    if (!session?.user?.id) return
    setLoading(true)
    const { data } = await getDailyLogs(session.user.id, dateStr)
    setLogs(data || [])
    setLoading(false)
  }

  useEffect(() => {
    loadLogs()
  }, [session])

  const handleAddFood = async (foodData) => {
    setLoading(true)
    const res = await saveFoodLog(session.user.id, foodData)
    if (res.error) {
      alert("Error saving food: " + res.error.message)
    } else {
      await loadLogs()
      setAddMethod(null)
      setIsAdding(false)
    }
    setLoading(false)
  }

  // Calculate totals
  const totals = useMemo(() => {
    return logs.reduce((acc, log) => ({
      calories: acc.calories + (log.calories || 0),
      protein_g: acc.protein_g + (log.protein_g || 0),
      carbs_g: acc.carbs_g + (log.carbs_g || 0),
      fat_g: acc.fat_g + (log.fat_g || 0)
    }), { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 })
  }, [logs])

  // Protein alert logic: under 50% target by 3pm local time
  const showProteinAlert = useMemo(() => {
    if (!profile) return false
    const hour = new Date().getHours()
    if (hour >= 15 && totals.protein_g < (profile.protein_target_g * 0.5)) {
      return true
    }
    return false
  }, [totals.protein_g, profile])

  if (!profile) return null

  return (
    <div className="flex min-h-screen flex-col bg-bg-base p-4 pb-24 max-w-md mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Today's Log</h1>
      </div>

      {showProteinAlert && (
        <div className="mb-4 rounded-[8px] bg-warning/10 border border-warning/30 p-3 text-[14px] font-medium text-warning flex items-start gap-2">
          <Clock className="w-5 h-5 shrink-0 mt-0.5" />
          <span>You're behind on protein — add a high-protein snack!</span>
        </div>
      )}

      {/* Macros Section */}
      <div className="mb-6 rounded-[12px] bg-bg-surface p-5 shadow-card border border-border">
        <div className="mb-5">
           <MacroBar 
             label="Calories" 
             current={totals.calories} 
             target={profile.calorie_target} 
             unit=" kcal" 
             isThick={false} 
           />
        </div>
        <div className="space-y-4">
           <MacroBar 
             label="Protein" 
             current={totals.protein_g} 
             target={profile.protein_target_g} 
             isThick={true} 
           />
           <MacroBar 
             label="Carbs" 
             current={totals.carbs_g} 
             target={profile.carbs_target_g} 
           />
           <MacroBar 
             label="Fat" 
             current={totals.fat_g} 
             target={profile.fat_target_g} 
           />
        </div>
      </div>

      {/* Food Log View */}
      {loading && logs.length === 0 ? (
        <div className="text-center text-text-secondary py-12">Loading logs...</div>
      ) : (
        <DailyFoodView logs={logs} />
      )}

      {/* Add Button */}
      <button 
        onClick={() => setIsAdding(true)}
        className="fixed bottom-6 right-1/2 translate-x-1/2 flex items-center gap-2 rounded-full bg-accent px-6 py-4 font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95 z-40"
      >
        <Plus className="h-6 w-6" />
        <span>Add Food</span>
      </button>

      {/* Add Food Bottom Sheet Modal */}
      {isAdding && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full h-[90vh] rounded-t-[16px] bg-bg-base p-4 shadow-xl flex flex-col animate-in slide-in-from-bottom max-w-md mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-[20px] font-bold text-text-primary">
                {addMethod === 'search' ? 'Search Food' : addMethod === 'photo' ? 'Photo Analysis' : addMethod === 'quick' ? 'Quick Add' : 'Log Meal'}
              </h2>
              <button 
                onClick={() => addMethod ? setAddMethod(null) : setIsAdding(false)} 
                className="rounded-full p-2 bg-bg-surface text-text-secondary hover:text-text-primary border border-border"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!addMethod ? (
              <div className="flex-1 overflow-y-auto">
                <div className="mb-6">
                  <label className="mb-2 block text-[15px] font-medium text-text-primary">Which meal?</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['breakfast', 'lunch', 'dinner', 'snack'].map(m => (
                      <button 
                        key={m}
                        onClick={() => setMealType(m)}
                        className={`py-3 rounded-[8px] border text-[15px] font-medium capitalize transition-colors ${mealType === m ? 'border-accent bg-accent-light text-accent-dark' : 'border-border bg-bg-surface text-text-primary'}`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <button onClick={() => setAddMethod('photo')} className="w-full flex items-center gap-4 rounded-[12px] bg-bg-surface p-4 border border-border hover:bg-bg-subtle transition-colors">
                    <div className="bg-accent/10 p-3 rounded-full text-accent"><Camera className="h-6 w-6" /></div>
                    <div className="text-left">
                      <div className="font-bold text-text-primary text-[15px]">AI Photo Upload</div>
                      <div className="text-[13px] text-text-secondary">Snap a pic or upload a photo of your plate</div>
                    </div>
                  </button>
                  <button onClick={() => setAddMethod('search')} className="w-full flex items-center gap-4 rounded-[12px] bg-bg-surface p-4 border border-border hover:bg-bg-subtle transition-colors">
                    <div className="bg-accent/10 p-3 rounded-full text-accent"><Search className="h-6 w-6" /></div>
                    <div className="text-left">
                      <div className="font-bold text-text-primary text-[15px]">Manual Search</div>
                      <div className="text-[13px] text-text-secondary">Search the full USDA database</div>
                    </div>
                  </button>
                  <button onClick={() => setAddMethod('quick')} className="w-full flex items-center gap-4 rounded-[12px] bg-bg-surface p-4 border border-border hover:bg-bg-subtle transition-colors">
                    <div className="bg-accent/10 p-3 rounded-full text-accent"><Clock className="h-6 w-6" /></div>
                    <div className="text-left">
                      <div className="font-bold text-text-primary text-[15px]">Quick Add</div>
                      <div className="text-[13px] text-text-secondary">Recent & favourite custom foods</div>
                    </div>
                  </button>
                </div>
              </div>
            ) : addMethod === 'search' ? (
              <ManualSearch mealType={mealType} onAddFood={handleAddFood} onCancel={() => setAddMethod(null)} />
            ) : addMethod === 'photo' ? (
              <PhotoUpload mealType={mealType} onAddFood={handleAddFood} onCancel={() => setAddMethod(null)} />
            ) : (
              <QuickAdd userId={session.user.id} mealType={mealType} onAddFood={handleAddFood} onCancel={() => setAddMethod(null)} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
