// Workout Tracking Service
// This service handles workout data storage and retrieval for the profile screen

import AsyncStorage from '@react-native-async-storage/async-storage';
import { WidgetDataService } from './widgetDataService';

const WORKOUT_DATA_KEY = '@workoutData';
const WORKOUT_SESSIONS_KEY = '@workoutSessions';

// Default workout data structure
const defaultWorkoutData = {
  totalWorkouts: 0,
  totalHours: 0,
  thisWeekHours: 0,
  thisMonthHours: 0,
  thisYearHours: 0,
  lastUpdated: new Date().toISOString()
};

export class WorkoutTrackingService {
  // Save workout session data
  static async saveWorkoutSession(sessionData) {
    try {
      const session = {
        id: Date.now().toString(),
        startTime: sessionData.startTime,
        endTime: new Date().toISOString(),
        duration: sessionData.duration, // in minutes
        routineName: sessionData.routineName || 'Custom Workout',
        exercises: sessionData.exercises || [],
        totalVolume: sessionData.totalVolume || 0,
        totalSets: sessionData.totalSets || 0,
        totalReps: sessionData.totalReps || 0,
        createdAt: new Date().toISOString()
      };

      // Get existing sessions
      const existingSessions = await this.getWorkoutSessions();
      const updatedSessions = [session, ...existingSessions];

      // Save to AsyncStorage
      await AsyncStorage.setItem(WORKOUT_SESSIONS_KEY, JSON.stringify(updatedSessions));

      // Update aggregated data
      await this.updateAggregatedData(session);

      console.log('✅ Workout session saved:', {
        id: session.id,
        routineName: session.routineName,
        duration: session.duration,
        exerciseCount: session.exercises.length,
        totalVolume: session.totalVolume
      });

      return { success: true, session };
    } catch (error) {
      console.error('Error saving workout session:', error);
      return { success: false, error: error.message };
    }
  }

  // Get all workout sessions
  static async getWorkoutSessions() {
    try {
      const sessions = await AsyncStorage.getItem(WORKOUT_SESSIONS_KEY);
      return sessions ? JSON.parse(sessions) : [];
    } catch (error) {
      console.error('Error getting workout sessions:', error);
      return [];
    }
  }

  // Get workout sessions by time period
  static async getWorkoutSessionsByPeriod(period = 'week') {
    try {
      const sessions = await this.getWorkoutSessions();
      const now = new Date();
      const cutoffDate = new Date();

      switch (period) {
        case 'week':
          cutoffDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          cutoffDate.setMonth(now.getMonth() - 1);
          break;
        case 'year':
          cutoffDate.setFullYear(now.getFullYear() - 1);
          break;
        default:
          cutoffDate.setDate(now.getDate() - 7);
      }

      return sessions.filter(session => 
        new Date(session.createdAt) >= cutoffDate
      );
    } catch (error) {
      console.error('Error getting workout sessions by period:', error);
      return [];
    }
  }

  // Update aggregated workout data
  static async updateAggregatedData(session) {
    try {
      // Get current aggregated data
      const currentData = await this.getAggregatedData();
      
      // Update the data
      const updatedData = {
        ...currentData,
        totalWorkouts: currentData.totalWorkouts + 1,
        totalHours: currentData.totalHours + (session.duration / 60),
        lastUpdated: new Date().toISOString()
      };

      // Calculate period hours
      updatedData.thisWeekHours = await this.calculatePeriodHours('week');
      updatedData.thisMonthHours = await this.calculatePeriodHours('month');
      updatedData.thisYearHours = await this.calculatePeriodHours('year');

      // Save to AsyncStorage
      await AsyncStorage.setItem(WORKOUT_DATA_KEY, JSON.stringify(updatedData));
      
      // Update widget with workout data
      const sessions = await this.getWorkoutSessions();
      const workoutStats = WidgetDataService.calculateWorkoutStats(sessions);
      await WidgetDataService.updateWorkoutData(workoutStats);
      
      return updatedData;
    } catch (error) {
      console.error('Error updating aggregated data:', error);
      return null;
    }
  }

  // Get aggregated workout data
  static async getAggregatedData() {
    try {
      const data = await AsyncStorage.getItem(WORKOUT_DATA_KEY);
      return data ? JSON.parse(data) : defaultWorkoutData;
    } catch (error) {
      console.error('Error getting aggregated data:', error);
      return defaultWorkoutData;
    }
  }

  // Calculate hours for a specific period
  static async calculatePeriodHours(period) {
    try {
      const sessions = await this.getWorkoutSessionsByPeriod(period);
      return sessions.reduce((total, session) => total + (session.duration / 60), 0);
    } catch (error) {
      console.error('Error calculating period hours:', error);
      return 0;
    }
  }

  // Synchronous version for internal use
  static getWorkoutSessionsByPeriodSync(period = 'week') {
    try {
      const now = new Date();
      const cutoffDate = new Date();

      switch (period) {
        case 'week':
          cutoffDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          cutoffDate.setMonth(now.getMonth() - 1);
          break;
        case 'year':
          cutoffDate.setFullYear(now.getFullYear() - 1);
          break;
        default:
          cutoffDate.setDate(now.getDate() - 7);
      }

      return workoutSessions.filter(session => 
        new Date(session.createdAt) >= cutoffDate
      );
    } catch (error) {
      console.error('Error getting workout sessions by period:', error);
      return [];
    }
  }

  // Get workout days for chart display
  static async getWorkoutDays(days = 30) {
    try {
      const sessions = await this.getWorkoutSessions();
      const workoutDays = [];
      const today = new Date();
      
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateString = date.toISOString().split('T')[0];
        
        // Find sessions for this date
        const daySessions = sessions.filter(session => 
          session.createdAt.split('T')[0] === dateString
        );
        
        const totalDuration = daySessions.reduce((total, session) => 
          total + session.duration, 0
        );
        
        workoutDays.push({
          date: dateString,
          duration: totalDuration,
          hasWorkout: daySessions.length > 0,
          sessions: daySessions
        });
      }
      
      return workoutDays;
    } catch (error) {
      console.error('Error getting workout days:', error);
      return [];
    }
  }

  // Get recent workouts
  static async getRecentWorkouts(limit = 5) {
    try {
      const sessions = await this.getWorkoutSessions();
      console.log('📊 Getting recent workouts:', {
        totalSessions: sessions.length,
        limit: limit
      });
      
      const recentWorkouts = sessions.slice(0, limit).map(session => ({
        id: session.id,
        name: session.routineName,
        date: session.createdAt,
        duration: session.duration,
        exerciseCount: session.exercises ? session.exercises.length : 0,
        volume: session.totalVolume || 0,
        // Include full exercise data for detailed view, ensure it's always an array
        exercises: session.exercises || []
      }));
      
      console.log('📊 Recent workouts returned:', recentWorkouts.length);
      return recentWorkouts;
    } catch (error) {
      console.error('Error getting recent workouts:', error);
      return [];
    }
  }


  // Clear all workout data (for testing/reset)
  static async clearAllData() {
    try {
      await AsyncStorage.removeItem(WORKOUT_DATA_KEY);
      await AsyncStorage.removeItem(WORKOUT_SESSIONS_KEY);
      console.log('✅ All workout data cleared');
      return { success: true };
    } catch (error) {
      console.error('Error clearing workout data:', error);
      return { success: false, error: error.message };
    }
  }

  // Get workout statistics
  static async getWorkoutStatistics() {
    try {
      const sessions = await this.getWorkoutSessions();
      const aggregatedData = await this.getAggregatedData();
      
      if (sessions.length === 0) {
        return {
          totalWorkouts: 0,
          totalHours: 0,
          averageDuration: 0,
          longestWorkout: 0,
          shortestWorkout: 0,
          mostActiveDay: null,
          workoutStreak: 0
        };
      }

      const durations = sessions.map(s => s.duration);
      const averageDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
      
      // Calculate workout streak
      const sortedSessions = sessions.sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
      );
      
      let streak = 0;
      const today = new Date();
      let currentDate = new Date(today);
      
      for (let i = 0; i < 365; i++) {
        const dateString = currentDate.toISOString().split('T')[0];
        const hasWorkout = sortedSessions.some(session => 
          session.createdAt.split('T')[0] === dateString
        );
        
        if (hasWorkout) {
          streak++;
          currentDate.setDate(currentDate.getDate() - 1);
        } else {
          break;
        }
      }

      return {
        totalWorkouts: aggregatedData.totalWorkouts,
        totalHours: aggregatedData.totalHours,
        averageDuration: Math.round(averageDuration * 10) / 10,
        longestWorkout: Math.max(...durations),
        shortestWorkout: Math.min(...durations),
        mostActiveDay: this.getMostActiveDay(sessions),
        workoutStreak: streak
      };
    } catch (error) {
      console.error('Error getting workout statistics:', error);
      return null;
    }
  }

  // Helper method to find most active day
  static getMostActiveDay(sessions) {
    const dayCounts = {};
    
    sessions.forEach(session => {
      const day = new Date(session.createdAt).toLocaleDateString('en-US', { weekday: 'long' });
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    });
    
    return Object.keys(dayCounts).reduce((a, b) => 
      dayCounts[a] > dayCounts[b] ? a : b, 'Monday'
    );
  }
}

export default WorkoutTrackingService;
