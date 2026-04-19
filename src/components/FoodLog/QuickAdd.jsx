import { useState, useEffect, useMemo } from 'react'
import { useFoodLog } from '../../hooks/useFoodLog'

const DEFAULT_SERVING_OPTIONS = [
  {id: '100g', label: 'Per 100g', g: 100},
  {id: 'katori', label: '1 Katori (150ml)', g: 150},
  {id: 'glass', label: '1 Glass (250ml)', g: 250},
  {id: 'cup', label: '1 Cup (250ml)', g: 250},
  {id: 'tbsp', label: '1 Tbsp (15ml)', g: 15},
  {id: 'tsp', label: '1 Tsp (5ml)', g: 5},
  {id: 'item', label: '1 Item / Piece (100g eq)', g: 100}
]

export default function QuickAdd({ userId, mealType, onAddFood, onCancel }) {
  const [tab, setTab] = useState('recent') // 'recent', 'favourites', 'meals'
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const { getRecentFoods, getFavouriteFoods, getSavedMeals, createSavedMeal, logSavedMeal } = useFoodLog()

  // Selection state 
  const [selectedItem, setSelectedItem] = useState(null)
  const [servingType, setServingType] = useState('100g')
  const [portions, setPortions] = useState(1)
  
  // Custom meal creation state
  const [isCreatingMeal, setIsCreatingMeal] = useState(false)
  const [mealForm, setMealForm] = useState({ name: '', calories: '', protein_g: '', carbs_g: '', fat_g: '' })
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!isCreatingMeal) {
      loadData()
    }
  }, [tab, isCreatingMeal])

  const loadData = async () => {
    setLoading(true)
    let res;
    if (tab === 'recent') res = await getRecentFoods(userId)
    else if (tab === 'favourites') res = await getFavouriteFoods(userId)
    else Object.assign(res = await getSavedMeals(userId))
    
    setItems(res?.data || [])
    setLoading(false)
  }

  const handleCreateMeal = async () => {
    if (!mealForm.name || !mealForm.calories) return
    setCreating(true)
    await createSavedMeal(userId, {
      name: mealForm.name,
      calories: Number(mealForm.calories),
      protein_g: Number(mealForm.protein_g || 0),
      carbs_g: Number(mealForm.carbs_g || 0),
      fat_g: Number(mealForm.fat_g || 0)
    })
    setCreating(false)
    setIsCreatingMeal(false)
    setMealForm({ name: '', calories: '', protein_g: '', carbs_g: '', fat_g: '' })
  }

  const handleLog = async () => {
    if (!selectedItem) return
    
    // Custom Meals workflow
    if (tab === 'meals') {
      await logSavedMeal(userId, selectedItem, mealType)
      onCancel() // close directly, no generic onAddFood needed here since LogSavedMeal writes to DB
      // Note: we can trigger a reload natively in LogFood, but since it depends on state, 
      // let's pass it via onAddFood directly so LogFood reloads correctly:
      onAddFood(null) // hacky way to force LogFood to reload
      return
    }

    // Recent / Favourites workflow
    const activeOpt = DEFAULT_SERVING_OPTIONS.find(o => o.id === servingType) || DEFAULT_SERVING_OPTIONS[0]
    const totalGrams = activeOpt.g * portions
    const factor = totalGrams / 100

    onAddFood({
      food_name: selectedItem.name,
      quantity_g: Math.round(totalGrams),
      calories: Number((selectedItem.calories_per_100g * factor).toFixed(1)),
      protein_g: Number((selectedItem.protein_per_100g * factor).toFixed(1)),
      carbs_g: Number((selectedItem.carbs_per_100g * factor).toFixed(1)),
      fat_g: Number((selectedItem.fat_per_100g * factor).toFixed(1)),
      fiber_g: Number((selectedItem.fiber_per_100g * factor).toFixed(1)),
      source: tab,
      meal_type: mealType
    })
  }

  if (isCreatingMeal) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
        <h3 className="mb-4 text-[18px] font-bold text-text-primary">Create Saved Meal</h3>
        <div className="space-y-4 mb-6">
          <div>
            <label className="mb-1 block text-[13px] font-medium text-text-secondary">Meal Name</label>
            <input type="text" placeholder="e.g. Hostel Dal Rice" value={mealForm.name} onChange={e => setMealForm({...mealForm, name: e.target.value})} className="w-full rounded-[8px] border border-border bg-bg-surface px-3 py-2 text-[15px] outline-none focus:border-accent" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-[13px] font-medium text-text-secondary">Total Calories</label>
              <input type="number" placeholder="kcal" value={mealForm.calories} onChange={e => setMealForm({...mealForm, calories: e.target.value})} className="w-full rounded-[8px] border border-border bg-bg-surface px-3 py-2 text-[15px] outline-none focus:border-accent" />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-text-secondary">Protein (g)</label>
              <input type="number" placeholder="g" value={mealForm.protein_g} onChange={e => setMealForm({...mealForm, protein_g: e.target.value})} className="w-full rounded-[8px] border border-border bg-bg-surface px-3 py-2 text-[15px] outline-none focus:border-accent" />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-text-secondary">Carbs (g)</label>
              <input type="number" placeholder="g" value={mealForm.carbs_g} onChange={e => setMealForm({...mealForm, carbs_g: e.target.value})} className="w-full rounded-[8px] border border-border bg-bg-surface px-3 py-2 text-[15px] outline-none focus:border-accent" />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-text-secondary">Fat (g)</label>
              <input type="number" placeholder="g" value={mealForm.fat_g} onChange={e => setMealForm({...mealForm, fat_g: e.target.value})} className="w-full rounded-[8px] border border-border bg-bg-surface px-3 py-2 text-[15px] outline-none focus:border-accent" />
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setIsCreatingMeal(false)} className="flex-1 rounded-[8px] border border-border py-3 font-medium text-text-secondary hover:bg-bg-subtle transition-colors">Cancel</button>
          <button onClick={handleCreateMeal} disabled={creating || !mealForm.name || !mealForm.calories} className="flex-1 rounded-[8px] bg-accent py-3 font-medium text-white transition-colors hover:bg-accent-dark disabled:opacity-50">Save Meal</button>
        </div>
      </div>
    )
  }

  if (selectedItem) {
    if (tab === 'meals') {
      return (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 flex flex-col h-full h-[60dvh]">
          <div className="mb-4 flex items-start justify-between">
            <h3 className="text-[18px] font-bold text-text-primary leading-tight">{selectedItem.name}</h3>
            <button onClick={() => setSelectedItem(null)} className="text-[13px] font-medium text-accent">Change</button>
          </div>
          <div className="mb-6 rounded-[12px] border border-border bg-bg-subtle p-4 text-center">
            <div className="text-[24px] font-bold text-text-primary mb-1">
              {Math.round(selectedItem.calories)} <span className="text-[13px] font-medium text-text-secondary">kcal</span>
            </div>
            <div className="flex justify-center gap-4 text-[13px] text-text-secondary">
              <span>P: {selectedItem.protein_g}g</span>
              <span>C: {selectedItem.carbs_g}g</span>
              <span>F: {selectedItem.fat_g}g</span>
            </div>
          </div>
          <div className="mb-4 flex-1">
            <p className="text-[14px] text-text-secondary text-center">Log this entire custom meal instantly.</p>
          </div>
          <div className="flex gap-3 shrink-0">
            <button onClick={() => setSelectedItem(null)} className="flex-1 rounded-[8px] border border-border py-3 font-medium text-text-secondary hover:bg-bg-subtle transition-colors">Cancel</button>
            <button onClick={handleLog} className="flex-1 rounded-[8px] bg-accent py-3 font-medium text-white transition-colors hover:bg-accent-dark">Log Meal</button>
          </div>
        </div>
      )
    }

    const activeOpt = DEFAULT_SERVING_OPTIONS.find(o => o.id === servingType) || DEFAULT_SERVING_OPTIONS[0]
    const totalGrams = activeOpt.g * portions
    const factor = totalGrams / 100

    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 flex flex-col h-full h-[60dvh]">
        <div className="mb-4 flex items-start justify-between">
          <h3 className="text-[18px] font-bold text-text-primary leading-tight">{selectedItem.name}</h3>
          <button onClick={() => setSelectedItem(null)} className="text-[13px] font-medium text-accent">Change</button>
        </div>

        <div className="mb-6 rounded-[12px] border border-border bg-bg-subtle p-4 text-center shrink-0">
          <div className="text-[24px] font-bold text-text-primary mb-1">
            {Math.round(selectedItem.calories_per_100g * factor)} <span className="text-[13px] font-medium text-text-secondary">kcal</span>
          </div>
          <div className="flex justify-center gap-4 text-[13px] text-text-secondary">
            <span>P: {(selectedItem.protein_per_100g * factor).toFixed(1)}g</span>
            <span>C: {(selectedItem.carbs_per_100g * factor).toFixed(1)}g</span>
            <span>F: {(selectedItem.fat_per_100g * factor).toFixed(1)}g</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto mb-4">
          <label className="text-[15px] font-medium text-text-primary mb-2 block">Serving Size</label>
          <select 
            value={servingType} 
            onChange={(e) => setServingType(e.target.value)}
            className="w-full rounded-[8px] border border-border bg-bg-surface px-3 py-3 text-[15px] outline-none focus:border-accent mb-4"
          >
            {DEFAULT_SERVING_OPTIONS.map(opt => (
              <option key={opt.id} value={opt.id}>{opt.label}</option>
            ))}
          </select>

          <label className="text-[15px] font-medium text-text-primary mb-2 block">Number of Servings</label>
          <div className="flex items-center gap-4 w-full">
            <input 
              type="number" 
              min="0.1" 
              step="0.1"
              value={portions} 
              onChange={(e) => setPortions(Number(e.target.value))} 
              className="w-full rounded-[8px] border border-border bg-bg-surface px-3 py-3 text-[15px] outline-none focus:border-accent text-center" 
            />
            <span className="text-[13px] text-text-secondary w-20 shrink-0">= {Math.round(totalGrams)}g</span>
          </div>
        </div>

        <div className="flex gap-3 shrink-0">
          <button onClick={() => setSelectedItem(null)} className="flex-1 rounded-[8px] border border-border py-3 font-medium text-text-secondary hover:bg-bg-subtle transition-colors">Cancel</button>
          <button onClick={handleLog} className="flex-1 rounded-[8px] bg-accent py-3 font-medium text-white transition-colors hover:bg-accent-dark">Log Food</button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col h-[60dvh]">
      <div className="mb-4 flex gap-4 border-b border-border">
        <button 
          onClick={() => setTab('recent')}
          className={`pb-2 text-[15px] font-medium transition-colors ${tab === 'recent' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary hover:text-text-primary'}`}
        >
          Recent
        </button>
        <button 
          onClick={() => setTab('favourites')}
          className={`pb-2 text-[15px] font-medium transition-colors ${tab === 'favourites' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary hover:text-text-primary'}`}
        >
          Favourites
        </button>
        <button 
          onClick={() => setTab('meals')}
          className={`pb-2 text-[15px] font-medium transition-colors ${tab === 'meals' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary hover:text-text-primary'}`}
        >
          My Meals
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="text-center py-8 text-[13px] text-text-secondary">Loading...</div>
        ) : items.length > 0 ? (
          <ul className="divide-y divide-border">
            {items.map((food) => (
              <li key={food.id} className="py-2">
                <button 
                  onClick={() => { setSelectedItem(food); setServingType('100g'); setPortions(1); }}
                  className="flex w-full flex-col text-left hover:bg-bg-subtle p-2 rounded-[8px] transition-colors"
                >
                  <span className="text-[15px] font-medium text-text-primary line-clamp-1">{food.name}</span>
                  <div className="mt-1 flex items-center justify-between w-full">
                    <span className="text-[13px] text-text-secondary">
                      {tab === 'recent' ? 'Logged recently' : tab === 'favourites' ? `Used ${food.use_count} times` : 'Saved Meal'}
                    </span>
                    {tab === 'meals' ? (
                      <span className="text-[13px] font-medium text-accent">{Math.round(food.calories)} kcal total</span>
                    ) : (
                      <span className="text-[13px] font-medium text-accent">{Math.round(food.calories_per_100g)} kcal/100g</span>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-center py-8 text-[13px] text-text-secondary">
            {tab === 'recent' ? 'No recent foods yet.' : tab === 'favourites' ? 'No favourite foods yet.' : 'No saved meals.'}
          </div>
        )}
        
        {tab === 'meals' && (
           <button 
             onClick={() => setIsCreatingMeal(true)}
             className="w-full mt-4 flex items-center justify-center gap-2 rounded-[8px] border border-border py-4 font-medium text-text-primary hover:bg-bg-subtle transition-colors"
           >
             + Create New Meal
           </button>
        )}
      </div>
      
      <button onClick={onCancel} className="mt-4 w-full py-2 text-[15px] font-medium text-text-secondary hover:text-text-primary shrink-0">
        Close
      </button>
    </div>
  )
}
