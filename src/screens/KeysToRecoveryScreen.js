import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Image,
  Dimensions,
  Animated
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export default function KeysToRecoveryScreen({ navigation }) {
  const [workoutSchedule, setWorkoutSchedule] = useState(null);
  const [recoveryPlan, setRecoveryPlan] = useState(null);
  
  // Animation values
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Sample workout schedule data - in a real app, this would come from user data
  const sampleWorkoutSchedule = {
    weeklyFrequency: 5,
    averageDuration: 75, // minutes
    intensity: 'High',
    lastWorkout: '2024-01-15',
    nextWorkout: '2024-01-16',
    muscleGroups: ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms'],
    restDays: ['Wednesday', 'Sunday'],
    workoutType: 'Strength Training'
  };

  useEffect(() => {
    setWorkoutSchedule(sampleWorkoutSchedule);
    generateRecoveryPlan(sampleWorkoutSchedule);
    
    // Animation effects
    slideAnim.setValue(height);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const generateRecoveryPlan = (schedule) => {
    const plan = {
      sleep: {
        recommended: schedule.intensity === 'High' ? '8-9 hours' : '7-8 hours',
        tips: [
          'Maintain consistent sleep schedule',
          'Avoid screens 1 hour before bed',
          'Keep bedroom cool and dark',
          'Consider magnesium supplement'
        ]
      },
      nutrition: {
        protein: schedule.weeklyFrequency >= 5 ? '1.6-2.2g per kg bodyweight' : '1.2-1.6g per kg bodyweight',
        hydration: '3-4 liters daily',
        timing: 'Eat within 2 hours post-workout',
        supplements: schedule.intensity === 'High' ? ['Creatine', 'Beta-Alanine', 'Omega-3'] : ['Multivitamin', 'Omega-3']
      },
      activeRecovery: {
        activities: schedule.restDays.length > 1 ? 
          ['Light walking', 'Yoga', 'Swimming', 'Foam rolling'] : 
          ['Yoga', 'Stretching', 'Foam rolling'],
        duration: '20-30 minutes',
        frequency: 'Daily on rest days'
      },
      stressManagement: {
        techniques: ['Meditation', 'Deep breathing', 'Progressive muscle relaxation'],
        duration: '10-15 minutes daily',
        timing: 'Morning or before bed'
      },
      monitoring: {
        metrics: ['Sleep quality', 'Energy levels', 'Muscle soreness', 'Mood'],
        frequency: 'Daily check-in',
        adjustments: 'Modify intensity if recovery is poor'
      }
    };
    
    setRecoveryPlan(plan);
  };

  const getRecoveryScore = () => {
    if (!workoutSchedule) return 0;
    
    let score = 0;
    const frequency = workoutSchedule.weeklyFrequency;
    const intensity = workoutSchedule.intensity;
    
    // Base score from frequency
    if (frequency <= 3) score += 40;
    else if (frequency <= 5) score += 30;
    else score += 20;
    
    // Adjust for intensity
    if (intensity === 'High') score -= 10;
    else if (intensity === 'Medium') score += 5;
    else score += 15;
    
    // Adjust for rest days
    if (workoutSchedule.restDays.length >= 2) score += 20;
    else if (workoutSchedule.restDays.length === 1) score += 10;
    
    return Math.max(0, Math.min(100, score));
  };

  const getRecoveryStatus = (score) => {
    if (score >= 80) return { level: 'Excellent', color: '#10B981', message: 'Your recovery is well-optimized!' };
    if (score >= 60) return { level: 'Good', color: '#3B82F6', message: 'Good recovery habits, minor improvements possible' };
    if (score >= 40) return { level: 'Fair', color: '#F59E0B', message: 'Recovery needs attention, focus on sleep and nutrition' };
    return { level: 'Poor', color: '#EF4444', message: 'Recovery is inadequate, prioritize rest and recovery' };
  };

  const recoveryScore = getRecoveryScore();
  const recoveryStatus = getRecoveryStatus(recoveryScore);

  return (
    <Animated.View 
      style={[styles.container, { transform: [{ translateY: slideAnim }] }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color="#374151" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={styles.logoContainer}>
            <Ionicons name="bed" size={20} color="#000000" />
          </View>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Keys to Recovery</Text>
            <Text style={styles.headerSubtitle}>Optimize your rest & recovery</Text>
          </View>
        </View>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          
          {/* Recovery Score Card */}
          <View style={styles.scoreCard}>
            <View style={styles.scoreHeader}>
              <Text style={styles.scoreTitle}>Recovery Score</Text>
              <View style={[styles.scoreBadge, { backgroundColor: recoveryStatus.color }]}>
                <Text style={styles.scoreValue}>{recoveryScore}</Text>
              </View>
            </View>
            <Text style={[styles.scoreLevel, { color: recoveryStatus.color }]}>
              {recoveryStatus.level}
            </Text>
            <Text style={styles.scoreMessage}>{recoveryStatus.message}</Text>
          </View>

          {/* Workout Schedule Summary */}
          {workoutSchedule && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Workout Schedule</Text>
              <View style={styles.scheduleCard}>
                <View style={styles.scheduleRow}>
                  <Ionicons name="calendar" size={20} color="#8E8E93" />
                  <Text style={styles.scheduleText}>
                    {workoutSchedule.weeklyFrequency} days/week • {workoutSchedule.averageDuration} min sessions
                  </Text>
                </View>
                <View style={styles.scheduleRow}>
                  <Ionicons name="fitness" size={20} color="#8E8E93" />
                  <Text style={styles.scheduleText}>
                    {workoutSchedule.intensity} intensity • {workoutSchedule.workoutType}
                  </Text>
                </View>
                <View style={styles.scheduleRow}>
                  <Ionicons name="pause-circle" size={20} color="#8E8E93" />
                  <Text style={styles.scheduleText}>
                    Rest days: {workoutSchedule.restDays.join(', ')}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Recovery Plan Sections */}
          {recoveryPlan && (
            <>
              {/* Sleep Section */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Sleep Optimization</Text>
                <View style={styles.planCard}>
                  <View style={styles.planHeader}>
                    <Ionicons name="moon" size={24} color="#8B5CF6" />
                    <Text style={styles.planTitle}>Target: {recoveryPlan.sleep.recommended}</Text>
                  </View>
                  <View style={styles.tipsContainer}>
                    {recoveryPlan.sleep.tips.map((tip, index) => (
                      <View key={index} style={styles.tipItem}>
                        <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                        <Text style={styles.tipText}>{tip}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              {/* Nutrition Section */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Nutrition for Recovery</Text>
                <View style={styles.planCard}>
                  <View style={styles.planHeader}>
                    <Ionicons name="nutrition" size={24} color="#F59E0B" />
                    <Text style={styles.planTitle}>Protein: {recoveryPlan.nutrition.protein}</Text>
                  </View>
                  <View style={styles.nutritionGrid}>
                    <View style={styles.nutritionItem}>
                      <Ionicons name="water" size={20} color="#3B82F6" />
                      <Text style={styles.nutritionText}>{recoveryPlan.nutrition.hydration}</Text>
                    </View>
                    <View style={styles.nutritionItem}>
                      <Ionicons name="time" size={20} color="#3B82F6" />
                      <Text style={styles.nutritionText}>{recoveryPlan.nutrition.timing}</Text>
                    </View>
                  </View>
                  <View style={styles.supplementsContainer}>
                    <Text style={styles.supplementsTitle}>Recommended Supplements:</Text>
                    <View style={styles.supplementsList}>
                      {recoveryPlan.nutrition.supplements.map((supplement, index) => (
                        <View key={index} style={styles.supplementItem}>
                          <Text style={styles.supplementText}>{supplement}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              </View>

              {/* Active Recovery Section */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Active Recovery</Text>
                <View style={styles.planCard}>
                  <View style={styles.planHeader}>
                    <Ionicons name="walk" size={24} color="#10B981" />
                    <Text style={styles.planTitle}>{recoveryPlan.activeRecovery.duration} • {recoveryPlan.activeRecovery.frequency}</Text>
                  </View>
                  <View style={styles.activitiesContainer}>
                    {recoveryPlan.activeRecovery.activities.map((activity, index) => (
                      <View key={index} style={styles.activityItem}>
                        <Ionicons name="ellipse" size={8} color="#8E8E93" />
                        <Text style={styles.activityText}>{activity}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              {/* Stress Management Section */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Stress Management</Text>
                <View style={styles.planCard}>
                  <View style={styles.planHeader}>
                    <Ionicons name="leaf" size={24} color="#059669" />
                    <Text style={styles.planTitle}>{recoveryPlan.stressManagement.duration} • {recoveryPlan.stressManagement.timing}</Text>
                  </View>
                  <View style={styles.techniquesContainer}>
                    {recoveryPlan.stressManagement.techniques.map((technique, index) => (
                      <View key={index} style={styles.techniqueItem}>
                        <Ionicons name="checkmark" size={16} color="#10B981" />
                        <Text style={styles.techniqueText}>{technique}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              {/* Monitoring Section */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Recovery Monitoring</Text>
                <View style={styles.planCard}>
                  <View style={styles.planHeader}>
                    <Ionicons name="analytics" size={24} color="#6366F1" />
                    <Text style={styles.planTitle}>Track Daily • {recoveryPlan.monitoring.frequency}</Text>
                  </View>
                  <View style={styles.metricsContainer}>
                    {recoveryPlan.monitoring.metrics.map((metric, index) => (
                      <View key={index} style={styles.metricItem}>
                        <Ionicons name="pulse" size={16} color="#8E8E93" />
                        <Text style={styles.metricText}>{metric}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={styles.monitoringNote}>{recoveryPlan.monitoring.adjustments}</Text>
                </View>
              </View>
            </>
          )}

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.primaryButton}>
              <Ionicons name="calendar" size={20} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Set Recovery Reminders</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.secondaryButton}>
              <Ionicons name="bookmark" size={20} color="#8E8E93" />
              <Text style={styles.secondaryButtonText}>Save Recovery Plan</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  scoreCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  scoreTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  scoreBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  scoreLevel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  scoreMessage: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  scheduleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  scheduleText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 12,
    flex: 1,
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 12,
    flex: 1,
  },
  tipsContainer: {
    gap: 8,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  tipText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
    flex: 1,
  },
  nutritionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  nutritionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  nutritionText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
  },
  supplementsContainer: {
    marginTop: 8,
  },
  supplementsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  supplementsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  supplementItem: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  supplementText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  activitiesContainer: {
    gap: 8,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  activityText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
    flex: 1,
  },
  techniquesContainer: {
    gap: 8,
  },
  techniqueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  techniqueText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
    flex: 1,
  },
  metricsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flex: 1,
    minWidth: '45%',
  },
  metricText: {
    fontSize: 12,
    color: '#374151',
    marginLeft: 6,
    fontWeight: '500',
  },
  monitoringNote: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  actionButtons: {
    gap: 12,
    marginTop: 24,
  },
  primaryButton: {
    backgroundColor: '#8E8E93',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#8E8E93',
  },
  secondaryButtonText: {
    color: '#8E8E93',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});



