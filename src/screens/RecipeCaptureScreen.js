import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute } from '@react-navigation/native';

const RecipeCaptureScreen = ({ navigation }) => {
  const route = useRoute();
  const { imageUri, recipe: initialRecipe } = route.params || {};
  const [recipe] = useState(initialRecipe || null);
  const [servings, setServings] = useState(4);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {imageUri && (
          <View style={styles.heroImageWrapper}>
            <Image source={{ uri: imageUri }} style={styles.heroImage} />
          </View>
        )}

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={22} color="#111827" />
        </TouchableOpacity>

        <View style={styles.sheet}>
          <View style={styles.handle} />

          {recipe && (
            <View style={styles.recipeCard}>
              <Text style={styles.recipeTitle}>{recipe.dish_name}</Text>
              {!!recipe.description && (
                <Text style={styles.recipeDescription}>{recipe.description}</Text>
              )}

              <View style={styles.servingsBar}>
                <View>
                  <Text style={styles.servingsLabel}>INGREDIENTS</Text>
                </View>
                <View style={styles.servingsControls}>
                  <TouchableOpacity
                    style={styles.servingsPillButton}
                    onPress={() => setServings((prev) => Math.max(1, prev - 1))}
                  >
                    <Text style={styles.servingsPillText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.servingsCount}>{servings}</Text>
                  <TouchableOpacity
                    style={styles.servingsPillButton}
                    onPress={() => setServings((prev) => Math.min(99, prev + 1))}
                  >
                    <Text style={styles.servingsPillText}>+</Text>
                  </TouchableOpacity>
                  <Text style={styles.servingsSuffix}>servings</Text>
                  <TouchableOpacity style={styles.convertButton}>
                    <Text style={styles.convertButtonText}>Convert</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Ingredients</Text>
                {recipe.ingredients && recipe.ingredients.length > 0 ? (
                  recipe.ingredients.map((item, idx) => (
                    <Text key={`${item}-${idx}`} style={styles.bulletText}>
                      • {item}
                    </Text>
                  ))
                ) : (
                  <Text style={styles.mutedText}>No ingredients returned.</Text>
                )}
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Method</Text>
                {recipe.steps && recipe.steps.length > 0 ? (
                  recipe.steps.map((step, idx) => (
                    <Text key={`${idx}-${step}`} style={styles.stepText}>
                      {idx + 1}. {step}
                    </Text>
                  ))
                ) : (
                  <Text style={styles.mutedText}>No steps returned.</Text>
                )}
              </View>

              <View style={styles.sectionRow}>
                <View style={styles.macroBlock}>
                  <Text style={styles.macroLabel}>Calories</Text>
                  <Text style={styles.macroValue}>
                    {recipe.macros_per_serving?.calories ?? 0}
                  </Text>
                </View>
                <View style={styles.macroBlock}>
                  <Text style={styles.macroLabel}>Protein</Text>
                  <Text style={styles.macroValue}>
                    {recipe.macros_per_serving?.protein ?? 0} g
                  </Text>
                </View>
                <View style={styles.macroBlock}>
                  <Text style={styles.macroLabel}>Carbs</Text>
                  <Text style={styles.macroValue}>
                    {recipe.macros_per_serving?.carbs ?? 0} g
                  </Text>
                </View>
                <View style={styles.macroBlock}>
                  <Text style={styles.macroLabel}>Fat</Text>
                  <Text style={styles.macroValue}>
                    {recipe.macros_per_serving?.fat ?? 0} g
                  </Text>
                </View>
              </View>

              {!!recipe.notes && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Notes</Text>
                  <Text style={styles.notesText}>{recipe.notes}</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  backButton: {
    position: 'absolute',
    top: 40,
    left: 20,
    zIndex: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginHorizontal: 4,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
  },
  actionText: {
    marginLeft: 6,
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
  },
  heroImageWrapper: {
    width: '100%',
    height: 320,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  sheet: {
    marginTop: -32,
    paddingTop: 16,
    paddingHorizontal: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderColor: '#E5E7EB',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    marginBottom: 16,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  loadingText: {
    color: '#4B5563',
    fontSize: 14,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    marginBottom: 12,
  },
  recipeCard: {
    marginTop: 8,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  recipeTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  recipeDescription: {
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 16,
  },
  servingsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  servingsLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: '#6B7280',
  },
  servingsControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  servingsPillButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  servingsPillText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  servingsCount: {
    marginHorizontal: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  servingsSuffix: {
    marginRight: 8,
    fontSize: 12,
    color: '#6B7280',
  },
  convertButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F97316',
  },
  convertButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  bulletText: {
    fontSize: 13,
    color: '#374151',
    marginBottom: 2,
  },
  stepText: {
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 4,
  },
  mutedText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  macroBlock: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  macroLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2,
  },
  macroValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  notesText: {
    fontSize: 13,
    color: '#4B5563',
  },
});

export default RecipeCaptureScreen;

