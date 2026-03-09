import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Image,
  ImageBackground,
  Modal,
  Alert,
  Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';

export default function BodyAnalysisScreen({ navigation }) {
  const [showBodyTypeModal, setShowBodyTypeModal] = useState(false);
  const [showScanOptionsModal, setShowScanOptionsModal] = useState(false);
  const [selectedBodyType, setSelectedBodyType] = useState(null);
  const [selectedScan, setSelectedScan] = useState(null);
  const [showScanDetail, setShowScanDetail] = useState(false);

  // Mock scan history data
  const [scanHistory, setScanHistory] = useState([
    {
      id: 1,
      date: 'Sep 15, 2025',
      score: 84,
      imageUri: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=600&fit=crop',
      type: 'upper',
      bodyParts: [
        { name: 'Biceps', score: 88, color: '#10B981' },
        { name: 'Triceps', score: 76, color: '#F59E0B' },
        { name: 'Back', score: 93, color: '#10B981' },
        { name: 'Chest', score: 64, color: '#EF4444' },
        { name: 'Shoulders', score: 85, color: '#10B981' },
        { name: 'Abs/Core', score: 97, color: '#10B981' }
      ]
    },
    {
      id: 2,
      date: 'May 24, 2025',
      score: 78,
      imageUri: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=400&h=600&fit=crop',
      type: 'lower',
      bodyParts: [
        { name: 'Quads', score: 82, color: '#10B981' },
        { name: 'Hamstrings', score: 71, color: '#F59E0B' },
        { name: 'Glutes', score: 89, color: '#10B981' },
        { name: 'Calves', score: 65, color: '#EF4444' },
        { name: 'Hip Flexors', score: 73, color: '#F59E0B' },
        { name: 'Lower Back', score: 91, color: '#10B981' }
      ]
    }
  ]);

  const handleNewScan = () => {
    setShowBodyTypeModal(true);
  };

  const handleScanPress = (scan) => {
    setSelectedScan(scan);
    setShowScanDetail(true);
  };

  const handleBodyPartPress = (bodyPart) => {
    // Close the scan detail modal first
    setShowScanDetail(false);
    
    // Small delay to ensure modal closes before navigation
    setTimeout(() => {
      navigation.navigate('Workouts', { 
        bodyPart: bodyPart,
        scanData: selectedScan 
      });
    }, 100);
  };


  const handleBodyTypeSelect = (bodyType) => {
    setSelectedBodyType(bodyType);
    setShowBodyTypeModal(false);
    setShowScanOptionsModal(true);
  };

  const handleCameraScan = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is needed to take photos.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [3, 4],
        quality: 1,
      });

      if (!result.canceled) {
        processScanResult(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open camera');
    }
  };

  const handlePhotoUpload = async () => {
    console.log('=== Starting image library process (BodyAnalysis) ===');
    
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
        processScanResult(selectedAsset.uri);
      } else {
        console.log('Image picker was cancelled or no assets selected');
      }
    } catch (error) {
      console.error('=== Image library error (BodyAnalysis) ===');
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

  const processScanResult = (imageUri) => {
    setShowScanOptionsModal(false);
    
    // Generate new scan data
    const newScan = {
      id: Date.now(), // Use timestamp as unique ID
      date: new Date().toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      }),
      score: Math.floor(Math.random() * 20) + 75, // Random score between 75-95
      imageUri,
      type: selectedBodyType,
      bodyParts: selectedBodyType === 'upper' ? [
        { name: 'Biceps', score: Math.floor(Math.random() * 30) + 70, color: '#10B981' },
        { name: 'Triceps', score: Math.floor(Math.random() * 30) + 70, color: '#F59E0B' },
        { name: 'Back', score: Math.floor(Math.random() * 30) + 70, color: '#10B981' },
        { name: 'Chest', score: Math.floor(Math.random() * 30) + 70, color: '#EF4444' },
        { name: 'Shoulders', score: Math.floor(Math.random() * 30) + 70, color: '#10B981' },
        { name: 'Abs/Core', score: Math.floor(Math.random() * 30) + 70, color: '#10B981' }
      ] : [
        { name: 'Quads', score: Math.floor(Math.random() * 30) + 70, color: '#10B981' },
        { name: 'Hamstrings', score: Math.floor(Math.random() * 30) + 70, color: '#F59E0B' },
        { name: 'Glutes', score: Math.floor(Math.random() * 30) + 70, color: '#10B981' },
        { name: 'Calves', score: Math.floor(Math.random() * 30) + 70, color: '#EF4444' },
        { name: 'Hip Flexors', score: Math.floor(Math.random() * 30) + 70, color: '#F59E0B' },
        { name: 'Lower Back', score: Math.floor(Math.random() * 30) + 70, color: '#10B981' }
      ]
    };

    // Update colors based on scores
    newScan.bodyParts = newScan.bodyParts.map(part => ({
      ...part,
      color: part.score >= 85 ? '#10B981' : part.score >= 75 ? '#F59E0B' : '#EF4444'
    }));

    // Add new scan to the beginning of the array (becomes latest)
    setScanHistory(prev => [newScan, ...prev]);
  };


  return (
    <View style={styles.container}>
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
            <Ionicons name="fitness" size={20} color="#000000" />
          </View>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Plates</Text>
            <Text style={styles.headerSubtitle}>Scans</Text>
          </View>
        </View>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Improvement Card */}
          <View style={styles.improvementCard}>
            <Text style={styles.improvementText}>Improvement since last scan</Text>
            <View style={styles.improvementRight}>
              <Text style={styles.improvementPercentage}>+4%</Text>
              <Ionicons name="trending-up" size={20} color="#10B981" />
            </View>
          </View>

          {/* Latest Scan Card */}
          {scanHistory.length > 0 && (
            <TouchableOpacity 
              style={styles.latestScanCard}
              onPress={() => handleScanPress(scanHistory[0])}
            >
              <Image source={{ uri: scanHistory[0].imageUri }} style={styles.latestScanImage} />
              <View style={styles.latestScanInfo}>
                <Text style={styles.latestScanLabel}>LATEST SCAN</Text>
                <Text style={styles.latestScanDate}>{scanHistory[0].date}</Text>
                <Text style={styles.latestScanScore}>
                  <Text style={styles.scoreLabel}>Overall Score: </Text>
                  <Text style={styles.scoreValue}>{scanHistory[0].score}</Text>
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
          )}

          {/* New Scan Button */}
          <TouchableOpacity style={styles.newScanButton} onPress={handleNewScan}>
            <View style={styles.buttonLeft}>
              <Ionicons name="camera" size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.newScanButtonText}>New scan</Text>
          </TouchableOpacity>

          {/* Previous Scans */}
          {scanHistory.length > 1 && (
            <View style={styles.previousScansContainer}>
              <View style={styles.previousScansGrid}>
                {scanHistory.slice(1).map((scan) => (
                  <TouchableOpacity 
                    key={scan.id} 
                    style={styles.previousScanCard}
                    onPress={() => handleScanPress(scan)}
                  >
                    <Image source={{ uri: scan.imageUri }} style={styles.previousScanImage} />
                    <LinearGradient
                      colors={['transparent', 'rgba(0, 0, 0, 0.3)', 'rgba(0, 0, 0, 0.8)']}
                      style={styles.previousScanGradient}
                    >
                      <Text style={styles.previousScanDate}>{scan.date}</Text>
                      <TouchableOpacity style={styles.viewResultsButton}>
                        <Text style={styles.viewResultsText}>View Results</Text>
                      </TouchableOpacity>
                    </LinearGradient>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* No Scans Message */}
          {scanHistory.length === 0 && (
            <View style={styles.noScansContainer}>
              <Ionicons name="camera-outline" size={64} color="#D1D5DB" />
              <Text style={styles.noScansTitle}>No scans yet</Text>
              <Text style={styles.noScansSubtitle}>Take your first body analysis scan to track your progress</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Body Type Selection Modal */}
      <Modal
        visible={showBodyTypeModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowBodyTypeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Select Body Region</Text>
            <Text style={styles.modalSubtitle}>Choose which part of your body you want to analyze</Text>
            
            <TouchableOpacity 
              style={styles.bodyTypeOption}
              onPress={() => handleBodyTypeSelect('upper')}
            >
              <View style={styles.bodyTypeIcon}>
                <Ionicons name="body" size={32} color="#8E8E93" />
              </View>
              <View style={styles.bodyTypeText}>
                <Text style={styles.bodyTypeTitle}>Upper Body</Text>
                <Text style={styles.bodyTypeDescription}>Chest, back, arms, shoulders, abs</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.bodyTypeOption}
              onPress={() => handleBodyTypeSelect('lower')}
            >
              <View style={styles.bodyTypeIcon}>
                <Ionicons name="walk" size={32} color="#8E8E93" />
              </View>
              <View style={styles.bodyTypeText}>
                <Text style={styles.bodyTypeTitle}>Lower Body</Text>
                <Text style={styles.bodyTypeDescription}>Legs, glutes, calves, hip flexors</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => setShowBodyTypeModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Scan Options Modal */}
      <Modal
        visible={showScanOptionsModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowScanOptionsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>How would you like to scan?</Text>
            <Text style={styles.modalSubtitle}>Take a photo or upload from your gallery</Text>
            
            <TouchableOpacity style={styles.scanOption} onPress={handleCameraScan}>
              <View style={styles.scanOptionIcon}>
                <Ionicons name="camera" size={32} color="#8E8E93" />
              </View>
              <View style={styles.scanOptionText}>
                <Text style={styles.scanOptionTitle}>Take Photo</Text>
                <Text style={styles.scanOptionDescription}>Use camera to take a new photo</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.scanOption} onPress={handlePhotoUpload}>
              <View style={styles.scanOptionIcon}>
                <Ionicons name="image" size={32} color="#8E8E93" />
              </View>
              <View style={styles.scanOptionText}>
                <Text style={styles.scanOptionTitle}>Upload Photo</Text>
                <Text style={styles.scanOptionDescription}>Select from your photo library</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => setShowScanOptionsModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Scan Detail Modal */}
      <Modal
        visible={showScanDetail}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowScanDetail(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.scanDetailContainer}>
            <View style={styles.scanDetailHeader}>
              <Text style={styles.scanDetailTitle}>Scan Details</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => setShowScanDetail(false)}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            {selectedScan && (
              <ScrollView style={styles.scanDetailContent} showsVerticalScrollIndicator={false}>
                {/* Scan Image */}
                <View style={styles.scanDetailImageCard}>
                  <Image source={{ uri: selectedScan.imageUri }} style={styles.scanDetailImage} />
                  <View style={styles.scanDetailBadge}>
                    <Text style={styles.scanDetailBadgeText}>SCAN RESULTS</Text>
                  </View>
                </View>

                {/* Overall Score */}
                <View style={styles.scanDetailOverallScore}>
                  <Text style={styles.scanDetailOverallScoreText}>Overall Score: {selectedScan.score}</Text>
                </View>

                {/* Body Parts Grid */}
                <View style={styles.scanDetailBodyPartsGrid}>
                  {selectedScan.bodyParts.map((part, index) => (
                    <TouchableOpacity 
                      key={index} 
                      style={styles.scanDetailBodyPartCard}
                      onPress={() => handleBodyPartPress(part)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.scanDetailBodyPartHeader}>
                        <Text style={styles.scanDetailBodyPartName}>{part.name}</Text>
                        <Ionicons name="chevron-forward" size={16} color="#6B7280" />
                      </View>
                      <Text style={styles.scanDetailBodyPartScore}>{part.score}%</Text>
                      <View style={styles.scanDetailProgressBarContainer}>
                        <View style={[styles.scanDetailProgressBar, { 
                          width: `${part.score}%`, 
                          backgroundColor: part.color 
                        }]} />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitle: {
    color: '#1F2937',
    fontSize: 20,
    fontWeight: '700',
  },
  placeholder: {
    width: 44,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTextContainer: {
    flexDirection: 'column',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#374151',
  },
  headerSubtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  content: {
    paddingBottom: 40,
  },
  improvementCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  improvementText: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
  },
  improvementRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  improvementPercentage: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10B981',
    marginRight: 8,
  },
  newScanButton: {
    backgroundColor: '#8E8E93',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    shadowColor: '#8E8E93',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonLeft: {
    marginRight: 12,
  },
  newScanButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  noScansContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  noScansTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  noScansSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  // Header Center
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  // Scan Results
  scanResultsContainer: {
    marginTop: 20,
  },
  scanImageCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
    position: 'relative',
  },
  scanImage: {
    width: '100%',
    height: 300,
    resizeMode: 'cover',
  },
  scanResultsBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  scanResultsText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  overallScoreCard: {
    backgroundColor: '#10B981',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  overallScoreText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  bodyPartsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  bodyPartCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  bodyPartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bodyPartName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  infoButton: {
    padding: 4,
  },
  bodyPartScore: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
  },
  bodyTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
  },
  bodyTypeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E0F2FE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  bodyTypeText: {
    flex: 1,
  },
  bodyTypeTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  bodyTypeDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  scanOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
  },
  scanOptionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E0F2FE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  scanOptionText: {
    flex: 1,
  },
  scanOptionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  scanOptionDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
  },
  // Header Text Container
  headerTextContainer: {
    flexDirection: 'column',
  },
  headerSubtitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 2,
  },
  // Latest Scan Card
  latestScanCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#10B981',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  latestScanImage: {
    width: 80,
    height: 100,
    borderRadius: 12,
    marginRight: 16,
  },
  latestScanInfo: {
    flex: 1,
  },
  latestScanLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '600',
    marginBottom: 4,
  },
  latestScanDate: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  latestScanScore: {
    fontSize: 16,
  },
  scoreLabel: {
    color: '#9CA3AF',
  },
  scoreValue: {
    color: '#10B981',
    fontWeight: 'bold',
  },
  // Previous Scans
  previousScansContainer: {
    marginTop: 20,
  },
  previousScansGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  previousScanCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    width: '48%', // 2 cards per row with small gaps
    aspectRatio: 0.8, // Taller cards (height is 1.25x width)
  },
  previousScanImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  previousScanGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%', // Covers bottom half of the card
    padding: 12,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 16,
  },
  previousScanDate: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: 'System',
  },
  viewResultsButton: {
    backgroundColor: '#8E8E93',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: 'center',
  },
  viewResultsText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  // Scan Detail Modal
  scanDetailContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '95%',
    flex: 1,
  },
  scanDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  scanDetailTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanDetailContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  scanDetailImageCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
    position: 'relative',
  },
  scanDetailImage: {
    width: '100%',
    height: 300,
    resizeMode: 'cover',
  },
  scanDetailBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  scanDetailBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  scanDetailOverallScore: {
    backgroundColor: '#10B981',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  scanDetailOverallScoreText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  scanDetailBodyPartsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  scanDetailBodyPartCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    minHeight: 100, // Ensure minimum touchable area
  },
  scanDetailBodyPartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  scanDetailBodyPartName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  scanDetailInfoButton: {
    padding: 4,
  },
  scanDetailBodyPartScore: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  scanDetailProgressBarContainer: {
    height: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 3,
    overflow: 'hidden',
  },
  scanDetailProgressBar: {
    height: '100%',
    borderRadius: 3,
  },
});
