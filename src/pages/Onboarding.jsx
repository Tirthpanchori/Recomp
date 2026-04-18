import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useProfile } from '../hooks/useProfile'
import { calcBMR, calcTDEE, calcTargets } from '../lib/calculator'

const ACTIVITY_OPTIONS = [
  { id: 'sedentary', label: 'Sedentary', desc: 'Little or no exercise' },
  { id: 'light', label: 'Lightly Active', desc: 'Light exercise/sports 1-3 days/week' },
  { id: 'moderate', label: 'Moderately Active', desc: 'Moderate exercise/sports 3-5 days/week' },
  { id: 'active', label: 'Very Active', desc: 'Hard exercise/sports 6-7 days a week' },
  { id: 'very_active', label: 'Extra Active', desc: 'Very hard exercise/sports & physical job' },
]

export default function Onboarding() {
  const { session } = useProfile()
  const navigate = useNavigate()
  
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    age: '',
    sex: 'male',
    height_cm: '',
    current_weight_kg: '',
    goal_weight_kg: '',
    target_date: '',
    activity_level: 'sedentary'
  })

  const bmr = useMemo(() => {
    if (!formData.current_weight_kg || !formData.height_cm || !formData.age) return 0
    return calcBMR(
      Number(formData.current_weight_kg),
      Number(formData.height_cm),
      Number(formData.age),
      formData.sex
    )
  }, [formData])

  const tdee = useMemo(() => {
    if (!bmr) return 0
    return calcTDEE(bmr, formData.activity_level)
  }, [bmr, formData.activity_level])

  const targets = useMemo(() => {
    if (!tdee || !formData.current_weight_kg) return null
    return calcTargets(tdee, Number(formData.current_weight_kg))
  }, [tdee, formData.current_weight_kg])

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const nextStep = () => {
    if (step < 4) setStep(step + 1)
  }

  const prevStep = () => {
    if (step > 1) setStep(step - 1)
  }

  const handleComplete = async () => {
    if (!session?.user?.id || !targets) return
    setLoading(true)
    
    const { error } = await supabase.from('profiles').upsert({
      id: session.user.id,
      age: Number(formData.age),
      height_cm: Number(formData.height_cm),
      current_weight_kg: Number(formData.current_weight_kg),
      goal_weight_kg: Number(formData.goal_weight_kg),
      activity_level: formData.activity_level,
      tdee: tdee,
      calorie_target: targets.calorieTarget,
      calorie_target_gym_day: targets.gymDayTarget,
      protein_target_g: targets.proteinTarget,
      carbs_target_g: targets.carbsTarget,
      fat_target_g: targets.fatTarget
    })

    setLoading(false)
    if (error) {
      console.error("Error saving profile:", error.message)
      alert("Failed to save profile: " + error.message)
      return
    }

    // Force reload to fetch new profile and trigger guard redirect to home
    window.location.href = '/'
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg-base items-center px-4 py-8">
      <div className="w-full max-w-md">
        
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="mb-2 flex justify-between text-[13px] font-medium text-text-secondary">
            <span>Step {step} of 4</span>
          </div>
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-border">
            <div 
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Step Cards */}
        <div className="rounded-[12px] bg-bg-surface p-6 shadow-card border border-border">
          
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <h2 className="mb-6 text-[18px] font-bold text-text-primary">Personal Details</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-text-secondary">Biological Sex</label>
                  <div className="flex gap-4">
                    <label className={`flex flex-1 cursor-pointer items-center justify-center rounded-[8px] border py-2 text-[15px] font-medium transition-colors ${formData.sex === 'male' ? 'border-accent bg-accent-light text-accent-dark' : 'border-border text-text-primary hover:bg-bg-subtle'}`}>
                      <input type="radio" name="sex" value="male" className="hidden" checked={formData.sex === 'male'} onChange={handleChange} />
                      Male
                    </label>
                    <label className={`flex flex-1 cursor-pointer items-center justify-center rounded-[8px] border py-2 text-[15px] font-medium transition-colors ${formData.sex === 'female' ? 'border-accent bg-accent-light text-accent-dark' : 'border-border text-text-primary hover:bg-bg-subtle'}`}>
                      <input type="radio" name="sex" value="female" className="hidden" checked={formData.sex === 'female'} onChange={handleChange} />
                      Female
                    </label>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-medium text-text-secondary">Age</label>
                  <input type="number" name="age" value={formData.age} onChange={handleChange} placeholder="Years" className="w-full rounded-[8px] border border-border bg-transparent px-3 py-2 text-[15px] outline-none transition-colors focus:border-accent" />
                </div>

                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="mb-1 block text-[13px] font-medium text-text-secondary">Height (cm)</label>
                    <input type="number" name="height_cm" value={formData.height_cm} onChange={handleChange} placeholder="cm" className="w-full rounded-[8px] border border-border bg-transparent px-3 py-2 text-[15px] outline-none transition-colors focus:border-accent" />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-[13px] font-medium text-text-secondary">Weight (kg)</label>
                    <input type="number" name="current_weight_kg" value={formData.current_weight_kg} onChange={handleChange} step="0.1" placeholder="kg" className="w-full rounded-[8px] border border-border bg-transparent px-3 py-2 text-[15px] outline-none transition-colors focus:border-accent" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <h2 className="mb-6 text-[18px] font-bold text-text-primary">Your Goal</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-text-secondary">Goal Weight (kg)</label>
                  <input type="number" name="goal_weight_kg" value={formData.goal_weight_kg} onChange={handleChange} step="0.1" placeholder="kg" className="w-full rounded-[8px] border border-border bg-transparent px-3 py-2 text-[15px] outline-none transition-colors focus:border-accent" />
                  <p className="mt-2 text-[13px] text-text-tertiary">Ideal for steady, sustainable fat loss without losing muscle mass.</p>
                </div>
                
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-text-secondary">Target Date (Optional)</label>
                  <input type="date" name="target_date" value={formData.target_date} onChange={handleChange} className="w-full rounded-[8px] border border-border bg-transparent px-3 py-2 text-[15px] outline-none transition-colors focus:border-accent" />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <h2 className="mb-6 text-[18px] font-bold text-text-primary">Activity Level</h2>
              
              <div className="space-y-3">
                {ACTIVITY_OPTIONS.map(opt => (
                  <label 
                    key={opt.id}
                    className={`flex cursor-pointer flex-col rounded-[8px] border p-4 transition-colors ${formData.activity_level === opt.id ? 'border-accent bg-accent-light' : 'border-border hover:bg-bg-subtle'}`}
                  >
                    <input type="radio" name="activity_level" value={opt.id} checked={formData.activity_level === opt.id} onChange={handleChange} className="hidden" />
                    <span className={`text-[15px] font-medium ${formData.activity_level === opt.id ? 'text-accent-dark' : 'text-text-primary'}`}>{opt.label}</span>
                    <span className="text-[13px] text-text-secondary">{opt.desc}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {step === 4 && targets && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <h2 className="mb-2 text-[18px] font-bold text-text-primary">Your Targets</h2>
              <p className="mb-6 text-[15px] text-text-secondary">Calculated using the Mifflin-St Jeor formula and a steady 400 kcal deficit.</p>
              
              <div className="mb-6 rounded-[12px] bg-bg-subtle p-4 border border-border text-center">
                <div className="text-[13px] font-medium text-text-secondary uppercase tracking-wider mb-1">Daily Calorie Target</div>
                <div className="text-[28px] font-bold text-accent">{targets.calorieTarget} <span className="text-[15px] font-medium text-text-secondary">kcal</span></div>
                <div className="mt-1 text-[13px] text-text-tertiary">Training Day Target: {targets.gymDayTarget} kcal</div>
                <div className="mt-1 text-[13px] text-text-tertiary">Estimated TDEE: {tdee} kcal</div>
              </div>

              <div className="mb-6 grid grid-cols-3 gap-3">
                <div className="flex flex-col items-center rounded-[8px] border border-border p-3">
                  <span className="text-[13px] font-medium text-text-secondary">Protein</span>
                  <span className="text-[18px] font-bold text-text-primary">{targets.proteinTarget}g</span>
                </div>
                <div className="flex flex-col items-center rounded-[8px] border border-border p-3">
                  <span className="text-[13px] font-medium text-text-secondary">Carbs</span>
                  <span className="text-[18px] font-bold text-text-primary">{targets.carbsTarget}g</span>
                </div>
                <div className="flex flex-col items-center rounded-[8px] border border-border p-3">
                  <span className="text-[13px] font-medium text-text-secondary">Fat</span>
                  <span className="text-[18px] font-bold text-text-primary">{targets.fatTarget}g</span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 flex gap-3">
            {step > 1 && (
              <button 
                onClick={prevStep}
                className="flex-1 rounded-[8px] border border-border py-3 text-[15px] font-medium text-text-secondary transition-colors hover:bg-bg-subtle"
              >
                Back
              </button>
            )}
            
            {step < 4 ? (
              <button 
                onClick={nextStep}
                disabled={
                  (step === 1 && (!formData.age || !formData.height_cm || !formData.current_weight_kg)) ||
                  (step === 2 && !formData.goal_weight_kg)
                }
                className="flex-1 rounded-[8px] bg-accent py-3 text-[15px] font-medium text-white transition-colors hover:bg-accent-dark disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            ) : (
              <button 
                onClick={handleComplete}
                disabled={loading}
                className="flex-1 rounded-[8px] bg-accent py-3 text-[15px] font-medium text-white transition-colors hover:bg-accent-dark disabled:opacity-50 flex items-center justify-center"
              >
                {loading ? 'Saving...' : 'Confirm & Start'}
              </button>
            )}
          </div>
          
        </div>
      </div>
    </div>
  )
}
