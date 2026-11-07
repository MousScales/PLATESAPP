import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  FlatList,
  ScrollView,
  Modal,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useFirebase } from '../context/FirebaseContext';
import recipeHistoryService from '../services/recipeHistoryService';
import OpenAIFoodAnalysisService from '../services/openaiFoodAnalysisService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GALLERY_COLUMNS = 4;
const GALLERY_GUTTER = 8;
// scrollContent uses paddingHorizontal: 20 → total horizontal padding = 40
const GALLERY_ITEM_WIDTH =
  (SCREEN_WIDTH - 40 - GALLERY_GUTTER * (GALLERY_COLUMNS - 1)) / GALLERY_COLUMNS;

const RecipeFromPhotoScreen = ({ navigation }) => {
  const { user } = useFirebase();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const menuAnim = React.useRef(new Animated.Value(0)).current;
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const loadHistory = async () => {
      try {
        const data = await recipeHistoryService.getRecipes(user?.uid);
        if (isMounted) {
          setHistory(data);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadHistory();

    const unsubscribe = navigation.addListener('focus', loadHistory);
    return () => {
      isMounted = false;
      unsubscribe?.();
    };
  }, [navigation, user?.uid]);

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.galleryItem}
      activeOpacity={0.85}
      onPress={() =>
        navigation.navigate('RecipeCapture', {
          imageUri: item.imageUri,
          recipe: item.recipe || null,
        })
      }
    >
      {item.imageUri ? (
        <Image source={{ uri: item.imageUri }} style={styles.galleryImage} />
      ) : (
        <View style={styles.galleryPlaceholder}>
          <Ionicons name="restaurant-outline" size={24} color="#9CA3AF" />
        </View>
      )}
      <View style={styles.galleryLabelContainer}>
        <Text style={styles.galleryTitle} numberOfLines={1}>
          {item.dishName || 'AI recipe'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const startAnalysisFlow = async (picker) => {
    try {
      setAnalyzeError(null);
      const result = await picker();
      if (!result || result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const uri = result.assets[0].uri;
      setIsAnalyzing(true);

      const recipe = await OpenAIFoodAnalysisService.generateRecipeFromImage(
        uri,
        'balanced'
      );

      await recipeHistoryService.addRecipe(user?.uid, {
        imageUri: uri,
        variant: recipe.style || 'balanced',
        dishName: recipe.dish_name,
        createdAt: new Date().toISOString(),
        macros: recipe.macros_per_serving,
        recipe,
      });

      navigation.navigate('RecipeCapture', { imageUri: uri, recipe });
    } catch (error) {
      console.error('Recipe analysis flow failed:', error);
      setAnalyzeError(
        error?.message ||
          'Failed to analyze this photo. Please check your connection and try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCreateOption = async (option) => {
    setShowCreateMenu(false);

    if (option === 'link') {
      // Basic stub for future link-based recipes
      // eslint-disable-next-line no-alert
      alert('Paste link recipes are coming soon. For now, try a photo or video.');
      return;
    }

    try {
      if (option === 'photo') {
        // Ensure camera permission before launching
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          // eslint-disable-next-line no-alert
          alert(
            'Camera permission is required to take a photo. Please enable it in your device settings.'
          );
          return;
        }

        await startAnalysisFlow(() =>
          ImagePicker.launchCameraAsync({
            mediaTypes: 'Images',
            allowsEditing: false,
            quality: 0.8,
          })
        );
      } else if (option === 'upload') {
        // Ensure media library permission before launching
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          // eslint-disable-next-line no-alert
          alert(
            'Photo library permission is required to upload a photo. Please enable it in your device settings.'
          );
          return;
        }

        await startAnalysisFlow(() =>
          ImagePicker.launchImageLibraryAsync({
            mediaTypes: 'Images',
            allowsEditing: false,
            quality: 0.8,
          })
        );
      }
    } catch (err) {
      console.error('Recipe create option failed:', err);
      setAnalyzeError(
        err?.message ||
          'Something went wrong opening your camera or photo library. Please try again.'
      );
    }
  };

  useEffect(() => {
    if (showCreateMenu) {
      menuAnim.setValue(0);
      Animated.timing(menuAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(menuAnim, {
        toValue: 0,
        duration: 140,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [showCreateMenu, menuAnim]);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>RECIPES</Text>
          <TouchableOpacity
            style={styles.plusButton}
            onPress={() => !isAnalyzing && setShowCreateMenu(true)}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {isAnalyzing && (
          <Text style={styles.statusText}>Analyzing your photo…</Text>
        )}
        {analyzeError && (
          <Text style={styles.errorText}>{analyzeError}</Text>
        )}

        {loading ? (
          <Text style={styles.mutedText}>Loading recipes…</Text>
        ) : history.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="book-outline" size={40} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No recipes yet</Text>
            <Text style={styles.emptySubtitle}>
              Start by creating a new recipe from one of your food photos.
            </Text>
          </View>
        ) : (
          <FlatList
            data={history}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            numColumns={GALLERY_COLUMNS}
            columnWrapperStyle={styles.galleryRow}
            scrollEnabled={false}
          />
        )}
      </ScrollView>

      <Modal
        visible={showCreateMenu}
        transparent
        animationType="none"
        onRequestClose={() => setShowCreateMenu(false)}
      >
        <TouchableOpacity
          style={styles.menuOverlay}
          activeOpacity={1}
          onPress={() => setShowCreateMenu(false)}
        >
          <Animated.View
            style={[
              styles.menuContainer,
              {
                opacity: menuAnim,
                transform: [
                  {
                    translateY: menuAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-8, 0],
                    }),
                  },
                  {
                    scale: menuAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.96, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => handleCreateOption('link')}
            >
              <Ionicons name="link-outline" size={20} color="#111827" />
              <Text style={styles.menuText}>Paste a link</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => handleCreateOption('photo')}
            >
              <Ionicons name="camera-outline" size={20} color="#111827" />
              <Text style={styles.menuText}>Take a photo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => handleCreateOption('upload')}
            >
              <Ionicons name="images-outline" size={20} color="#111827" />
              <Text style={styles.menuText}>Upload photo or video</Text>
            </TouchableOpacity>
          </Animated.View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
  },
  mutedText: {
    fontSize: 13,
    color: '#6B7280',
  },
  statusText: {
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 6,
  },
  errorText: {
    fontSize: 13,
    color: '#DC2626',
    marginBottom: 6,
  },
  plusButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 12,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },
  galleryRow: {
    justifyContent: 'flex-start',
    marginBottom: 8,
  },
  galleryItem: {
    width: GALLERY_ITEM_WIDTH,
    marginRight: GALLERY_GUTTER,
    marginBottom: 8,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  galleryImage: {
    width: '100%',
    aspectRatio: 1,
  },
  galleryPlaceholder: {
    width: '100%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5E7EB',
  },
  galleryLabelContainer: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  galleryTitle: {
    fontSize: 10,
    fontWeight: '600',
    color: '#111827',
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 70,
    paddingRight: 20,
  },
  menuContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  menuText: {
    marginLeft: 10,
    fontSize: 15,
    color: '#111827',
  },
});

export default RecipeFromPhotoScreen;

