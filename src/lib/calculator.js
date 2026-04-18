// Mifflin-St Jeor BMR
export function calcBMR(weightKg, heightCm, age, sex = 'male') {
  if (sex === 'male') return 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  return 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
}

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9
};

export function calcTDEE(bmr, activityLevel) {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

export function calcTargets(tdee, currentWeightKg) {
  const deficit = 400; // fixed 400 kcal deficit for steady fat loss
  const calorieTarget = tdee - deficit;
  const gymDayTarget = tdee - 200; // smaller deficit on training days
  const proteinTarget = Math.round(currentWeightKg * 2); // 2g per kg
  const proteinCalories = proteinTarget * 4;
  const remainingCalories = calorieTarget - proteinCalories;
  const fatTarget = Math.round((remainingCalories * 0.35) / 9);
  const carbsTarget = Math.round((remainingCalories * 0.65) / 4);
  return { calorieTarget, gymDayTarget, proteinTarget, fatTarget, carbsTarget };
}

export function calcStepsCalories(steps) {
  return Math.round(steps * 0.04); // ~0.04 kcal per step
}

export function calcWeeklyDeficit(foodLogs, tdee) {
  // returns average daily deficit over the week
  // (Full logic to be implemented when actual foodLogs structure is ready)
  return 400; // placeholder
}

export function projectedGoalDate(currentWeight, goalWeight, avgWeeklyDeficit) {
  // 7700 kcal deficit ≈ 1kg fat
  const kgToLose = currentWeight - goalWeight;
  const weeklyKgLoss = (avgWeeklyDeficit * 7) / 7700;
  const weeksNeeded = kgToLose / weeklyKgLoss;
  const goalDate = new Date();
  goalDate.setDate(goalDate.getDate() + Math.round(weeksNeeded * 7));
  return goalDate;
}
