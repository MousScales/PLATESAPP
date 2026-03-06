import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput, 
  ScrollView,
  FlatList,
  Image,
  Alert,
  Modal,
  Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { allExercises, equipmentOptions, muscleOptions } from '../data/exerciseData';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getWorkoutImageSource } from '../utils/workoutImageMap';
import { useFirebase } from '../context/FirebaseContext';
import firebaseService from '../services/firebaseService';
import * as ImagePicker from 'expo-image-picker';

export default function ExerciseSelectorScreen({ navigation, route }) {
  const { user } = useFirebase();
  const [activeTab, setActiveTab] = useState('all'); // 'all' or 'custom'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEquipment, setSelectedEquipment] = useState('All Equipment');
  const [selectedMuscle, setSelectedMuscle] = useState('All Muscles');
  const [selectedExercises, setSelectedExercises] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [customExercises, setCustomExercises] = useState([]);
  const [customExercise, setCustomExercise] = useState({
    name: '',
    muscle: '',
    equipment: '',
    description: '',
    instructions: '',
    photo: null
  });

  // Load custom exercises on component mount
  useEffect(() => {
    loadCustomExercises();
  }, []);


  const loadCustomExercises = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for custom exercises');
        return;
      }
      
      const result = await firebaseService.exerciseService.getCustomExercises(user.uid);
      if (result.success && result.data) {
        setCustomExercises(result.data);
        console.log('📱 Loaded custom exercises from Firebase:', result.data.length, 'exercises');
      } else {
        console.log('📱 No custom exercises found in Firebase');
        setCustomExercises([]);
      }
    } catch (error) {
      console.error('Error loading custom exercises:', error);
      setCustomExercises([]);
    }
  };

  const saveCustomExercises = async (exercises) => {
    try {
      if (!user?.uid) {
        Alert.alert('Error', 'User not authenticated');
        return;
      }
      
      // Save custom exercises to Firebase
      const result = await firebaseService.exerciseService.saveCustomExercises(user.uid, exercises);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to save custom exercises to Firebase');
      }
      
      console.log('📱 Custom exercises saved to Firebase');
    } catch (error) {
      console.error('Error saving custom exercises:', error);
    }
  };

  // Combine all exercises (built-in + custom) or show only custom based on tab
  const allAvailableExercises = activeTab === 'all' 
    ? [...allExercises, ...customExercises]
    : customExercises;

  // Filter exercises based on search, equipment, and muscle group
  const filteredExercises = allAvailableExercises.filter(exercise => {
    const matchesSearch = searchQuery === '' || 
                         exercise.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         exercise.muscle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesEquipment = selectedEquipment === 'All Equipment' || exercise.equipment === selectedEquipment;
    const matchesMuscle = selectedMuscle === 'All Muscles' || exercise.muscle === selectedMuscle;
    
    return matchesSearch && matchesEquipment && matchesMuscle;
  });

  const handleExerciseSelect = (exercise) => {
    const isReplaceMode = route?.params?.replaceMode;
    
    if (isReplaceMode) {
      // In replace mode, only allow one exercise selection
      setSelectedExercises([exercise]);
    } else {
      // Normal mode: allow multiple selections
    const isSelected = selectedExercises.some(selected => selected.id === exercise.id);
    if (isSelected) {
      setSelectedExercises(selectedExercises.filter(selected => selected.id !== exercise.id));
    } else {
      setSelectedExercises([...selectedExercises, exercise]);
      }
    }
  };

  const handleCreate = (prefillName = '') => {
    setCurrentStep(1);
    setCustomExercise({
      name: prefillName || '',
      muscle: '',
      equipment: '',
      description: '',
      instructions: '',
      photo: null
    });
    setShowCreateModal(true);
  };

  const handleNextStep = () => {
    if (currentStep === 1 && !customExercise.name.trim()) {
      Alert.alert('Error', 'Please enter an exercise name');
      return;
    }
    if (currentStep === 2 && !customExercise.muscle) {
      Alert.alert('Error', 'Please select a muscle group');
      return;
    }
    if (currentStep === 3 && !customExercise.equipment) {
      Alert.alert('Error', 'Please select equipment');
      return;
    }
    setCurrentStep(currentStep + 1);
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleCreateCustomExercise = async () => {
    if (!customExercise.name.trim()) {
      Alert.alert('Error', 'Please enter an exercise name');
      return;
    }
    if (!customExercise.muscle) {
      Alert.alert('Error', 'Please select a muscle group');
      return;
    }
    if (!customExercise.equipment) {
      Alert.alert('Error', 'Please select equipment');
      return;
    }

    try {
      // Create new custom exercise
      const newExercise = {
        id: `custom_${Date.now()}`,
        name: customExercise.name.trim(),
        muscle: customExercise.muscle,
        equipment: customExercise.equipment,
        description: customExercise.description.trim(),
        instructions: customExercise.instructions.trim(),
        photo: customExercise.photo,
        isCustom: true,
        createdAt: new Date().toISOString()
      };

      // Add to custom exercises list and save to Firebase
      const updatedCustomExercises = [...customExercises, newExercise];
      await saveCustomExercises(updatedCustomExercises);
      
      // Reload exercises from Firebase to ensure sync
      await loadCustomExercises();

      // Add to selected exercises
      setSelectedExercises([...selectedExercises, newExercise]);
      
      // Reset form
      setCustomExercise({
        name: '',
        muscle: '',
        equipment: '',
        description: '',
        instructions: '',
        photo: null
      });
      setCurrentStep(1);
      setShowCreateModal(false);
      Alert.alert('Success', 'Your custom exercise has been created and added to your routine!');
    } catch (error) {
      console.error('Error creating custom exercise:', error);
      Alert.alert('Error', 'Failed to create custom exercise. Please try again.');
    }
  };

  const handlePhotoUpload = async () => {
    try {
      // Request permission to access media library
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'We need access to your photo library to add exercise photos.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => ImagePicker.requestMediaLibraryPermissionsAsync() }
          ]
        );
        return;
      }

      // Show action sheet for photo selection
      Alert.alert(
        'Select Photo',
        'Choose how you want to add a photo',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Camera', onPress: openCamera },
          { text: 'Photo Library', onPress: openImageLibrary }
        ]
      );
    } catch (error) {
      console.error('Error requesting photo permissions:', error);
      Alert.alert('Error', 'Unable to access photo library');
    }
  };

  const openCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera access is required to take photos');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setCustomExercise(prev => ({
          ...prev,
          photo: result.assets[0].uri
        }));
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const openImageLibrary = async () => {
    console.log('=== Starting image library process (ExerciseSelector) ===');
    
    try {
      // Check if ImagePicker is available
      if (!ImagePicker || !ImagePicker.launchImageLibraryAsync) {
        console.error('ImagePicker not available');
        Alert.alert('Error', 'Image picker is not available on this device.');
        return;
      }

      console.log('ImagePicker is available, launching library...');
      
      // Use minimal configuration for stability
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'Images',
        allowsEditing: false,
        quality: 0.8,
        exif: false,
      });

      console.log('Image picker completed, result:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedAsset = result.assets[0];
        console.log('Successfully selected asset:', selectedAsset);
        
        setCustomExercise(prev => ({
          ...prev,
          photo: selectedAsset.uri
        }));
      } else {
        console.log('Image picker was cancelled or no assets selected');
      }
    } catch (error) {
      console.error('=== Image library error (ExerciseSelector) ===');
      console.error('Error message:', error.message);
      console.error('Error code:', error.code);
      console.error('Error stack:', error.stack);
      
      Alert.alert(
        'Error', 
        'Unable to open photo library. Please check your device permissions and try again.',
        [
          { text: 'OK' },
          { text: 'Settings', onPress: () => {
            Linking.openSettings();
          }}
        ]
      );
    }
  };

  const handleAddSelected = () => {
    const isReplaceMode = route?.params?.replaceMode;
    
    if (selectedExercises.length === 0) {
      Alert.alert(
        isReplaceMode ? 'No Exercise Selected' : 'No Exercises Selected',
        isReplaceMode 
          ? 'Please select an exercise to replace the current one.'
          : 'Please select at least one exercise to add to your routine.'
      );
      return;
    }

    // Pass selected exercises back
    if (route?.params?.onExercisesAdded) {
      route.params.onExercisesAdded(selectedExercises);
    }
    
    navigation.goBack();
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const renderExerciseItem = ({ item }) => {
    const isSelected = selectedExercises.some(selected => selected.id === item.id);
    
    return (
      <TouchableOpacity 
        style={isSelected ? [styles.exerciseItem, styles.selectedExerciseItem] : styles.exerciseItem}
        onPress={() => handleExerciseSelect(item)}
      >
        <View style={styles.exerciseImageContainer}>
          <View style={styles.exerciseImage}>
            {item.photo ? (
              <Image source={{ uri: item.photo }} style={styles.exerciseImagePhoto} />
            ) : item.imageFilename ? (
              (() => {
                const imageSource = getWorkoutImageSource(item.imageFilename);
                return imageSource ? (
                  <Image source={imageSource} style={styles.exerciseImagePhoto} />
                ) : (
                  <Text style={styles.exerciseImageText}>
                    {item.name.split(' ').map(word => word[0]).join('').substring(0, 2)}
                  </Text>
                );
              })()
            ) : (
              <Text style={styles.exerciseImageText}>
                {item.name.split(' ').map(word => word[0]).join('').substring(0, 2)}
              </Text>
            )}
          </View>
        </View>
        <View style={styles.exerciseInfo}>
          <View style={styles.exerciseNameContainer}>
            <Text style={styles.exerciseName}>{item.name}</Text>
            {item.isCustom && (
              <View style={styles.customBadge}>
                <Text style={styles.customBadgeText}>Custom</Text>
              </View>
            )}
          </View>
          <Text style={styles.exerciseMuscle}>{item.muscle}</Text>
        </View>
        <TouchableOpacity 
          style={styles.exerciseActions}
          onPress={() => navigation.navigate('ExerciseDetail', { exercise: item })}
        >
          <Ionicons name="information-circle-outline" size={20} color="#9CA3AF" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancel}>
          <Text style={styles.cancelButton}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {route?.params?.replaceMode ? 'Replace Exercise' : 'Add Exercise'}
        </Text>
        <TouchableOpacity onPress={handleCreate}>
          <Text style={styles.createButton}>Create</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.container}>
        {/* Search Bar and Filter Button */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search exercise"
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            <TouchableOpacity 
              style={styles.filterIconButton}
              onPress={() => setShowFilterModal(true)}
            >
              <Ionicons name="options-outline" size={22} color="#FFFFFF" />
              {(selectedEquipment !== 'All Equipment' || selectedMuscle !== 'All Muscles') && (
                <View style={styles.filterBadge} />
              )}
            </TouchableOpacity>
          </View>
          
          {/* Active Filters Display */}
          {(selectedEquipment !== 'All Equipment' || selectedMuscle !== 'All Muscles') && (
            <View style={styles.activeFiltersContainer}>
              {selectedEquipment !== 'All Equipment' && (
                <View style={styles.activeFilterChip}>
                  <Text style={styles.activeFilterChipText}>{selectedEquipment}</Text>
                  <TouchableOpacity onPress={() => setSelectedEquipment('All Equipment')}>
                    <Ionicons name="close-circle" size={16} color="#8E8E93" />
                  </TouchableOpacity>
                </View>
              )}
              {selectedMuscle !== 'All Muscles' && (
                <View style={styles.activeFilterChip}>
                  <Text style={styles.activeFilterChipText}>{selectedMuscle}</Text>
                  <TouchableOpacity onPress={() => setSelectedMuscle('All Muscles')}>
                    <Ionicons name="close-circle" size={16} color="#8E8E93" />
                  </TouchableOpacity>
                </View>
              )}
              <TouchableOpacity 
                style={styles.clearAllButton}
                onPress={() => {
                  setSelectedEquipment('All Equipment');
                  setSelectedMuscle('All Muscles');
                }}
              >
                <Text style={styles.clearAllButtonText}>Clear All</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Tab Switcher */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'all' && styles.activeTab]}
            onPress={() => setActiveTab('all')}
          >
            <Text style={[styles.tabText, activeTab === 'all' && styles.activeTabText]}>
              All Exercises
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'custom' && styles.activeTab]}
            onPress={() => setActiveTab('custom')}
          >
            <Text style={[styles.tabText, activeTab === 'custom' && styles.activeTabText]}>
              Custom Exercises
            </Text>
          </TouchableOpacity>
        </View>

        {/* Exercise List */}
        {filteredExercises.length > 0 ? (
          <FlatList
            data={filteredExercises}
            renderItem={renderExerciseItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 100 }}
            extraData={selectedExercises}
          />
        ) : activeTab === 'custom' && customExercises.length === 0 && !searchQuery ? (
          <View style={styles.emptyStateContainer}>
            <Text style={styles.emptyStateText}>
              No custom exercises yet
            </Text>
          </View>
        ) : searchQuery ? (
          <View style={styles.noResultsContainer}>
            <View style={styles.noResultsContent}>
              <Ionicons name="search" size={48} color="#8E8E93" />
              <Text style={styles.noResultsTitle}>No exercises found</Text>
              <Text style={styles.noResultsDescription}>
                We couldn't find any exercises matching "{searchQuery}"
              </Text>
              <TouchableOpacity 
                style={styles.createExerciseButton}
                onPress={() => handleCreate(searchQuery)}
              >
                <Ionicons name="add-circle" size={20} color="#007AFF" />
                <Text style={styles.createExerciseButtonText}>
                  Create "{searchQuery}"
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.emptyStateContainer}>
            <Ionicons name="barbell-outline" size={48} color="#8E8E93" />
            <Text style={styles.emptyStateText}>
              No exercises available
            </Text>
          </View>
        )}
      </View>

      {/* Add to Routine Button - Floating */}
      {selectedExercises.length > 0 && (
        <View style={styles.floatingButtonContainer}>
          <TouchableOpacity style={styles.addToRoutineButton} onPress={handleAddSelected}>
            <Ionicons 
              name={route?.params?.replaceMode ? "swap-horizontal" : "add"} 
              size={24} 
              color="#FFFFFF" 
            />
            <Text style={styles.addToRoutineButtonText}>
              {route?.params?.replaceMode 
                ? `Replace Exercise${selectedExercises.length > 1 ? ` (${selectedExercises.length})` : ''}`
                : `Add to routine (${selectedExercises.length})`}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Create Custom Exercise Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.fullScreenModal}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowCreateModal(false)}>
              <Text style={styles.modalCancelButton}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalHeaderTitle}>Create Exercise</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Progress Indicator */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${(currentStep / 5) * 100}%` }]} />
            </View>
            <Text style={styles.progressText}>Step {currentStep} of 5</Text>
          </View>

          {/* Step Content */}
          <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
            {currentStep === 1 && (
              <View style={styles.stepContainer}>
                <Text style={styles.stepTitle}>Exercise Name</Text>
                <Text style={styles.stepDescription}>What would you like to call your exercise?</Text>
                <TextInput
                  style={styles.stepTextInput}
                  placeholder="e.g., Custom Push-ups"
                  placeholderTextColor="#8E8E93"
                  value={customExercise.name}
                  onChangeText={(text) => setCustomExercise({...customExercise, name: text})}
                  autoFocus
                />
              </View>
            )}

            {currentStep === 2 && (
              <View style={styles.stepContainer}>
                <Text style={styles.stepTitle}>Muscle Group</Text>
                <Text style={styles.stepDescription}>Which muscle group does this exercise target?</Text>
                <View style={styles.selectionGrid}>
                  {muscleOptions.filter(option => option !== 'All Muscles').map((muscle) => (
                    <TouchableOpacity
                      key={muscle}
                      style={[
                        styles.selectionButton,
                        customExercise.muscle === muscle && styles.selectedButton
                      ]}
                      onPress={() => setCustomExercise({...customExercise, muscle})}
                    >
                      <Text style={[
                        styles.selectionButtonText,
                        customExercise.muscle === muscle && styles.selectedButtonText
                      ]}>
                        {muscle}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {currentStep === 3 && (
              <View style={styles.stepContainer}>
                <Text style={styles.stepTitle}>Equipment</Text>
                <Text style={styles.stepDescription}>What equipment is needed for this exercise?</Text>
                <View style={styles.selectionGrid}>
                  {equipmentOptions.filter(option => option !== 'All Equipment').map((equipment) => (
                    <TouchableOpacity
                      key={equipment}
                      style={[
                        styles.selectionButton,
                        customExercise.equipment === equipment && styles.selectedButton
                      ]}
                      onPress={() => setCustomExercise({...customExercise, equipment})}
                    >
                      <Text style={[
                        styles.selectionButtonText,
                        customExercise.equipment === equipment && styles.selectedButtonText
                      ]}>
                        {equipment}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {currentStep === 4 && (
              <View style={styles.stepContainer}>
                <Text style={styles.stepTitle}>Add Photo</Text>
                <Text style={styles.stepDescription}>Upload a photo to help you remember the exercise</Text>
                
                {customExercise.photo ? (
                  <View style={styles.photoPreviewContainer}>
                    <Image source={{ uri: customExercise.photo }} style={styles.photoPreview} />
                    <TouchableOpacity 
                      style={styles.changePhotoButton}
                      onPress={handlePhotoUpload}
                    >
                      <Ionicons name="camera" size={20} color="#8E8E93" />
                      <Text style={styles.changePhotoText}>Change Photo</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.photoUploadButton} onPress={handlePhotoUpload}>
                    <Ionicons name="camera" size={48} color="#8E8E93" />
                    <Text style={styles.photoUploadText}>Tap to add photo</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {currentStep === 5 && (
              <View style={styles.stepContainer}>
                <Text style={styles.stepTitle}>Details</Text>
                <Text style={styles.stepDescription}>Add personal notes for your reference (optional)</Text>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Description</Text>
                  <TextInput
                    style={[styles.stepTextInput, styles.textArea]}
                    placeholder="Brief description for yourself"
                    placeholderTextColor="#8E8E93"
                    value={customExercise.description}
                    onChangeText={(text) => setCustomExercise({...customExercise, description: text})}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Instructions</Text>
                  <TextInput
                    style={[styles.stepTextInput, styles.textArea]}
                    placeholder="Step-by-step instructions for yourself"
                    placeholderTextColor="#8E8E93"
                    value={customExercise.instructions}
                    onChangeText={(text) => setCustomExercise({...customExercise, instructions: text})}
                    multiline
                    numberOfLines={4}
                  />
                </View>
              </View>
            )}
          </ScrollView>

          {/* Navigation Buttons */}
          <View style={styles.navigationButtons}>
            {currentStep > 1 && (
              <TouchableOpacity style={styles.navButton} onPress={handlePrevStep}>
                <Text style={styles.navButtonText}>Back</Text>
              </TouchableOpacity>
            )}
            
            <View style={styles.navButtonSpacer} />
            
            {currentStep < 5 ? (
              <TouchableOpacity style={[styles.navButton, styles.navButtonPrimary]} onPress={handleNextStep}>
                <Text style={[styles.navButtonText, styles.navButtonTextPrimary]}>Next</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.navButton, styles.navButtonPrimary]} onPress={handleCreateCustomExercise}>
                <Text style={[styles.navButtonText, styles.navButtonTextPrimary]}>Create Exercise</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.fullScreenModal}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
              <Text style={styles.modalCancelButton}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalHeaderTitle}>Filters</Text>
            <TouchableOpacity 
              onPress={() => {
                setSelectedEquipment('All Equipment');
                setSelectedMuscle('All Muscles');
              }}
            >
              <Text style={styles.createButton}>Reset</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.filterModalContent} showsVerticalScrollIndicator={false}>
            {/* Equipment Section */}
            <View style={styles.filterModalSection}>
              <Text style={styles.filterModalSectionTitle}>Equipment</Text>
              <View style={styles.filterGrid}>
                {equipmentOptions.map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.filterGridItem,
                      selectedEquipment === option && styles.filterGridItemActive
                    ]}
                    onPress={() => setSelectedEquipment(option)}
                  >
                    <Text style={[
                      styles.filterGridItemText,
                      selectedEquipment === option && styles.filterGridItemTextActive
                    ]}>
                      {option}
                    </Text>
                    {selectedEquipment === option && (
                      <Ionicons name="checkmark-circle" size={18} color="#007AFF" style={styles.checkIcon} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Muscle Groups Section */}
            <View style={styles.filterModalSection}>
              <Text style={styles.filterModalSectionTitle}>Muscle Groups</Text>
              <View style={styles.filterGrid}>
                {muscleOptions.map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.filterGridItem,
                      selectedMuscle === option && styles.filterGridItemActive
                    ]}
                    onPress={() => setSelectedMuscle(option)}
                  >
                    <Text style={[
                      styles.filterGridItemText,
                      selectedMuscle === option && styles.filterGridItemTextActive
                    ]}>
                      {option}
                    </Text>
                    {selectedMuscle === option && (
                      <Ionicons name="checkmark-circle" size={18} color="#007AFF" style={styles.checkIcon} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          {/* Apply Button */}
          <View style={styles.filterModalFooter}>
            <TouchableOpacity 
              style={styles.applyFiltersButton}
              onPress={() => setShowFilterModal(false)}
            >
              <Text style={styles.applyFiltersButtonText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 24,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#FFFFFF',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E8E93',
    letterSpacing: -0.2,
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  cancelButton: {
    fontSize: 17,
    color: '#EF4444',
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  createButton: {
    fontSize: 17,
    color: '#007AFF',
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 17,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  filterIconButton: {
    padding: 8,
    marginLeft: 8,
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
  },
  activeFiltersContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    gap: 8,
    alignItems: 'center',
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  activeFilterChipText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  clearAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearAllButtonText: {
    fontSize: 13,
    color: '#EF4444',
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  filterModalContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  filterModalSection: {
    marginBottom: 32,
  },
  filterModalSectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 16,
    letterSpacing: -0.4,
  },
  filterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  filterGridItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1C1C1E',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    minWidth: '47%',
    borderWidth: 1,
    borderColor: '#333333',
  },
  filterGridItemActive: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderColor: '#007AFF',
  },
  filterGridItemText: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.1,
    flex: 1,
  },
  filterGridItemTextActive: {
    color: '#FFFFFF',
  },
  checkIcon: {
    marginLeft: 8,
  },
  filterModalFooter: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 40,
  },
  applyFiltersButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  applyFiltersButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 16,
    letterSpacing: -0.4,
  },
  bottomSpacing: {
    height: 20,
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  selectedExerciseItem: {
    backgroundColor: '#1C1C1E',
    borderWidth: 2,
    borderColor: '#8E8E93',
  },
  exerciseImageContainer: {
    marginRight: 16,
  },
  exerciseImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#8E8E93',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseImageText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  exerciseImagePhoto: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  workoutImagePlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  workoutImageIndicator: {
    fontSize: 8,
    fontWeight: '600',
    color: '#8E8E93',
    marginTop: 2,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  exerciseName: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    flex: 1,
  },
  customBadge: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  customBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  exerciseMuscle: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  exerciseActions: {
    padding: 8,
  },
  floatingButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 20,
  },
  addToRoutineButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  addToRoutineButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
    letterSpacing: -0.2,
  },
  // Full Screen Modal Styles
  fullScreenModal: {
    flex: 1,
    backgroundColor: '#000000',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  modalCancelButton: {
    fontSize: 17,
    color: '#EF4444',
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  modalHeaderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  placeholder: {
    width: 60,
  },
  progressContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#333333',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  stepContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  stepContainer: {
    paddingBottom: 20,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    letterSpacing: -0.8,
  },
  stepDescription: {
    fontSize: 17,
    color: '#8E8E93',
    marginBottom: 30,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  stepTextInput: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 17,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#333333',
    letterSpacing: -0.2,
  },
  selectionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  selectionButton: {
    backgroundColor: '#1C1C1E',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333333',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  selectedButton: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  selectionButtonText: {
    fontSize: 15,
    color: '#8E8E93',
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  selectedButtonText: {
    color: '#FFFFFF',
  },
  photoUploadButton: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#333333',
    borderStyle: 'dashed',
  },
  photoUploadText: {
    fontSize: 17,
    color: '#8E8E93',
    marginTop: 12,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  photoPreviewContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  photoPreview: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
  },
  changePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#8E8E93',
  },
  changePhotoText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
    marginLeft: 6,
    letterSpacing: -0.1,
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
    letterSpacing: -0.2,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  navigationButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 40,
  },
  navButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#8E8E93',
    alignItems: 'center',
    minWidth: 100,
  },
  navButtonPrimary: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  navButtonSpacer: {
    flex: 1,
  },
  navButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#8E8E93',
    letterSpacing: -0.2,
  },
  navButtonTextPrimary: {
    color: '#FFFFFF',
  },
  // No Results Styles
  noResultsContainer: {
    paddingVertical: 40,
  },
  noResultsContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  noResultsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
    letterSpacing: -0.4,
  },
  noResultsDescription: {
    fontSize: 17,
    color: '#8E8E93',
    textAlign: 'center',
    marginBottom: 24,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  createExerciseButton: {
    backgroundColor: '#1C1C1E',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  createExerciseButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 8,
    letterSpacing: -0.2,
  },
  emptyStateContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 17,
    color: '#8E8E93',
    marginTop: 16,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
});
