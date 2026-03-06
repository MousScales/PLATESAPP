// Widget Data Service
// This service syncs app data to shared UserDefaults for iOS widgets
// Uses app group: group.com.digaifounder.plates

import { Platform } from 'react-native';
import { ExtensionStorage } from '@bacons/apple-targets';

const APP_GROUP_ID = 'group.com.digaifounder.plates';
const storage = new ExtensionStorage(APP_GROUP_ID);

export class WidgetDataService {
  /**
   * Update today's macro data for the widget
   * @param {Object} macroData - Today's macro data
   * @param {number} macroData.calories - Today's calories
   * @param {number} macroData.protein - Today's protein (g)
   * @param {number} macroData.carbs - Today's carbs (g)
   * @param {number} macroData.fat - Today's fat (g)
   * @param {Object} goals - User's macro goals
   * @param {number} goals.calories - Daily calorie goal
   * @param {number} goals.protein - Daily protein goal (g)
   * @param {number} goals.carbs - Daily carbs goal (g)
   * @param {number} goals.fat - Daily fat goal (g)
   */
  static async updateMacroData(macroData, goals = {}) {
    if (Platform.OS !== 'ios') {
      return; // Widgets are iOS only
    }

    try {
      console.log('📱 Widget: Updating macro data', {
        calories: macroData.calories,
        protein: macroData.protein,
        carbs: macroData.carbs,
        fat: macroData.fat,
        goals
      });

      // Calculate "left" values (what the user has remaining, not what they've eaten)
      const caloriesGoalValue = Math.round(goals.calories || 2500);
      const proteinGoalValue = Math.round(goals.protein || 150);
      const carbsGoalValue = Math.round(goals.carbs || 300);
      const fatGoalValue = Math.round(goals.fat || 80);
      
      const caloriesConsumed = macroData.calories || 0;
      const proteinConsumed = macroData.protein || 0;
      const carbsConsumed = macroData.carbs || 0;
      const fatConsumed = macroData.fat || 0;
      
      // Calculate "left" values (remaining) - allow negative for excess
      const caloriesLeft = caloriesGoalValue - caloriesConsumed;
      const proteinLeft = proteinGoalValue - proteinConsumed;
      const carbsLeft = carbsGoalValue - carbsConsumed;
      const fatLeft = fatGoalValue - fatConsumed;
      
      // Store "left" values and goals
      storage.set('caloriesLeft', Math.round(caloriesLeft));
      storage.set('proteinLeft', Math.round(proteinLeft));
      storage.set('carbsLeft', Math.round(carbsLeft));
      storage.set('fatLeft', Math.round(fatLeft));
      storage.set('caloriesGoal', caloriesGoalValue);
      storage.set('proteinGoal', proteinGoalValue);
      storage.set('carbsGoal', carbsGoalValue);
      storage.set('fatGoal', fatGoalValue);
      
      // Also store consumed values for progress calculation
      storage.set('todayCalories', Math.round(caloriesConsumed));
      storage.set('todayProtein', Math.round(proteinConsumed));
      storage.set('todayCarbs', Math.round(carbsConsumed));
      storage.set('todayFat', Math.round(fatConsumed));
      
      console.log('📱 Widget: Stored values', {
        caloriesLeft: Math.round(caloriesLeft),
        proteinLeft: Math.round(proteinLeft),
        carbsLeft: Math.round(carbsLeft),
        fatLeft: Math.round(fatLeft),
        consumed: {
          calories: Math.round(caloriesConsumed),
          protein: Math.round(proteinConsumed),
          carbs: Math.round(carbsConsumed),
          fat: Math.round(fatConsumed)
        },
        goals: {
          calories: caloriesGoalValue,
          protein: proteinGoalValue,
          carbs: carbsGoalValue,
          fat: fatGoalValue
        }
      });
      
      // Small delay to ensure data is written before reloading
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Reload macro widget
      try {
        ExtensionStorage.reloadWidget('PlatesMacroWidget');
        console.log('✅ Reloaded PlatesMacroWidget');
      } catch (e) {
        console.log('⚠️ Failed to reload PlatesMacroWidget:', e);
      }
      
      console.log('✅ Widget: Successfully synced macro data');
      
    } catch (error) {
      console.error('Error updating widget macro data:', error);
      // Fallback: log error but don't break the app
    }
  }

  /**
   * Update workout statistics for the widget
   * @param {Object} workoutData - Workout statistics
   * @param {number} workoutData.workoutsToday - Number of workouts today
   * @param {number} workoutData.totalWorkouts - Total number of workouts
   * @param {number} workoutData.totalHours - Total workout hours
   * @param {number} workoutData.thisWeekHours - Hours worked out this week
   */
  static async updateWorkoutData(workoutData) {
    if (Platform.OS !== 'ios') {
      return; // Widgets are iOS only
    }

    try {
      console.log('📱 Widget: Updating workout data', workoutData);

      // Use ExtensionStorage to write to UserDefaults with app group
      storage.set('workoutsToday', Math.round(workoutData.workoutsToday || 0));
      storage.set('totalWorkouts', Math.round(workoutData.totalWorkouts || 0));
      storage.set('totalHours', workoutData.totalHours || 0);
      storage.set('thisWeekHours', workoutData.thisWeekHours || 0);
      
      console.log('📱 Widget: Stored workout values', {
        workoutsToday: workoutData.workoutsToday || 0,
        totalWorkouts: workoutData.totalWorkouts || 0,
        totalHours: workoutData.totalHours || 0,
        thisWeekHours: workoutData.thisWeekHours || 0
      });
      
      // Reload workout widget
      ExtensionStorage.reloadWidget('PlatesWorkoutWidget');
      
      console.log('✅ Widget: Successfully synced workout data');
      
    } catch (error) {
      console.error('Error updating widget workout data:', error);
      // Fallback: log error but don't break the app
    }
  }

  /**
   * Calculate today's macros from logged foods
   * @param {Array} loggedFoods - Array of logged food items
   * @returns {Object} - Today's macro totals
   */
  static calculateTodayMacros(loggedFoods) {
    if (!loggedFoods || !Array.isArray(loggedFoods)) {
      return {
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0
      };
    }

    return loggedFoods.reduce((totals, food) => {
      return {
        calories: totals.calories + (food.calories || 0),
        protein: totals.protein + (food.protein || 0),
        carbs: totals.carbs + (food.carbs || 0),
        fat: totals.fat + (food.fat || 0)
      };
    }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }

  /**
   * Calculate workout stats from workout sessions
   * @param {Array} sessions - Array of workout sessions
   * @returns {Object} - Workout statistics
   */
  static calculateWorkoutStats(sessions) {
    if (!sessions || !Array.isArray(sessions)) {
      return {
        workoutsToday: 0,
        totalWorkouts: 0,
        totalHours: 0,
        thisWeekHours: 0
      };
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    let workoutsToday = 0;
    let totalHours = 0;
    let thisWeekHours = 0;

    sessions.forEach(session => {
      const sessionDate = new Date(session.createdAt || session.startTime);
      const sessionHours = (session.duration || 0) / 60; // Convert minutes to hours

      totalHours += sessionHours;

      if (sessionDate >= today) {
        workoutsToday++;
      }

      if (sessionDate >= oneWeekAgo) {
        thisWeekHours += sessionHours;
      }
    });

    return {
      workoutsToday,
      totalWorkouts: sessions.length,
      totalHours,
      thisWeekHours
    };
  }

  /**
   * Update routine data for the widget
   * @param {Array} routines - Array of user routines
   * @param {string} username - User's username or display name
   */
  static async updateRoutineData(routines, username = 'User') {
    if (Platform.OS !== 'ios') {
      return; // Widgets are iOS only
    }

    try {
      // Get top 3 routines for large widget (will show 3)
      const topRoutines = (routines || []).slice(0, 3).map(routine => ({
        id: routine.id || '',
        name: routine.name || 'Untitled Routine',
        exerciseCount: routine.exerciseCount || routine.exercises?.length || 0,
        duration: routine.duration || 0,
        createdBy: routine.createdBy || username
      }));

      console.log('📱 Widget: Updating routine data', { count: topRoutines.length, username });

      // Use ExtensionStorage to write routines array to UserDefaults
      storage.set('topRoutines', topRoutines);
      
      // Store username for widget
      storage.set('widgetUsername', username || 'User');
      
      // Reload workout widget
      ExtensionStorage.reloadWidget('PlatesWorkoutWidget');
      
      console.log('✅ Widget: Successfully synced routine data');
      
    } catch (error) {
      console.error('Error updating widget routine data:', error);
    }
  }
}

