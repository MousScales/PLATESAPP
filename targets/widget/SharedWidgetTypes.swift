import WidgetKit
import SwiftUI

struct MacroEntry: TimelineEntry {
    let date: Date
    let calories: Double
    let caloriesGoal: Double
    let caloriesLeft: Double
    let protein: Double
    let proteinGoal: Double
    let proteinLeft: Double
    let carbs: Double
    let carbsGoal: Double
    let carbsLeft: Double
    let fat: Double
    let fatGoal: Double
    let fatLeft: Double
}

struct Routine: Codable {
    let id: String
    let name: String
    let exerciseCount: Int
    let duration: Int
    let createdBy: String?
}

