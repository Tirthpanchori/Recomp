import { useMemo } from 'react'

export default function DailyFoodView({ logs }) {
  const mealGroups = useMemo(() => {
    const groups = {
      breakfast: { label: 'Breakfast', items: [], cals: 0, p: 0, c: 0, f: 0 },
      lunch: { label: 'Lunch', items: [], cals: 0, p: 0, c: 0, f: 0 },
      dinner: { label: 'Dinner', items: [], cals: 0, p: 0, c: 0, f: 0 },
      snack: { label: 'Snacks', items: [], cals: 0, p: 0, c: 0, f: 0 }
    }

    logs.forEach(log => {
      const type = log.meal_type || 'snack'
      if (groups[type]) {
        groups[type].items.push(log)
        groups[type].cals += log.calories || 0
        groups[type].p += log.protein_g || 0
        groups[type].c += log.carbs_g || 0
        groups[type].f += log.fat_g || 0
      }
    })

    return ['breakfast', 'lunch', 'dinner', 'snack'].map(key => groups[key]).filter(g => g.items.length > 0)
  }, [logs])

  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[12px] border border-border bg-bg-surface py-12 text-center shadow-card">
        <div className="mb-3 rounded-full bg-bg-subtle p-3">
          <svg className="h-6 w-6 text-text-tertiary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        </div>
        <p className="text-[15px] font-medium text-text-secondary">No food logged today.</p>
        <p className="text-[13px] text-text-tertiary">Tap '+' to add your first meal.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {mealGroups.map((group, i) => (
        <div key={i} className="rounded-[12px] border border-border bg-bg-surface p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between border-b border-border pb-2">
            <h3 className="text-[15px] font-bold text-text-primary">{group.label}</h3>
            <div className="flex items-center gap-3 text-[13px] font-medium text-text-secondary">
              <span className="text-accent">{Math.round(group.cals)} kcal</span>
            </div>
          </div>
          
          <ul className="space-y-3">
            {group.items.map((item, j) => (
              <li key={item.id || j} className="flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] text-text-primary line-clamp-1">{item.food_name}</span>
                  <span className="text-[15px] font-medium text-text-primary ml-4 shrink-0">{Math.round(item.calories)}</span>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-[13px] text-text-tertiary">{item.quantity_g}g {item.source && `· ${item.source}`}</span>
                  <span className="text-[12px] text-text-secondary font-medium tracking-wide">
                    P:{item.protein_g} C:{item.carbs_g} F:{item.fat_g}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
