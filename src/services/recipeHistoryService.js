import AsyncStorage from '@react-native-async-storage/async-storage';

const MAX_SAVED_RECIPES = 50;

const getStorageKey = (userId) =>
  userId ? `recipeHistory_${userId}` : 'recipeHistory_guest';

const recipeHistoryService = {
  async getRecipes(userId) {
    try {
      const key = getStorageKey(userId);
      const raw = await AsyncStorage.getItem(key);
      if (!raw) return [];

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      return parsed.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch (error) {
      console.error('Failed to load recipe history:', error);
      return [];
    }
  },

  async addRecipe(userId, entry) {
    try {
      const key = getStorageKey(userId);
      const existing = await this.getRecipes(userId);

      const withId = entry.id
        ? entry
        : { ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` };

      const updated = [withId, ...existing].slice(0, MAX_SAVED_RECIPES);

      await AsyncStorage.setItem(key, JSON.stringify(updated));
      return withId;
    } catch (error) {
      console.error('Failed to save recipe to history:', error);
      return null;
    }
  },
};

export default recipeHistoryService;

