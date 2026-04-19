import { supabase } from '../lib/supabase'

export function useFoodLog() {
  const saveFoodLog = async (userId, logData) => {
    // 1. Insert into food_logs
    const dateLocal = new Date().toLocaleDateString('en-CA'); // Gets YYYY-MM-DD
    const { error: logError } = await supabase.from('food_logs').insert({
      user_id: userId,
      date: dateLocal,
      meal_type: logData.meal_type,
      food_name: logData.food_name,
      quantity_g: logData.quantity_g,
      calories: logData.calories,
      protein_g: logData.protein_g,
      carbs_g: logData.carbs_g,
      fat_g: logData.fat_g,
      fiber_g: logData.fiber_g || 0,
      source: logData.source
    })
    
    if (logError) return { error: logError }

    // 2. Upsert into custom_foods
    const { data: existingFood } = await supabase
      .from('custom_foods')
      .select('*')
      .eq('user_id', userId)
      .ilike('name', logData.food_name)
      .maybeSingle()
      
    if (existingFood) {
      await supabase.from('custom_foods')
        .update({
          use_count: existingFood.use_count + 1,
          last_used: new Date().toISOString()
        })
        .eq('id', existingFood.id)
    } else {
      const factor = (logData.quantity_g && logData.quantity_g > 0) ? 100 / logData.quantity_g : 1;
      await supabase.from('custom_foods').insert({
        user_id: userId,
        name: logData.food_name,
        calories_per_100g: Number((logData.calories * factor).toFixed(2)),
        protein_per_100g: Number((logData.protein_g * factor).toFixed(2)),
        carbs_per_100g: Number((logData.carbs_g * factor).toFixed(2)),
        fat_per_100g: Number((logData.fat_g * factor).toFixed(2)),
        fiber_per_100g: Number(((logData.fiber_g || 0) * factor).toFixed(2)),
        use_count: 1
      })
    }
    
    return { success: true }
  }
  
  const getDailyLogs = async (userId, dateStr) => {
    return supabase.from('food_logs').select('*').eq('user_id', userId).eq('date', dateStr).order('logged_at', { ascending: true })
  }

  const getRecentFoods = async (userId) => {
    return supabase.from('custom_foods').select('*').eq('user_id', userId).order('last_used', { ascending: false }).limit(10)
  }

  const getFavouriteFoods = async (userId) => {
    return supabase.from('custom_foods').select('*').eq('user_id', userId).gte('use_count', 3).order('use_count', { ascending: false }).limit(5)
  }

  const getSavedMeals = async (userId) => {
    return supabase.from('saved_meals').select('*').eq('user_id', userId).order('last_used', { ascending: false })
  }

  const createSavedMeal = async (userId, mealData) => {
    return supabase.from('saved_meals').insert({
      user_id: userId,
      name: mealData.name,
      calories: mealData.calories,
      protein_g: mealData.protein_g,
      carbs_g: mealData.carbs_g,
      fat_g: mealData.fat_g,
      notes: mealData.notes || '',
      use_count: 1
    })
  }

  const logSavedMeal = async (userId, meal, mealType) => {
    const dateLocal = new Date().toLocaleDateString('en-CA');
    const { error } = await supabase.from('food_logs').insert({
      user_id: userId,
      date: dateLocal,
      meal_type: mealType,
      food_name: meal.name,
      quantity_g: 1, // Represents 1 meal
      calories: meal.calories,
      protein_g: meal.protein_g,
      carbs_g: meal.carbs_g,
      fat_g: meal.fat_g,
      fiber_g: 0,
      source: 'custom'
    })
    
    if (!error) {
      await supabase.from('saved_meals')
        .update({
          use_count: meal.use_count + 1,
          last_used: new Date().toISOString()
        })
        .eq('id', meal.id)
    }
    return { error }
  }

  return { saveFoodLog, getDailyLogs, getRecentFoods, getFavouriteFoods, getSavedMeals, createSavedMeal, logSavedMeal }
}
