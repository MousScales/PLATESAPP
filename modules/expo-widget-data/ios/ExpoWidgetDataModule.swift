import ExpoModulesCore
import Foundation
import WidgetKit

public class ExpoWidgetDataModule: Module {
    private let appGroupId = "group.com.digaifounder.plates"
    
    public func definition() -> ModuleDefinition {
        Name("ExpoWidgetData")
        
        Function("setMacroData") { (data: [String: Any]) -> Void in
            guard let sharedDefaults = UserDefaults(suiteName: self.appGroupId) else {
                print("⚠️ Failed to access UserDefaults with app group: \(self.appGroupId)")
                return
            }
            
            if let calories = data["todayCalories"] as? Double {
                sharedDefaults.set(calories, forKey: "todayCalories")
            }
            if let protein = data["todayProtein"] as? Double {
                sharedDefaults.set(protein, forKey: "todayProtein")
            }
            if let carbs = data["todayCarbs"] as? Double {
                sharedDefaults.set(carbs, forKey: "todayCarbs")
            }
            if let fat = data["todayFat"] as? Double {
                sharedDefaults.set(fat, forKey: "todayFat")
            }
            if let caloriesGoal = data["caloriesGoal"] as? Double {
                sharedDefaults.set(caloriesGoal, forKey: "caloriesGoal")
            }
            if let proteinGoal = data["proteinGoal"] as? Double {
                sharedDefaults.set(proteinGoal, forKey: "proteinGoal")
            }
            if let carbsGoal = data["carbsGoal"] as? Double {
                sharedDefaults.set(carbsGoal, forKey: "carbsGoal")
            }
            if let fatGoal = data["fatGoal"] as? Double {
                sharedDefaults.set(fatGoal, forKey: "fatGoal")
            }
            
            sharedDefaults.synchronize()
            
            // Reload macro widget timeline
            if #available(iOS 14.0, *) {
                WidgetCenter.shared.reloadTimelines(ofKind: "PlatesMacroWidget")
                print("✅ Reloaded PlatesMacroWidget timeline")
            }
        }
        
        Function("setWorkoutData") { (data: [String: Any]) -> Void in
            guard let sharedDefaults = UserDefaults(suiteName: self.appGroupId) else {
                print("⚠️ Failed to access UserDefaults with app group: \(self.appGroupId)")
                return
            }
            
            if let workoutsToday = data["workoutsToday"] as? Int {
                sharedDefaults.set(workoutsToday, forKey: "workoutsToday")
            }
            if let totalWorkouts = data["totalWorkouts"] as? Int {
                sharedDefaults.set(totalWorkouts, forKey: "totalWorkouts")
            }
            if let totalHours = data["totalHours"] as? Double {
                sharedDefaults.set(totalHours, forKey: "totalHours")
            }
            if let thisWeekHours = data["thisWeekHours"] as? Double {
                sharedDefaults.set(thisWeekHours, forKey: "thisWeekHours")
            }
            
            sharedDefaults.synchronize()
            
            // Reload widget timeline
            if #available(iOS 14.0, *) {
                WidgetCenter.shared.reloadTimelines(ofKind: "PlatesWorkoutWidget")
                print("✅ Reloaded PlatesWorkoutWidget timeline")
            }
        }
        
        Function("setRoutineData") { (routines: [[String: Any]]) -> Void in
            guard let sharedDefaults = UserDefaults(suiteName: self.appGroupId) else {
                print("⚠️ Failed to access UserDefaults with app group: \(self.appGroupId)")
                return
            }
            
            // Store routines as JSON array
            do {
                let jsonData = try JSONSerialization.data(withJSONObject: routines, options: [])
                if let jsonString = String(data: jsonData, encoding: .utf8) {
                    sharedDefaults.set(jsonString, forKey: "topRoutines")
                    print("✅ Stored \(routines.count) routines in UserDefaults")
                }
            } catch {
                print("⚠️ Error serializing routines: \(error)")
            }
            
            sharedDefaults.synchronize()
            
            // Reload widget timeline
            if #available(iOS 14.0, *) {
                WidgetCenter.shared.reloadTimelines(ofKind: "PlatesWorkoutWidget")
                print("✅ Reloaded PlatesWorkoutWidget timeline")
            }
        }
    }
}

