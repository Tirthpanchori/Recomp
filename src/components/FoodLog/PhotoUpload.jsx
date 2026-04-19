import { useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { compressImage, blobToBase64 } from '../../lib/imageUtils'
import { Camera, Image as ImageIcon, X } from 'lucide-react'

export default function PhotoUpload({ mealType, onAddFood, onCancel }) {
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [analysisResult, setAnalysisResult] = useState(null)
  
  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)

  const processFile = async (file) => {
    if (!file) return
    setError(null)
    setLoading(true)
    
    try {
      // 1. Preview
      const objectUrl = URL.createObjectURL(file)
      setPreviewUrl(objectUrl)

      // 2. Compress max 800px width
      const compressedBlob = await compressImage(file, 800, 0.82)
      
      // 3. Convert to Base64
      const base64 = await blobToBase64(compressedBlob)

      // Get the freshest session to absolutely guarantee JWT isn't stale
      const { data: authData } = await supabase.auth.getSession()

      // 4. Send to Supabase Edge Function
      const { data, error: functionError } = await supabase.functions.invoke('analyze-food', {
        body: { imageBase64: base64 },
        headers: {
          Authorization: `Bearer ${authData?.session?.access_token}`
        }
      })

      if (functionError) throw functionError
      if (!data || !data.foods || data.foods.length === 0) {
         throw new Error("Could not identify food items from this image.")
      }
      
      setAnalysisResult(data)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Failed to analyze image. Please ensure your JWT is strictly verified.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogAll = () => {
    if (!analysisResult) return
    // Log all returned foods
    analysisResult.foods.forEach(food => {
      onAddFood({
        food_name: food.name,
        quantity_g: food.estimated_grams || 0,
        calories: food.calories || 0,
        protein_g: food.protein_g || 0,
        carbs_g: food.carbs_g || 0,
        fat_g: food.fat_g || 0,
        fiber_g: food.fiber_g || 0,
        source: 'photo',
        meal_type: mealType
      })
    })
  }

  if (analysisResult) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="mb-4 aspect-video w-full overflow-hidden rounded-[12px] border border-border">
          <img src={previewUrl} alt="Food preview" className="h-full w-full object-cover" />
        </div>
        
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[18px] font-bold text-text-primary">Detected Foods</h3>
          <span className={`text-[13px] px-2 py-1 rounded-[8px] font-medium ${
            analysisResult.confidence === 'high' ? 'bg-success/10 text-success' : 
            analysisResult.confidence === 'medium' ? 'bg-warning/10 text-warning' : 'bg-danger/10 text-danger'
          }`}>
            {analysisResult.confidence === 'high' ? 'High' : analysisResult.confidence === 'medium' ? 'Medium' : 'Low'} Confidence
          </span>
        </div>

        {analysisResult.notes && (
          <p className="mb-4 text-[13px] text-text-secondary italic">"{analysisResult.notes}"</p>
        )}

        <div className="mb-6 space-y-3">
          {analysisResult.foods.map((food, i) => (
             <div key={i} className="flex flex-col rounded-[8px] border border-border bg-bg-surface p-3">
                <div className="flex justify-between font-bold text-text-primary mb-1 text-[15px]">
                  <span>{food.name}</span>
                  <span className="text-accent">{Math.round(food.calories)} kcal</span>
                </div>
                <div className="flex gap-3 text-[13px] text-text-secondary">
                  <span>Wt: {food.estimated_grams}g</span>
                  <span>P: {food.protein_g}g</span>
                  <span>C: {food.carbs_g}g</span>
                  <span>F: {food.fat_g}g</span>
                </div>
             </div>
          ))}
        </div>

        <div className="flex gap-3">
          <button onClick={() => { setAnalysisResult(null); setPreviewUrl(null) }} className="flex-1 rounded-[8px] border border-border py-3 font-medium text-text-secondary hover:bg-bg-subtle transition-colors">Retake Photo</button>
          <button onClick={handleLogAll} className="flex-1 rounded-[8px] bg-accent py-3 font-medium text-white transition-colors hover:bg-accent-dark">Confirm & Log</button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center p-6 text-center">
      <h3 className="mb-2 text-[18px] font-bold text-text-primary">AI Food Analysis</h3>
      <p className="mb-8 text-[15px] text-text-secondary">
        Take a picture of your plate or upload an existing photo. Our AI will automatically estimate portion sizes and calories.
      </p>

      {error && (
        <div className="mb-6 w-full rounded-[8px] border border-danger/30 bg-danger/10 p-3 text-[13px] text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center p-8">
          <div className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-bg-subtle border-t-accent"></div>
          <p className="text-[15px] font-medium text-text-primary">Analyzing photo...</p>
          <p className="mt-1 text-[13px] text-text-secondary">This usually takes about 3-5 seconds</p>
        </div>
      ) : (
        <div className="flex w-full gap-4">
          <input 
            type="file" 
            accept="image/*" 
            capture="environment" 
            ref={cameraInputRef} 
            className="hidden" 
            onChange={(e) => processFile(e.target.files[0])} 
          />
          <button 
            onClick={() => cameraInputRef.current?.click()}
            className="flex flex-1 flex-col items-center justify-center gap-2 rounded-[12px] border border-border bg-bg-surface py-8 text-text-primary transition-colors hover:bg-bg-subtle"
          >
            <Camera className="h-8 w-8 text-accent" />
            <span className="font-medium">Camera</span>
          </button>
          
          <input 
            type="file" 
            accept="image/*" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={(e) => processFile(e.target.files[0])} 
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-1 flex-col items-center justify-center gap-2 rounded-[12px] border border-border bg-bg-surface py-8 text-text-primary transition-colors hover:bg-bg-subtle"
          >
            <ImageIcon className="h-8 w-8 text-accent" />
            <span className="font-medium">Upload</span>
          </button>
        </div>
      )}

      <button onClick={onCancel} className="mt-8 text-[15px] font-medium text-text-secondary hover:text-text-primary">
        Cancel
      </button>
    </div>
  )
}
