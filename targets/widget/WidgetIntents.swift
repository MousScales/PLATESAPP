import AppIntents
import Foundation

// App Intent for opening Scan Food screen
struct ScanFoodIntent: AppIntent {
    static var title: LocalizedStringResource = "Scan Food"
    static var description = IntentDescription("Open the scan food camera screen")
    
    func perform() async throws -> some IntentResult & OpensIntent {
        // Open the app with deep link to scan food
        guard let url = URL(string: "plates://scan-food") else {
            throw IntentError.invalidURL
        }
        return .result(opensIntent: OpenURLIntent(url))
    }
}

// App Intent for opening Barcode Scanner screen
struct BarcodeScannerIntent: AppIntent {
    static var title: LocalizedStringResource = "Barcode Scanner"
    static var description = IntentDescription("Open the barcode scanner screen")
    
    func perform() async throws -> some IntentResult & OpensIntent {
        // Open the app with deep link to barcode scanner
        guard let url = URL(string: "plates://barcode-scanner") else {
            throw IntentError.invalidURL
        }
        return .result(opensIntent: OpenURLIntent(url))
    }
}

enum IntentError: Error {
    case invalidURL
}

