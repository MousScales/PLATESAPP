import WidgetKit
import SwiftUI

struct WorkoutProvider: TimelineProvider {
    func placeholder(in context: Context) -> WorkoutEntry {
        WorkoutEntry(
            date: Date(),
            workoutsToday: 1,
            totalWorkouts: 45,
            totalHours: 120,
            thisWeekHours: 8.5,
            routines: [
                Routine(id: "1", name: "Push Day", exerciseCount: 5, duration: 60, createdBy: "User"),
                Routine(id: "2", name: "Pull Day", exerciseCount: 6, duration: 70, createdBy: "User"),
                Routine(id: "3", name: "Leg Day", exerciseCount: 7, duration: 80, createdBy: "User")
            ],
            username: "User"
        )
    }

    func getSnapshot(in context: Context, completion: @escaping (WorkoutEntry) -> ()) {
        let entry = loadWorkoutData()
        completion(entry)
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<WorkoutEntry>) -> ()) {
        let entry = loadWorkoutData()
        
        // Refresh more frequently for testing (every 5 minutes)
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 5, to: Date())!
        let timeline = Timeline(entries: [entry], policy: .after(nextUpdate))
        completion(timeline)
    }
    
    private func loadWorkoutData() -> WorkoutEntry {
        guard let sharedDefaults = UserDefaults(suiteName: "group.com.digaifounder.plates") else {
            return WorkoutEntry(
                date: Date(),
                workoutsToday: 0,
                totalWorkouts: 0,
                totalHours: 0,
                thisWeekHours: 0,
                routines: [],
                username: "User"
            )
        }
        
        // Helper to read values that might be stored as Int or Double
        func readInt(key: String, defaultValue: Int = 0) -> Int {
            // Check if key exists first
            if sharedDefaults.object(forKey: key) != nil {
                // Key exists, read the value
                if let value = sharedDefaults.object(forKey: key) {
                    if let intValue = value as? Int {
                        return intValue
                    } else if let doubleValue = value as? Double {
                        return Int(doubleValue)
                    }
                }
                // Fallback to integer(forKey:) if object doesn't work
                let intValue = sharedDefaults.integer(forKey: key)
                return intValue
            }
            // Key doesn't exist, return default
            return defaultValue
        }
        
        func readDouble(key: String, defaultValue: Double = 0) -> Double {
            // Check if key exists first
            if sharedDefaults.object(forKey: key) != nil {
                // Key exists, read the value
                if let value = sharedDefaults.object(forKey: key) {
                    if let intValue = value as? Int {
                        return Double(intValue)
                    } else if let doubleValue = value as? Double {
                        return doubleValue
                    }
                }
                // Fallback to double(forKey:) if object doesn't work
                let doubleValue = sharedDefaults.double(forKey: key)
                return doubleValue
            }
            // Key doesn't exist, return default
            return defaultValue
        }
        
        let workoutsToday = readInt(key: "workoutsToday")
        let totalWorkouts = readInt(key: "totalWorkouts")
        let totalHours = readDouble(key: "totalHours")
        let thisWeekHours = readDouble(key: "thisWeekHours")
        
        // Load username from UserDefaults
        let username = sharedDefaults.string(forKey: "widgetUsername") ?? "User"
        
        // Debug logging
        print("📱 WorkoutWidget: Loaded data - Today: \(workoutsToday), Total: \(totalWorkouts), Hours: \(totalHours), Week: \(thisWeekHours), Username: \(username)")
        
        // Load routines from UserDefaults (stored as JSON data by ExtensionStorage)
        var routines: [Routine] = []
        if let jsonData = sharedDefaults.data(forKey: "topRoutines") {
            do {
                if let routinesArray = try JSONSerialization.jsonObject(with: jsonData) as? [[String: Any]] {
                    routines = routinesArray.compactMap { dict in
                        guard let id = dict["id"] as? String,
                              let name = dict["name"] as? String else {
                            return nil
                        }
                        // Handle exerciseCount and duration - they might be Int or stored as numbers
                        let exerciseCount: Int
                        if let intValue = dict["exerciseCount"] as? Int {
                            exerciseCount = intValue
                        } else if let doubleValue = dict["exerciseCount"] as? Double {
                            exerciseCount = Int(doubleValue)
                        } else {
                            exerciseCount = 0
                        }
                        
                        let duration: Int
                        if let intValue = dict["duration"] as? Int {
                            duration = intValue
                        } else if let doubleValue = dict["duration"] as? Double {
                            duration = Int(doubleValue)
                        } else {
                            duration = 0
                        }
                        
                        let createdBy = dict["createdBy"] as? String ?? username
                        
                        return Routine(
                            id: id,
                            name: name,
                            exerciseCount: exerciseCount,
                            duration: duration,
                            createdBy: createdBy
                        )
                    }
                    print("📱 Widget: Loaded \(routines.count) routines from UserDefaults")
                }
            } catch {
                print("⚠️ Error parsing routines: \(error)")
            }
        } else {
            print("⚠️ Widget: No routines data found in UserDefaults")
        }
        
        return WorkoutEntry(
            date: Date(),
            workoutsToday: workoutsToday,
            totalWorkouts: totalWorkouts,
            totalHours: totalHours,
            thisWeekHours: thisWeekHours,
            routines: routines,
            username: username
        )
    }
}

struct WorkoutEntry: TimelineEntry {
    let date: Date
    let workoutsToday: Int
    let totalWorkouts: Int
    let totalHours: Double
    let thisWeekHours: Double
    let routines: [Routine]
    let username: String
}

struct PlatesWorkoutWidgetEntryView: View {
    var entry: WorkoutProvider.Entry
    @Environment(\.widgetFamily) var family

    var body: some View {
        switch family {
        case .systemSmall:
            SmallWorkoutView(entry: entry)
        case .systemMedium:
            MediumWorkoutView(entry: entry)
        case .systemLarge:
            LargeWorkoutView(entry: entry)
        default:
            SmallWorkoutView(entry: entry)
        }
    }
}

struct SmallWorkoutView: View {
    var entry: WorkoutEntry
    
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            // Empty workout button - smaller for small widget
            Link(destination: URL(string: "plates://start-workout?routineId=empty")!) {
                HStack(spacing: 6) {
                    Image(systemName: "plus")
                        .font(.system(size: 12))
                        .foregroundColor(.white)
                    
                    Text("Empty Workout")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundColor(.white)
                        .lineLimit(1)
                    
                    Spacer()
                }
                .padding(.vertical, 6)
                .padding(.horizontal, 8)
                .background(Color(red: 0.11, green: 0.11, blue: 0.12)) // #1C1C1E
                .cornerRadius(8)
            }
            
            // Show only 1 routine for small widget
            if entry.routines.isEmpty {
                VStack(spacing: 3) {
                    Image(systemName: "fitness")
                        .font(.system(size: 14))
                        .foregroundColor(Color(red: 0.44, green: 0.44, blue: 0.46)) // #6B7280
                    
                    Text("No Routines")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundColor(.white)
                }
                .frame(maxWidth: .infinity)
                .padding(.top, 2)
            } else {
                if let routine = entry.routines.first {
                    Link(destination: URL(string: "plates://start-workout?routineId=\(routine.id)")!) {
                        VStack(spacing: 4) {
                            // Header with routine name
                            VStack(spacing: 1) {
                                Text(routine.name)
                                    .font(.system(size: 11, weight: .bold))
                                    .foregroundColor(.white)
                                    .multilineTextAlignment(.center)
                                    .lineLimit(1)
                                
                                Text("from \(routine.createdBy ?? entry.username)")
                                    .font(.system(size: 8, weight: .medium))
                                    .foregroundColor(Color(red: 0.56, green: 0.56, blue: 0.58)) // #8E8E93
                                    .lineLimit(1)
                            }
                            .frame(maxWidth: .infinity)
                            
                            // Start Routine button - smaller
                            Text("Start")
                                .font(.system(size: 10, weight: .semibold))
                                .foregroundColor(.white)
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 5)
                                .background(Color(red: 0.0, green: 0.48, blue: 1.0)) // #007AFF
                                .cornerRadius(10)
                        }
                        .padding(8)
                        .background(Color(red: 0.11, green: 0.11, blue: 0.12)) // #1C1C1E
                        .cornerRadius(8)
                    }
                }
            }
        }
        .padding(6)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct MediumWorkoutView: View {
    var entry: WorkoutEntry
    
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Workout Stats")
                .font(.system(size: 18, weight: .bold))
                .foregroundColor(.white)
            
            HStack(spacing: 10) {
                WorkoutStatCard(
                    icon: "figure.strengthtraining.traditional",
                    value: "\(entry.workoutsToday)",
                    label: "Today"
                )
                
                WorkoutStatCard(
                    icon: "number",
                    value: "\(entry.totalWorkouts)",
                    label: "Total"
                )
            }
            
            HStack(spacing: 10) {
                WorkoutStatCard(
                    icon: "clock.fill",
                    value: String(format: "%.1f", entry.thisWeekHours),
                    label: "This Week"
                )
                
                WorkoutStatCard(
                    icon: "clock.arrow.circlepath",
                    value: String(format: "%.0f", entry.totalHours),
                    label: "Total Hours"
                )
            }
        }
        .padding(10)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct LargeWorkoutView: View {
    var entry: WorkoutEntry
    
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            // Empty workout button - optimized for large widget
            Link(destination: URL(string: "plates://start-workout?routineId=empty")!) {
                HStack(spacing: 10) {
                    Image(systemName: "plus")
                        .font(.system(size: 18))
                        .foregroundColor(.white)
                    
                    Text("Start Empty Workout")
                        .font(.system(size: 15, weight: .semibold))
                        .foregroundColor(.white)
                    
                    Spacer()
                }
                .padding(.vertical, 12)
                .padding(.horizontal, 14)
                .background(Color(red: 0.11, green: 0.11, blue: 0.12)) // #1C1C1E
                .cornerRadius(12)
            }
            
            // Show only 3 routines for large widget
            VStack(alignment: .leading, spacing: 8) {
                if entry.routines.isEmpty {
                    VStack(spacing: 5) {
                        Image(systemName: "fitness")
                            .font(.system(size: 24))
                            .foregroundColor(Color(red: 0.44, green: 0.44, blue: 0.46)) // #6B7280
                        
                        Text("No Routines Yet")
                            .font(.system(size: 14, weight: .semibold))
                            .foregroundColor(.white)
                        
                        Text("Create your first workout routine")
                            .font(.system(size: 11))
                            .foregroundColor(Color(red: 0.56, green: 0.56, blue: 0.58)) // #8E8E93
                            .multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.top, 10)
                } else {
                    ForEach(Array(entry.routines.prefix(3).enumerated()), id: \.element.id) { index, routine in
                        Link(destination: URL(string: "plates://start-workout?routineId=\(routine.id)")!) {
                            VStack(spacing: 8) {
                                // Header with routine name
                                VStack(spacing: 2) {
                                    Text(routine.name)
                                        .font(.system(size: 16, weight: .bold))
                                        .foregroundColor(.white)
                                        .multilineTextAlignment(.center)
                                        .lineLimit(2)
                                    
                                    Text("from \(routine.createdBy ?? entry.username)")
                                        .font(.system(size: 11, weight: .medium))
                                        .foregroundColor(Color(red: 0.56, green: 0.56, blue: 0.58)) // #8E8E93
                                }
                                .frame(maxWidth: .infinity)
                                
                                // Start Routine button - smaller
                                Text("Start Routine")
                                    .font(.system(size: 13, weight: .semibold))
                                    .foregroundColor(.white)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 8)
                                    .background(Color(red: 0.0, green: 0.48, blue: 1.0)) // #007AFF
                                    .cornerRadius(16)
                            }
                            .padding(12)
                            .background(Color(red: 0.11, green: 0.11, blue: 0.12)) // #1C1C1E
                            .cornerRadius(10)
                        }
                    }
                }
            }
        }
        .padding(10)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct StatRow: View {
    let icon: String
    let value: String
    let label: String
    
    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: icon)
                .foregroundColor(.orange)
                .font(.caption)
            
            VStack(alignment: .leading, spacing: 2) {
                Text(value)
                    .font(.subheadline)
                    .fontWeight(.bold)
                    .foregroundColor(.white)
                Text(label)
                    .font(.caption2)
                    .foregroundColor(.gray)
            }
        }
    }
}

struct WorkoutStatCard: View {
    let icon: String
    let value: String
    let label: String
    
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Image(systemName: icon)
                .foregroundColor(.orange)
                .font(.system(size: 16))
            
            Text(value)
                .font(.system(size: 18, weight: .bold))
                .foregroundColor(.white)
                .lineLimit(1)
            
            Text(label)
                .font(.system(size: 10))
                .foregroundColor(.white.opacity(0.7))
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(8)
        .background(Color.white.opacity(0.05))
        .cornerRadius(8)
    }
}

struct DetailedWorkoutRow: View {
    let icon: String
    let value: String
    let label: String
    
    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: icon)
                .foregroundColor(.orange)
                .font(.title3)
                .frame(width: 30)
            
            VStack(alignment: .leading, spacing: 4) {
                Text(label)
                    .font(.subheadline)
                    .foregroundColor(.gray)
                Text(value)
                    .font(.headline)
                    .fontWeight(.bold)
                    .foregroundColor(.white)
            }
            
            Spacer()
        }
        .padding(12)
        .background(Color.gray.opacity(0.1))
        .cornerRadius(10)
    }
}

struct PlatesWorkoutWidget: Widget {
    let kind: String = "PlatesWorkoutWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: WorkoutProvider()) { entry in
            PlatesWorkoutWidgetEntryView(entry: entry)
                .containerBackground(.clear, for: .widget)
        }
        .configurationDisplayName("Workouts")
        .description("Track your workout statistics.")
        .supportedFamilies([.systemSmall, .systemLarge])
    }
}

#Preview(as: .systemSmall) {
    PlatesWorkoutWidget()
} timeline: {
    WorkoutEntry(
        date: Date(),
        workoutsToday: 1,
        totalWorkouts: 45,
        totalHours: 120,
        thisWeekHours: 8.5,
        routines: [
            Routine(id: "1", name: "Push Day", exerciseCount: 5, duration: 60, createdBy: "User"),
            Routine(id: "2", name: "Pull Day", exerciseCount: 6, duration: 70, createdBy: "User"),
            Routine(id: "3", name: "Leg Day", exerciseCount: 7, duration: 80, createdBy: "User")
        ],
        username: "User"
    )
}

