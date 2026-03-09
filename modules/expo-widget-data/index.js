// This file exports the native module
// The actual implementation is in ExpoWidgetDataModule.swift
// Expo will automatically register the native module

import { NativeModulesProxy } from 'expo-modules-core';

// Get the native module
const { ExpoWidgetData } = NativeModulesProxy;

export default ExpoWidgetData;

// Export methods directly for convenience
export const setMacroData = ExpoWidgetData?.setMacroData ? ExpoWidgetData.setMacroData.bind(ExpoWidgetData) : null;

export const setWorkoutData = ExpoWidgetData?.setWorkoutData ? ExpoWidgetData.setWorkoutData.bind(ExpoWidgetData) : null;

export const setRoutineData = ExpoWidgetData?.setRoutineData ? ExpoWidgetData.setRoutineData.bind(ExpoWidgetData) : null;

