import { useState, useEffect, useMemo } from 'react'

const USDA_API_KEY = import.meta.env.USDA_API_KEY || 'DEMO_KEY' 

const DEFAULT_SERVING_OPTIONS = [
  {id: '100g', label: 'Per 100g', g: 100},
  {id: 'katori', label: '1 Katori (150ml)', g: 150},
  {id: 'glass', label: '1 Glass (250ml)', g: 250},
  {id: 'cup', label: '1 Cup (250ml)', g: 250},
  {id: 'tbsp', label: '1 Tbsp (15ml)', g: 15},
  {id: 'tsp', label: '1 Tsp (5ml)', g: 5}
]

export default function ManualSearch({ mealType, onAddFood, onCancel }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [warning, setWarning] = useState(null)
  
  const [selectedFood, setSelectedFood] = useState(null)
  const [servingType, setServingType] = useState('100g')
  const [portions, setPortions] = useState(1)

  useEffect(() => {
    const delayDebounceOptions = setTimeout(async () => {
      if (query.trim().length > 2) {
        setLoading(true)
        setWarning(null)
        try {
          // Fetch 50 items so we can sort them nicely
          const res = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&api_key=${USDA_API_KEY}&pageSize=50`)
          const data = await res.json()
          
          if (data && data.foods) {
            let processed = data.foods.map(f => {
              const getNutrient = (id) => f.foodNutrients.find(n => n.nutrientId === id)?.value || 0
              return {
                id: f.fdcId,
                name: f.description,
                brand: f.brandOwner || '',
                dataType: f.dataType,
                servingSize: f.servingSize,
                servingSizeUnit: f.servingSizeUnit,
                calories_per_100g: getNutrient(1008),
                protein_per_100g: getNutrient(1003),
                carbs_per_100g: getNutrient(1005),
                fat_per_100g: getNutrient(1004),
                fiber_per_100g: getNutrient(1079)
              }
            }).filter(f => f.calories_per_100g > 0 || f.protein_per_100g > 0)
            
            // Sort: Generic/Foundation first
            processed.sort((a, b) => {
              const aIsGeneric = !a.brand || a.dataType === 'Foundation' || a.dataType === 'SR Legacy';
              const bIsGeneric = !b.brand || b.dataType === 'Foundation' || b.dataType === 'SR Legacy';
              if (aIsGeneric && !bIsGeneric) return -1;
              if (!aIsGeneric && bIsGeneric) return 1;
              return 0;
            });
            
            processed = processed.slice(0, 20);

            // Variance check
            if (processed.length > 1) {
               const cals = processed.map(p => p.calories_per_100g);
               const maxCals = Math.max(...cals);
               const minCals = Math.min(...cals);
               if (maxCals - minCals > 100) {
                 setWarning("High calorie variance found in these results. Double check the brand or generic type.")
               }
            }
            
            setResults(processed)
          } else {
            setResults([])
          }
        } catch (error) {
          console.error("USDA API error:", error)
        }
        setLoading(false)
      } else {
        setResults([])
        setWarning(null)
      }
    }, 500)

    return () => clearTimeout(delayDebounceOptions)
  }, [query])

  const servingOptions = useMemo(() => {
    if (!selectedFood) return [];
    let opts = [...DEFAULT_SERVING_OPTIONS];
    if (selectedFood.servingSize && selectedFood.servingSizeUnit) {
       opts.unshift({
         id: 'serving', 
         label: `1 Serving (${selectedFood.servingSize}${selectedFood.servingSizeUnit.toLowerCase()})`, 
         g: selectedFood.servingSize
       })
    } else {
       opts.push({id: 'item', label: '1 Item / Piece (100g eq)', g: 100})
    }
    return opts;
  }, [selectedFood])

  const handleSelect = (food) => {
    setSelectedFood(food)
    setServingType(food.servingSize ? 'serving' : '100g')
    setPortions(1)
  }

  const handleLog = () => {
    if (!selectedFood) return
    const activeOpt = servingOptions.find(o => o.id === servingType) || servingOptions[0]
    const totalGrams = activeOpt.g * portions
    const factor = totalGrams / 100

    onAddFood({
      food_name: selectedFood.name,
      quantity_g: Math.round(totalGrams),
      calories: Number((selectedFood.calories_per_100g * factor).toFixed(1)),
      protein_g: Number((selectedFood.protein_per_100g * factor).toFixed(1)),
      carbs_g: Number((selectedFood.carbs_per_100g * factor).toFixed(1)),
      fat_g: Number((selectedFood.fat_per_100g * factor).toFixed(1)),
      fiber_g: Number((selectedFood.fiber_per_100g * factor).toFixed(1)),
      source: 'manual',
      meal_type: mealType
    })
  }

  if (selectedFood) {
    const activeOpt = servingOptions.find(o => o.id === servingType) || servingOptions[0]
    const totalGrams = activeOpt.g * portions
    const factor = totalGrams / 100;
    
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 flex flex-col h-full h-[60dvh]">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="text-[18px] font-bold text-text-primary leading-tight">{selectedFood.name}</h3>
            {selectedFood.brand && <p className="text-[13px] text-text-secondary mt-1">{selectedFood.brand}</p>}
          </div>
          <button onClick={() => setSelectedFood(null)} className="text-[13px] font-medium text-accent shrink-0 ml-2">Change</button>
        </div>

        <div className="rounded-[12px] border border-border bg-bg-subtle p-4 mb-6 text-center shrink-0">
          <div className="text-[28px] font-bold text-text-primary mb-1">
            {Math.round(selectedFood.calories_per_100g * factor)} <span className="text-[15px] font-medium text-text-secondary">kcal</span>
          </div>
          <div className="flex justify-center gap-4 text-[13px] text-text-secondary">
            <span>P: {(selectedFood.protein_per_100g * factor).toFixed(1)}g</span>
            <span>C: {(selectedFood.carbs_per_100g * factor).toFixed(1)}g</span>
            <span>F: {(selectedFood.fat_per_100g * factor).toFixed(1)}g</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto mb-4">
          <label className="text-[15px] font-medium text-text-primary mb-2 block">Serving Size</label>
          <select 
            value={servingType} 
            onChange={(e) => setServingType(e.target.value)}
            className="w-full rounded-[8px] border border-border bg-bg-surface px-3 py-3 text-[15px] outline-none focus:border-accent mb-4"
          >
            {servingOptions.map(opt => (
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
          <button onClick={onCancel} className="flex-1 rounded-[8px] border border-border py-3 font-medium text-text-secondary hover:bg-bg-subtle transition-colors">Cancel</button>
          <button onClick={handleLog} className="flex-1 rounded-[8px] bg-accent py-3 font-medium text-white transition-colors hover:bg-accent-dark">Log Food</button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full h-[60dvh]">
      <div className="mb-4 shrink-0">
        <input 
          type="text" 
          placeholder="Search USDA database..." 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-[8px] border border-border bg-bg-surface px-4 py-3 text-[15px] outline-none transition-colors focus:border-accent shadow-sm"
          autoFocus
        />
        {warning && (
          <div className="mt-2 text-[12px] bg-warning/10 text-warning px-3 py-2 rounded-[6px] border border-warning/30">
            ⚠️ {warning}
          </div>
        )}
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="text-center py-8 text-[13px] text-text-secondary">Searching...</div>
        ) : results.length > 0 ? (
          <ul className="divide-y divide-border">
            {results.map((food) => (
              <li key={food.id} className="py-2">
                <button 
                  onClick={() => handleSelect(food)}
                  className="flex w-full flex-col text-left hover:bg-bg-subtle p-2 rounded-[8px] transition-colors"
                >
                  <span className="text-[15px] font-medium text-text-primary line-clamp-1">{food.name}</span>
                  <div className="mt-1 flex items-center justify-between w-full">
                    <span className={`text-[12px] px-2 py-0.5 rounded-[4px] ${(!food.brand || food.dataType === 'Foundation' || food.dataType === 'SR Legacy') ? 'bg-accent/10 text-accent' : 'bg-border text-text-secondary'}`}>
                       {!food.brand ? 'Generic' : food.brand.slice(0, 15)}
                    </span>
                    <span className="text-[13px] font-medium text-accent">{Math.round(food.calories_per_100g)} kcal / 100g</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        ) : query.length > 2 ? (
          <div className="text-center py-8 text-[13px] text-text-secondary">No results found</div>
        ) : (
          <div className="text-center py-8 text-[13px] text-text-secondary">Type at least 3 characters to search</div>
        )}
      </div>
    </div>
  )
}
