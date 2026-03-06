import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Image,
  Alert,
  Modal,
  TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFirebase } from '../context/FirebaseContext';

export default function SettingsScreen({ navigation }) {
  const { user, signOutUser } = useFirebase();
  const [userName, setUserName] = useState(user?.displayName || 'User');
  const [userEmail, setUserEmail] = useState(user?.email || 'user@example.com');
  const [currentGoal, setCurrentGoal] = useState('Lose Weight');
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const goals = [
    'Lose Weight',
    'Gain Weight', 
    'Build Muscle',
    'Maintain Weight',
    'Improve Health',
    'Increase Strength'
  ];

  const handleGoalChange = (goal) => {
    setCurrentGoal(goal);
    setShowGoalModal(false);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: async () => {
          setShowLogoutModal(false);
          const result = await signOutUser();
          if (result.success) {
            console.log('User logged out successfully');
          } else {
            Alert.alert('Error', result.error);
          }
        }}
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to permanently delete your account? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => {
          setShowDeleteModal(false);
          // Handle account deletion logic here
          console.log('Account deleted');
        }}
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Settings</Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* User Profile Section */}
          <View style={styles.section}>
            <View style={styles.profileCard}>
              <View style={styles.profileHeader}>
                <View style={styles.avatarContainer}>
                  <Ionicons name="person" size={40} color="#FFFFFF" />
                </View>
                <View style={styles.profileInfo}>
                  <Text style={styles.userName}>{userName}</Text>
                  <Text style={styles.userEmail}>{userEmail}</Text>
                </View>
                <TouchableOpacity style={styles.editButton}>
                  <Ionicons name="create-outline" size={20} color="#8E8E93" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Goals Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Current Goal</Text>
            <TouchableOpacity 
              style={styles.goalCard}
              onPress={() => setShowGoalModal(true)}
            >
              <View style={styles.goalLeft}>
                <View style={styles.goalIconContainer}>
                  <Ionicons name="flag" size={24} color="#FFFFFF" />
                </View>
                <View style={styles.goalTextContainer}>
                  <Text style={styles.goalTitle}>{currentGoal}</Text>
                  <Text style={styles.goalSubtitle}>Tap to change your goal</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
            </TouchableOpacity>
          </View>

          {/* Nutrition Goals Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Nutrition Goals</Text>
            
            <TouchableOpacity 
              style={styles.card}
              onPress={() => navigation.navigate('GoalsSetting')}
            >
              <View style={styles.cardLeft}>
                <View style={styles.iconContainer}>
                  <Ionicons name="target" size={24} color="#FFFFFF" />
                </View>
                <View style={styles.cardTextContainer}>
                  <Text style={styles.cardTitle}>Set Nutrition Goals</Text>
                  <Text style={styles.cardSubtitle}>Configure calories and macros</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
            </TouchableOpacity>
          </View>

          {/* App Settings Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>App Settings</Text>
            
            <TouchableOpacity style={styles.card}>
              <View style={styles.cardLeft}>
                <View style={styles.iconContainer}>
                  <Ionicons name="moon" size={24} color="#FFFFFF" />
                </View>
                <View style={styles.cardTextContainer}>
                  <Text style={styles.cardTitle}>Dark Mode</Text>
                  <Text style={styles.cardSubtitle}>Toggle dark/light theme</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.card}>
              <View style={styles.cardLeft}>
                <View style={styles.iconContainer}>
                  <Ionicons name="language" size={24} color="#FFFFFF" />
                </View>
                <View style={styles.cardTextContainer}>
                  <Text style={styles.cardTitle}>Language</Text>
                  <Text style={styles.cardSubtitle}>Change app language</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
            </TouchableOpacity>
          </View>

          {/* Account Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Account</Text>
            
            <TouchableOpacity 
              style={styles.logoutCard}
              onPress={() => setShowLogoutModal(true)}
            >
              <View style={styles.cardLeft}>
                <View style={styles.logoutIconContainer}>
                  <Ionicons name="log-out" size={24} color="#FFFFFF" />
                </View>
                <View style={styles.cardTextContainer}>
                  <Text style={styles.logoutTitle}>Logout</Text>
                  <Text style={styles.cardSubtitle}>Sign out of your account</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.deleteCard}
              onPress={() => setShowDeleteModal(true)}
            >
              <View style={styles.cardLeft}>
                <View style={styles.deleteIconContainer}>
                  <Ionicons name="trash" size={24} color="#FFFFFF" />
                </View>
                <View style={styles.cardTextContainer}>
                  <Text style={styles.deleteTitle}>Delete Account</Text>
                  <Text style={styles.cardSubtitle}>Permanently delete your account</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#EF4444" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Goal Selection Modal */}
      <Modal
        visible={showGoalModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowGoalModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Your Goal</Text>
              <TouchableOpacity onPress={() => setShowGoalModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.goalsList}>
              {goals.map((goal, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.goalOption,
                    currentGoal === goal && styles.selectedGoalOption
                  ]}
                  onPress={() => handleGoalChange(goal)}
                >
                  <Text style={[
                    styles.goalOptionText,
                    currentGoal === goal && styles.selectedGoalOptionText
                  ]}>
                    {goal}
                  </Text>
                  {currentGoal === goal && (
                    <Ionicons name="checkmark" size={20} color="#8E8E93" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 40,
    height: 40,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  content: {
    paddingBottom: 40,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 16,
  },
  mainCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#8E8E93',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  // Profile Card Styles
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#8E8E93',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#6B7280',
  },
  editButton: {
    padding: 8,
  },
  // Goal Card Styles
  goalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  goalLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  goalIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#8E8E93',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  goalTextContainer: {
    flex: 1,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  goalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  // Logout Card Styles
  logoutCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  logoutIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F59E0B',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  logoutTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  // Delete Card Styles
  deleteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  deleteIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  deleteTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
    marginBottom: 4,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  goalsList: {
    maxHeight: 300,
  },
  goalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedGoalOption: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#8E8E93',
  },
  goalOptionText: {
    fontSize: 16,
    color: '#1F2937',
  },
  selectedGoalOptionText: {
    color: '#8E8E93',
    fontWeight: '600',
  },
});
