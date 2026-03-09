import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Alert, Animated, Linking } from 'react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';

const { width, height } = Dimensions.get('window');

const CAMERA_MODES = [
  { id: 'scan-food', name: 'Scan Food', icon: 'scan', color: '#007AFF' },
  { id: 'barcode', name: 'Barcode', icon: 'barcode', color: '#34C759' },
  { id: 'food-label', name: 'Food label', icon: 'document-text', color: '#FF9500' },
  { id: 'library', name: 'Library', icon: 'images', color: '#AF52DE' }
];

export default function BarcodeScannerScreen({ navigation, route }) {
  const [permission, requestPermission] = useCameraPermissions();
  // Get initial mode from route params (0 = scan food, 1 = barcode)
  const initialMode = route?.params?.initialMode ?? 1;
  const [currentMode, setCurrentMode] = useState(initialMode);
  const [scanned, setScanned] = useState(false);
  const [isScanning, setIsScanning] = useState(true);
  const [flashOn, setFlashOn] = useState(false);
  const [facing, setFacing] = useState('back');
  const isProcessingScan = useRef(false);
  
  // Animation values
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(height)).current;
  const modeSlideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!permission) {
      requestPermission();
    }
  }, [permission]);

  useEffect(() => {
    // Start with popup off-screen
    slideAnim.setValue(height);
    
    // Slide up and fade in animation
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

    // Pulse animation for rectangle
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.02,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );

    if (isScanning && (currentMode === 0 || currentMode === 1 || currentMode === 2)) { // Scan food, barcode and food label modes
      pulseAnimation.start();
    }

    return () => {
      pulseAnimation.stop();
    };
  }, [isScanning, currentMode]);

  const handleBarCodeScanned = ({ type, data }) => {
    if (scanned || isProcessingScan.current || (currentMode !== 1 && currentMode !== 2)) return; // Barcode and food label modes
    
    // Set processing flag immediately to prevent duplicate calls
    isProcessingScan.current = true;
    setScanned(true);
    setIsScanning(false);
    
    console.log('Barcode scanned:', { type, data });
    
    if (currentMode === 1) {
      // Look up the barcode in our food database
      lookupBarcode(data);
    } else if (currentMode === 2) {
      // For food label mode, process the scanned data differently
      navigation.navigate('ManualLog', { 
        barcode: data,
        scanType: 'nutrition_label_barcode' 
      });
      // Reset processing flag after navigation
      setTimeout(() => {
        isProcessingScan.current = false;
      }, 1000);
    }
  };

  const lookupBarcode = async (barcode) => {
    try {
      // Look up barcode in Open Food Facts API
      const foodData = await lookupOpenFoodFacts(barcode);
      
      if (foodData) {
        // Go directly to manual log with pre-filled data
        navigation.navigate('ManualLog', { 
          scannedFood: foodData,
          barcode: barcode 
        });
      } else {
        // Go to manual log for manual entry if no data found
        navigation.navigate('ManualLog', { 
          barcode: barcode
        });
      }
      
      // Reset processing flag after navigation
      setTimeout(() => {
        isProcessingScan.current = false;
      }, 1000);
    } catch (error) {
      console.error('Error looking up barcode:', error);
      // Go to manual log for manual entry if there's an error
      navigation.navigate('ManualLog', { 
        barcode: barcode
      });
      // Reset processing flag on error
      setTimeout(() => {
        isProcessingScan.current = false;
      }, 1000);
    }
  };

  const lookupOpenFoodFacts = async (barcode) => {
    try {
      console.log('Looking up barcode in Open Food Facts:', barcode);
      
      const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
      const data = await response.json();
      
      if (data.status === 1 && data.product) {
        const product = data.product;
        
        // Log all available serving size related fields
        console.log('=== SERVING SIZE DEBUG ===');
        console.log('serving_size:', product.serving_size);
        console.log('serving_quantity:', product.serving_quantity);
        console.log('quantity:', product.quantity);
        console.log('product_quantity:', product.product_quantity);
        console.log('serving_portion:', product.serving_portion);
        console.log('nutrition_grades_tags:', product.nutrition_grades_tags);
        console.log('ingredients_text:', product.ingredients_text?.substring(0, 200));
        console.log('nutriments.serving_size:', product.nutriments?.serving_size);
        console.log('nutriments.serving_quantity:', product.nutriments?.serving_quantity);
        console.log('=== END DEBUG ===');
        
        // Extract nutritional information
        const nutrition = product.nutriments || {};
        
        // Calculate serving size and adjust nutrition accordingly
        const servingInfo = calculateServingSize(product, nutrition);
        
        return {
          name: product.product_name || product.product_name_en || 'Unknown Product',
          calories: Math.round(servingInfo.calories),
          protein: Math.round(servingInfo.protein),
          carbs: Math.round(servingInfo.carbs),
          fat: Math.round(servingInfo.fat),
          fiber: Math.round(servingInfo.fiber || 0),
          sugar: Math.round(servingInfo.sugar || 0),
          sodium: Math.round(servingInfo.sodium || 0),
          serving: servingInfo.serving,
          brand: product.brands || 'Unknown Brand',
          barcode: barcode,
          image: product.image_url || product.image_front_url || product.image_small_url || null
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching from Open Food Facts:', error);
      return null;
    }
  };

  const calculateServingSize = (product, nutrition) => {
    console.log('Product data:', product);
    console.log('Nutrition data:', nutrition);
    
    // Try to get serving size from various sources
    let servingSize = null;
    let servingUnit = 'g';
    
    // Helper function to parse serving size from text
    const parseServingSize = (text) => {
      if (!text) return null;
      
      // Try different patterns
      const patterns = [
        /(\d+(?:\.\d+)?)\s*(g|ml|oz|l|kg|cup|tbsp|tsp|slice|piece|serving)/i,
        /(\d+(?:\.\d+)?)\s*(gram|milliliter|ounce|liter|kilogram)/i,
        /(\d+(?:\.\d+)?)\s*(grams?|ml|oz|liters?|kg)/i
      ];
      
      for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
          const size = parseFloat(match[1]);
          let unit = match[2].toLowerCase();
          
          // Normalize units
          if (unit.includes('gram')) unit = 'g';
          if (unit.includes('milliliter') || unit === 'ml') unit = 'ml';
          if (unit.includes('ounce') || unit === 'oz') unit = 'oz';
          if (unit.includes('liter') || unit === 'l') unit = 'l';
          if (unit.includes('kilogram') || unit === 'kg') unit = 'kg';
          
          return { size, unit };
        }
      }
      return null;
    };
    
    // Check for serving size in different fields (more comprehensive)
    const servingFields = [
      product.serving_size,
      product.serving_quantity,
      product.serving_portion,
      product.quantity,
      product.product_quantity,
      nutrition.serving_size,
      nutrition.serving_quantity
    ];
    
    for (const field of servingFields) {
      if (field) {
        const parsed = parseServingSize(field.toString());
        if (parsed) {
          servingSize = parsed.size;
          servingUnit = parsed.unit;
          console.log('Found serving size from field:', field, '->', servingSize, servingUnit);
          break;
        }
      }
    }
    
    // Check if we have nutrition per serving (not per 100g)
    const hasPerServing = nutrition.energy_kcal || nutrition.energy;
    if (hasPerServing && !servingSize) {
      // If we have per-serving nutrition, try to estimate serving size
      const productName = (product.product_name || '').toLowerCase();
      
      if (productName.includes('drink') || productName.includes('beverage') || productName.includes('soda') || productName.includes('juice')) {
        servingSize = 250; // 250ml for drinks
        servingUnit = 'ml';
      } else if (productName.includes('cereal') || productName.includes('granola')) {
        servingSize = 30; // 30g for cereals
      } else if (productName.includes('crackers') || productName.includes('cookies') || productName.includes('chips')) {
        servingSize = 30; // 30g for snacks
      } else if (productName.includes('yogurt')) {
        servingSize = 150; // 150g for yogurt
      } else if (productName.includes('cheese')) {
        servingSize = 30; // 30g for cheese
      } else if (productName.includes('bread')) {
        servingSize = 50; // 50g for bread (1-2 slices)
      } else if (productName.includes('milk')) {
        servingSize = 250; // 250ml for milk
        servingUnit = 'ml';
      } else if (productName.includes('banana') || productName.includes('apple') || productName.includes('orange')) {
        servingSize = 120; // 120g for medium fruit
      } else {
        // Default to 100g if we can't determine
        servingSize = 100;
      }
    }
    
    // If still no serving size, use defaults based on product type
    if (!servingSize) {
      const productName = (product.product_name || '').toLowerCase();
      
      if (productName.includes('drink') || productName.includes('beverage') || productName.includes('soda') || productName.includes('juice')) {
        servingSize = 250; // 250ml for drinks
        servingUnit = 'ml';
      } else if (productName.includes('cereal') || productName.includes('granola')) {
        servingSize = 30; // 30g for cereals
      } else if (productName.includes('crackers') || productName.includes('cookies') || productName.includes('chips')) {
        servingSize = 30; // 30g for snacks
      } else if (productName.includes('yogurt')) {
        servingSize = 150; // 150g for yogurt
      } else if (productName.includes('cheese')) {
        servingSize = 30; // 30g for cheese
      } else if (productName.includes('bread')) {
        servingSize = 50; // 50g for bread (1-2 slices)
      } else if (productName.includes('milk')) {
        servingSize = 250; // 250ml for milk
        servingUnit = 'ml';
      } else if (productName.includes('banana') || productName.includes('apple') || productName.includes('orange')) {
        servingSize = 120; // 120g for medium fruit
      } else {
        // Default to 100g if we can't determine
        servingSize = 100;
      }
    }
    
    console.log('Final serving size:', servingSize, servingUnit);
    
    // Calculate nutrition per serving
    let multiplier = 1;
    
    // If we have per-serving nutrition, use it directly
    if (nutrition.energy_kcal || nutrition.energy) {
      console.log('Using per-serving nutrition');
      return {
        calories: Math.round(nutrition.energy_kcal || nutrition.energy / 4.184 || 0),
        protein: Math.round(nutrition.proteins || 0),
        carbs: Math.round(nutrition.carbohydrates || 0),
        fat: Math.round(nutrition.fat || 0),
        fiber: Math.round(nutrition.fiber || 0),
        sugar: Math.round(nutrition.sugars || 0),
        sodium: Math.round(nutrition.sodium || 0),
        serving: `${servingSize}${servingUnit}`
      };
    } else {
      // Calculate from per-100g data
      multiplier = servingSize / 100;
      console.log('Using per-100g nutrition with multiplier:', multiplier);
      
      return {
        calories: Math.round((nutrition.energy_kcal_100g || nutrition.energy_100g / 4.184 || 0) * multiplier),
        protein: Math.round((nutrition.proteins_100g || 0) * multiplier),
        carbs: Math.round((nutrition.carbohydrates_100g || 0) * multiplier),
        fat: Math.round((nutrition.fat_100g || 0) * multiplier),
        fiber: Math.round((nutrition.fiber_100g || 0) * multiplier),
        sugar: Math.round((nutrition.sugars_100g || 0) * multiplier),
        sodium: Math.round((nutrition.sodium_100g || 0) * multiplier),
        serving: `${servingSize}${servingUnit}`
      };
    }
  };


  const handleModeChange = (newMode) => {
    setCurrentMode(newMode);
    setScanned(false);
    setIsScanning(newMode === 0 || newMode === 1 || newMode === 2); // Scan food, barcode and food label modes
    
    // Animate mode change with haptic feedback
    Animated.timing(modeSlideAnim, {
      toValue: newMode * -width,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const handleSwipe = (event) => {
    if (event.nativeEvent.state === State.END) {
      const { translationX } = event.nativeEvent;
      const threshold = 50;
      
      if (Math.abs(translationX) > threshold) {
        if (translationX > 0 && currentMode > 0) {
          // Swipe right - previous mode
          handleModeChange(currentMode - 1);
        } else if (translationX < 0 && currentMode < CAMERA_MODES.length - 1) {
          // Swipe left - next mode
          handleModeChange(currentMode + 1);
        }
      }
    }
  };

  const handleCapture = async () => {
    if (currentMode === 3) {
      // Library mode - open image picker
      handleGalleryPress();
    } else {
      // Other modes - take photo
      try {
        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [3, 4],
          quality: 1,
        });

        if (!result.canceled) {
          // Process the captured image based on current mode
          processCapturedImage(result.assets[0].uri);
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to capture image');
      }
    }
  };

  const handleGalleryPress = async () => {
    console.log('=== Starting image library process (BarcodeScanner) ===');
    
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
        
        // For library mode, pass the scan type
        navigation.navigate('ManualLog', { 
          imageUri: selectedAsset.uri, 
          scanType: 'library_upload' 
        });
      } else {
        console.log('Image picker was cancelled or no assets selected');
      }
    } catch (error) {
      console.error('=== Image library error (BarcodeScanner) ===');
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

  const processCapturedImage = (imageUri) => {
    // Process the captured image based on current mode
    switch (currentMode) {
      case 0: // Scan Food
        // Process food recognition
        navigation.navigate('ManualLog', { 
          imageUri, 
          scanType: 'food_recognition' 
        });
        break;
      case 1: // Barcode
        // Process barcode recognition - same as original scanner
        navigation.navigate('ManualLog', { 
          imageUri, 
          scanType: 'barcode' 
        });
        break;
      case 2: // Food label
        // Process nutrition label recognition
        navigation.navigate('ManualLog', { 
          imageUri, 
          scanType: 'nutrition_label' 
        });
        break;
      case 3: // Library
        // Already handled in handleGalleryPress
        break;
      default:
        navigation.navigate('ManualLog', { 
          imageUri, 
          scanType: 'general' 
        });
    }
  };

  const handleFlashPress = () => {
    setFlashOn(!flashOn);
  };

  const handleFlipCamera = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>We need your permission to show the camera</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <TouchableOpacity 
      style={styles.popupContainer}
      activeOpacity={1}
      onPress={() => navigation.goBack()}
    >
      <Animated.View 
        style={[
          styles.popup, 
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <PanGestureHandler onHandlerStateChange={handleSwipe}>
          <Animated.View style={styles.cameraContainer}>
          <CameraView
            style={styles.camera}
            facing={facing}
            flash={flashOn ? 'on' : 'off'}
            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            barcodeScannerSettings={{
              barcodeTypes: ['qr', 'pdf417', 'upc_e', 'upc_a', 'ean8', 'ean13', 'code128', 'code39', 'codabar'],
            }}
          >
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity 
                style={styles.headerButton}
                onPress={handleFlipCamera}
              >
                <Ionicons name="camera-reverse" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <View style={styles.headerContent}>
                <Text style={styles.headerTitle}>{CAMERA_MODES[currentMode].name}</Text>
                <Text style={styles.headerSubtitle}>
                  {currentMode === 0 ? 'Point camera at food to recognize' : 
                   currentMode === 1 ? 'Point camera at barcode to scan' :
                   currentMode === 2 ? 'Point camera at nutrition label to scan' :
                   'Select an image from your library'}
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.headerButton}
                onPress={handleFlashPress}
              >
                <Ionicons name={flashOn ? "flashlight" : "flashlight-outline"} size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

                    {/* Scanning overlay for scan food mode */}
                    {currentMode === 0 && (
                      <View key="scan-food-overlay">
                        {/* Enhanced Rectangle for food scanning - corner edges only */}
                        <View style={styles.foodRectangleContainer}>
                          <Animated.View style={[styles.foodRectangle, { transform: [{ scale: pulseAnim }] }]}>
                            {/* Top-left corner */}
                            <View style={styles.cornerTopLeft} />
                            {/* Top-right corner */}
                            <View style={styles.cornerTopRight} />
                            {/* Bottom-left corner */}
                            <View style={styles.cornerBottomLeft} />
                            {/* Bottom-right corner */}
                            <View style={styles.cornerBottomRight} />
                          </Animated.View>
                        </View>
                      </View>
                    )}

                    {/* Scanning overlay for barcode mode */}
                    {currentMode === 1 && (
                      <View key="barcode-overlay">
                        {/* Enhanced Rectangle with animations */}
                        <View style={styles.rectangleContainer}>
                          <Animated.View style={[styles.fullRectangle, { transform: [{ scale: pulseAnim }] }]}>
                          </Animated.View>
                        </View>
                      </View>
                    )}

                    {/* Food label scanning overlay */}
                    {currentMode === 2 && (
                      <View key="food-label-overlay">
                        {/* Enhanced Rectangle for food label scanning - full rectangle */}
                        <View style={styles.labelRectangleContainer}>
                          <Animated.View style={[styles.labelRectangle, { transform: [{ scale: pulseAnim }] }]}>
                          </Animated.View>
                        </View>
                      </View>
                    )}

            {/* Mode selector buttons */}
            <View style={styles.modeSelector}>
              {CAMERA_MODES.map((mode, index) => (
                <TouchableOpacity
                  key={mode.id}
                  style={[
                    styles.modeButton,
                    currentMode === index && styles.activeModeButton
                  ]}
                  onPress={() => handleModeChange(index)}
                >
                  <Ionicons 
                    name={mode.icon} 
                    size={22} 
                    color="#FFFFFF" 
                  />
                  <Text style={styles.modeButtonText}>
                    {mode.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>


            {/* Main capture button */}
            <View style={styles.captureContainer}>
              <TouchableOpacity style={styles.captureButton} onPress={handleCapture}>
                <View style={styles.captureButtonInner} />
              </TouchableOpacity>
            </View>

            {/* Home indicator */}
            <View style={styles.homeIndicator} />
          </CameraView>
          </Animated.View>
        </PanGestureHandler>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  popupContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  popup: {
    width: '100%',
    height: height * 0.90,
    backgroundColor: '#000000',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
  },
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  message: {
    textAlign: 'center',
    paddingBottom: 10,
    color: '#FFFFFF',
    fontSize: 16,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    margin: 20,
  },
  buttonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  headerSubtitle: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.8,
  },
  placeholder: {
    width: 40,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlayTop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  overlayMiddle: {
    flexDirection: 'row',
    height: 320,
  },
  overlaySide: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  scanningArea: {
    width: 320,
    height: 120,
    position: 'relative',
    backgroundColor: 'transparent',
  },
  foodScanningArea: {
    width: 260,
    height: 400,
    position: 'relative',
    backgroundColor: 'transparent',
  },
  labelScanningArea: {
    width: 240,
    height: 320,
    position: 'relative',
    backgroundColor: 'transparent',
  },
  overlayBottom: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  rectangleContainer: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    marginTop: -60,
    width: '100%',
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullRectangle: {
    width: 320,
    height: 120,
    borderColor: '#FFFFFF',
    borderWidth: 4,
    borderRadius: 16,
    backgroundColor: 'transparent',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 10,
  },
  foodRectangleContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -250,
    marginLeft: -130,
    width: 260,
    height: 350,
    justifyContent: 'center',
    alignItems: 'center',
  },
  foodRectangle: {
    width: 240,
    height: 320,
    backgroundColor: 'transparent',
    position: 'relative',
  },
  cornerTopLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 30,
    height: 30,
    borderLeftWidth: 4,
    borderTopWidth: 4,
    borderColor: '#FFFFFF',
    borderTopLeftRadius: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  cornerTopRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRightWidth: 4,
    borderTopWidth: 4,
    borderColor: '#FFFFFF',
    borderTopRightRadius: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  cornerBottomLeft: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 30,
    height: 30,
    borderLeftWidth: 4,
    borderBottomWidth: 4,
    borderColor: '#FFFFFF',
    borderBottomLeftRadius: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  cornerBottomRight: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderColor: '#FFFFFF',
    borderBottomRightRadius: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  labelRectangleContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -160,
    marginLeft: -120,
    width: 240,
    height: 320,
    justifyContent: 'center',
    alignItems: 'center',
  },
  labelRectangle: {
    width: 240,
    height: 320,
    borderColor: '#FFFFFF',
    borderWidth: 4,
    borderRadius: 20,
    backgroundColor: 'transparent',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 8,
  },
  labelCornerTopLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 30,
    height: 30,
    borderLeftWidth: 4,
    borderTopWidth: 4,
    borderColor: '#FFFFFF',
    borderTopLeftRadius: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  labelCornerTopRight: {
    position: 'absolute',
    
    width: 30,
    height: 30,
    borderRightWidth: 4,
    borderTopWidth: 4,
    borderColor: '#FFFFFF',
    borderTopRightRadius: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  labelCornerBottomLeft: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 30,
    height: 30,
    borderLeftWidth: 4,
    borderBottomWidth: 4,
    borderColor: '#FFFFFF',
    borderBottomLeftRadius: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  labelCornerBottomRight: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderColor: '#FFFFFF',
    borderBottomRightRadius: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  instructionsContainer: {
    position: 'absolute',
    bottom: 140,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  instructionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  instructionsText: {
    color: '#FFFFFF',
    fontSize: 14,
    marginLeft: 8,
  },
  modeSelector: {
    position: 'absolute',
    bottom: 150,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
  },
  modeButton: {
    flexDirection: 'column',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderRadius: 12,
    width: 70,
    height: 70,
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    backdropFilter: 'blur(20px)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  activeModeButton: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderColor: 'rgba(255,255,255,0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
    transform: [{ scale: 1.02 }],
  },
  modeButtonText: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'center',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  bottomActions: {
    position: 'absolute',
    bottom: 120,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 10,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 10,
    marginTop: 4,
    textAlign: 'center',
  },
  captureContainer: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  captureButtonInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#000000',
  },
  homeIndicator: {
    position: 'absolute',
    bottom: 8,
    left: '50%',
    marginLeft: -20,
    width: 40,
    height: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
});
