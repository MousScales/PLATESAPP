import WidgetKit
import SwiftUI
import UIKit

struct MacroProvider: TimelineProvider {
    func placeholder(in context: Context) -> MacroEntry {
        MacroEntry(
            date: Date(),
            calories: 100,
            caloriesGoal: 2500,
            caloriesLeft: 2400,
            protein: 29,
            proteinGoal: 150,
            proteinLeft: 171,
            carbs: 22,
            carbsGoal: 300,
            carbsLeft: 278,
            fat: 14,
            fatGoal: 80,
            fatLeft: 66
        )
    }

    func getSnapshot(in context: Context, completion: @escaping (MacroEntry) -> ()) {
        let entry = loadMacroData()
        completion(entry)
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<MacroEntry>) -> ()) {
        let entry = loadMacroData()
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 5, to: Date())!
        let timeline = Timeline(entries: [entry], policy: .after(nextUpdate))
        completion(timeline)
    }
    
    private func loadMacroData() -> MacroEntry {
        guard let sharedDefaults = UserDefaults(suiteName: "group.com.digaifounder.plates") else {
            return MacroEntry(
                date: Date(),
                calories: 0,
                caloriesGoal: 2500,
                caloriesLeft: 2500,
                protein: 0,
                proteinGoal: 150,
                proteinLeft: 150,
                carbs: 0,
                carbsGoal: 300,
                carbsLeft: 300,
                fat: 0,
                fatGoal: 80,
                fatLeft: 80
            )
        }
        
        // Helper to read values that might be stored as Int or Double
        func readDouble(key: String, defaultValue: Double = 0) -> Double {
            guard sharedDefaults.object(forKey: key) != nil else {
                return defaultValue
            }
            
            if let value = sharedDefaults.object(forKey: key) {
                if let intValue = value as? Int {
                    return Double(intValue)
                } else if let doubleValue = value as? Double {
                    return Double(doubleValue)
                }
            }
            return sharedDefaults.double(forKey: key)
        }
        
        // Read consumed values
        let calories = readDouble(key: "todayCalories")
        let protein = readDouble(key: "todayProtein")
        let carbs = readDouble(key: "todayCarbs")
        let fat = readDouble(key: "todayFat")
        
        // Read goals
        let caloriesGoal = readDouble(key: "caloriesGoal", defaultValue: 2500)
        let proteinGoal = readDouble(key: "proteinGoal", defaultValue: 150)
        let carbsGoal = readDouble(key: "carbsGoal", defaultValue: 300)
        let fatGoal = readDouble(key: "fatGoal", defaultValue: 80)
        
        // Calculate "left" values using the same logic as home screen widget
        // Always calculate: goal - consumed (same as home screen)
        let caloriesLeft = caloriesGoal - calories
        let proteinLeft = proteinGoal - protein
        let carbsLeft = carbsGoal - carbs
        let fatLeft = fatGoal - fat
        
        return MacroEntry(
            date: Date(),
            calories: calories,
            caloriesGoal: caloriesGoal > 0 ? caloriesGoal : 2500,
            caloriesLeft: caloriesLeft,
            protein: protein,
            proteinGoal: proteinGoal > 0 ? proteinGoal : 150,
            proteinLeft: proteinLeft,
            carbs: carbs,
            carbsGoal: carbsGoal > 0 ? carbsGoal : 300,
            carbsLeft: carbsLeft,
            fat: fat,
            fatGoal: fatGoal > 0 ? fatGoal : 80,
            fatLeft: fatLeft
        )
    }
}

struct MacroWidgetEntryView: View {
    var entry: MacroProvider.Entry
    @Environment(\.widgetFamily) var family
    
    var caloriesProgress: Double {
        let goal = entry.caloriesGoal > 0 ? entry.caloriesGoal : 2500
        return min(entry.calories / goal, 1.0)
    }
    
    var proteinProgress: Double {
        let goal = entry.proteinGoal > 0 ? entry.proteinGoal : 150
        return min(entry.protein / goal, 1.0)
    }
    
    var carbsProgress: Double {
        let goal = entry.carbsGoal > 0 ? entry.carbsGoal : 300
        return min(entry.carbs / goal, 1.0)
    }
    
    var fatProgress: Double {
        let goal = entry.fatGoal > 0 ? entry.fatGoal : 80
        return min(entry.fat / goal, 1.0)
    }
    
    var isCaloriesExcess: Bool {
        return entry.caloriesLeft < 0
    }
    
    var body: some View {
        ZStack {
            // Transparent background
            Color.clear
                .ignoresSafeArea()
            
            HStack(spacing: 10) {
                // Left: Circular progress with calories
                VStack {
                    ZStack {
                        // Background circle
                        Circle()
                            .stroke(Color(red: 0.2, green: 0.2, blue: 0.2), lineWidth: 5)
                            .frame(width: 85, height: 85)
                        
                        // Progress circle
                        Circle()
                            .trim(from: 0, to: min(caloriesProgress, 1.0))
                            .stroke(
                                isCaloriesExcess ? Color.green : Color.orange,
                                style: StrokeStyle(lineWidth: 5, lineCap: .round)
                            )
                            .frame(width: 85, height: 85)
                            .rotationEffect(.degrees(-90))
                        
                        // Full green circle if excess
                        if caloriesProgress > 1.0 {
                            Circle()
                                .trim(from: 0, to: 1.0)
                                .stroke(Color.green, style: StrokeStyle(lineWidth: 5, lineCap: .round))
                                .frame(width: 85, height: 85)
                                .rotationEffect(.degrees(-90))
                        }
                        
                        // Calories text
                        VStack(spacing: 2) {
                            Text(isCaloriesExcess ? "+\(Int(abs(entry.caloriesLeft)))" : "\(Int(max(0, entry.caloriesLeft)))")
                                .font(.system(size: 20, weight: .bold, design: .rounded))
                                .foregroundColor(.white)
                            
                            Text("Calories left")
                                .font(.system(size: 9, weight: .medium))
                                .foregroundColor(.white.opacity(0.7))
                        }
                    }
                }
                
                Spacer(minLength: 8)
                
                // Middle: Macronutrients (bigger)
                VStack(alignment: .leading, spacing: 10) {
                    // Protein
                    HStack(spacing: 8) {
                        ZStack {
                            // Background circle
                            Circle()
                                .stroke(Color(red: 0.2, green: 0.2, blue: 0.2), lineWidth: 4)
                                .frame(width: 40, height: 40)
                            
                            // Progress circle
                            Circle()
                                .trim(from: 0, to: min(proteinProgress, 1.0))
                                .stroke(
                                    Color(red: 1.0, green: 0.3, blue: 0.3),
                                    style: StrokeStyle(lineWidth: 4, lineCap: .round)
                                )
                                .frame(width: 40, height: 40)
                                .rotationEffect(.degrees(-90))
                            
                            // Icon
                            if UIImage(named: "protein") != nil {
                                Image("protein")
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: 18, height: 18)
                            } else {
                                Image(systemName: "bolt.fill")
                                    .font(.system(size: 12, weight: .bold))
                                    .foregroundColor(Color(red: 1.0, green: 0.3, blue: 0.3))
                            }
                        }
                        
                        VStack(alignment: .leading, spacing: 1) {
                            Text("\(Int(max(0, entry.proteinLeft)))g")
                                .font(.system(size: 14, weight: .bold))
                                .foregroundColor(.white)
                            
                            Text("Protein left")
                                .font(.system(size: 9, weight: .regular))
                                .foregroundColor(.white.opacity(0.7))
                        }
                    }
                    
                    // Carbs
                    HStack(spacing: 8) {
                        ZStack {
                            // Background circle
                            Circle()
                                .stroke(Color(red: 0.2, green: 0.2, blue: 0.2), lineWidth: 4)
                                .frame(width: 40, height: 40)
                            
                            // Progress circle
                            Circle()
                                .trim(from: 0, to: min(carbsProgress, 1.0))
                                .stroke(
                                    Color(red: 1.0, green: 0.84, blue: 0.0),
                                    style: StrokeStyle(lineWidth: 4, lineCap: .round)
                                )
                                .frame(width: 40, height: 40)
                                .rotationEffect(.degrees(-90))
                            
                            // Icon
                            if UIImage(named: "carbs") != nil {
                                Image("carbs")
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: 18, height: 18)
                            } else {
                                Image(systemName: "leaf.fill")
                                    .font(.system(size: 12, weight: .bold))
                                    .foregroundColor(Color(red: 1.0, green: 0.84, blue: 0.0))
                            }
                        }
                        
                        VStack(alignment: .leading, spacing: 1) {
                            Text("\(Int(max(0, entry.carbsLeft)))g")
                                .font(.system(size: 14, weight: .bold))
                                .foregroundColor(.white)
                            
                            Text("Carbs left")
                                .font(.system(size: 9, weight: .regular))
                                .foregroundColor(.white.opacity(0.7))
                        }
                    }
                    
                    // Fats
                    HStack(spacing: 8) {
                        ZStack {
                            // Background circle
                            Circle()
                                .stroke(Color(red: 0.2, green: 0.2, blue: 0.2), lineWidth: 4)
                                .frame(width: 40, height: 40)
                            
                            // Progress circle
                            Circle()
                                .trim(from: 0, to: min(fatProgress, 1.0))
                                .stroke(
                                    Color(red: 0.3, green: 0.6, blue: 1.0),
                                    style: StrokeStyle(lineWidth: 4, lineCap: .round)
                                )
                                .frame(width: 40, height: 40)
                                .rotationEffect(.degrees(-90))
                            
                            // Icon
                            Image(systemName: "drop.fill")
                                .font(.system(size: 12, weight: .bold))
                                .foregroundColor(Color(red: 0.3, green: 0.6, blue: 1.0))
                        }
                        
                        VStack(alignment: .leading, spacing: 1) {
                            Text("\(Int(max(0, entry.fatLeft)))g")
                                .font(.system(size: 14, weight: .bold))
                                .foregroundColor(.white)
                            
                            Text("Fats left")
                                .font(.system(size: 9, weight: .regular))
                                .foregroundColor(.white.opacity(0.7))
                        }
                    }
                }
                
                Spacer(minLength: 4)
                
                // Right: Action buttons
                VStack(spacing: 10) {
                    // Scan Food button
                    Link(destination: URL(string: "plates://scan-food")!) {
                        VStack(spacing: 4) {
                            ZStack {
                                RoundedRectangle(cornerRadius: 10)
                                    .fill(Color(red: 0.15, green: 0.15, blue: 0.15))
                                    .frame(width: 50, height: 50)
                                
                                Image(systemName: "viewfinder")
                                    .font(.system(size: 20, weight: .medium))
                                    .foregroundColor(.white)
                            }
                            
                            Text("Scan Food")
                                .font(.system(size: 8, weight: .medium))
                                .foregroundColor(.white.opacity(0.8))
                        }
                    }
                    
                    // Barcode button
                    Link(destination: URL(string: "plates://barcode-scanner")!) {
                        VStack(spacing: 4) {
                            ZStack {
                                RoundedRectangle(cornerRadius: 10)
                                    .fill(Color(red: 0.15, green: 0.15, blue: 0.15))
                                    .frame(width: 50, height: 50)
                                
                                Image(systemName: "barcode")
                                    .font(.system(size: 18, weight: .medium))
                                    .foregroundColor(.white)
                            }
                            
                            Text("Barcode")
                                .font(.system(size: 8, weight: .medium))
                                .foregroundColor(.white.opacity(0.8))
                        }
                    }
                }
            }
            .padding(12)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

struct PlatesMacroWidget: Widget {
    let kind: String = "PlatesMacroWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: MacroProvider()) { entry in
            MacroWidgetEntryView(entry: entry)
                .containerBackground(.clear, for: .widget)
        }
        .configurationDisplayName("Macros")
        .description("Track your daily calories and macronutrients.")
        .supportedFamilies([.systemMedium])
    }
}
