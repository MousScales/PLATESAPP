import React, { createContext, useContext, useState, useEffect } from 'react';
import { userDataService } from '../services/userDataService';
import { useFirebase } from './FirebaseContext';

const WeightUnitContext = createContext();

export const useWeightUnit = () => {
  const context = useContext(WeightUnitContext);
  if (!context) {
    throw new Error('useWeightUnit must be used within a WeightUnitProvider');
  }
  return context;
};

export const WeightUnitProvider = ({ children }) => {
  const { user } = useFirebase();
  const [weightUnit, setWeightUnit] = useState('lbs'); // 'lbs' or 'kg'
  const [isLoading, setIsLoading] = useState(true);

  // Load weight unit preference from Firebase
  useEffect(() => {
    const loadWeightUnit = async () => {
      if (!user?.uid) {
        setIsLoading(false);
        return;
      }

      try {
        const userData = await userDataService.getUserData(user.uid);
        if (userData?.settings?.weightUnit) {
          setWeightUnit(userData.settings.weightUnit);
        }
      } catch (error) {
        console.error('Error loading weight unit preference:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadWeightUnit();
  }, [user?.uid]);

  // Update weight unit preference
  const updateWeightUnit = async (newUnit) => {
    if (!user?.uid) {
      console.error('Cannot update weight unit: user not authenticated');
      return false;
    }

    try {
      const userData = await userDataService.getUserData(user.uid);
      const updatedSettings = {
        ...(userData?.settings || {}),
        weightUnit: newUnit
      };

      const result = await userDataService.updateUserProfile(user.uid, {
        settings: updatedSettings
      });

      if (result.success) {
        setWeightUnit(newUnit);
        console.log('✅ Weight unit updated to:', newUnit);
        return true;
      } else {
        throw new Error(result.error || 'Failed to update weight unit');
      }
    } catch (error) {
      console.error('Error updating weight unit:', error);
      return false;
    }
  };

  // Conversion functions
  const lbsToKg = (lbs) => {
    return lbs * 0.453592;
  };

  const kgToLbs = (kg) => {
    return kg * 2.20462;
  };

  // Convert weight to display unit
  const convertToDisplayUnit = (weight, fromUnit = 'lbs') => {
    if (!weight || isNaN(weight)) return 0;
    
    const weightNum = parseFloat(weight);
    
    // If weight is in lbs and user wants kg, convert
    if (fromUnit === 'lbs' && weightUnit === 'kg') {
      return lbsToKg(weightNum);
    }
    
    // If weight is in kg and user wants lbs, convert
    if (fromUnit === 'kg' && weightUnit === 'lbs') {
      return kgToLbs(weightNum);
    }
    
    // No conversion needed
    return weightNum;
  };

  // Convert weight from display unit to storage unit (always lbs)
  const convertToStorageUnit = (weight) => {
    if (!weight || isNaN(weight)) return 0;
    
    const weightNum = parseFloat(weight);
    
    // If user entered in kg, convert to lbs for storage
    if (weightUnit === 'kg') {
      return kgToLbs(weightNum);
    }
    
    // Already in lbs
    return weightNum;
  };

  // Format weight with unit
  const formatWeight = (weight, fromUnit = 'lbs', decimals = 1) => {
    const converted = convertToDisplayUnit(weight, fromUnit);
    return `${converted.toFixed(decimals)} ${weightUnit}`;
  };

  const value = {
    weightUnit,
    updateWeightUnit,
    isLoading,
    lbsToKg,
    kgToLbs,
    convertToDisplayUnit,
    convertToStorageUnit,
    formatWeight,
  };

  return (
    <WeightUnitContext.Provider value={value}>
      {children}
    </WeightUnitContext.Provider>
  );
};

