# Plates Meal Analyzer Integration

This document explains how to use the integrated meal analyzer functionality in the Plates app.

## Features

- **AI-Powered Food Recognition**: Take a photo of your meal and get detailed nutrition analysis
- **Automatic Macro Calculation**: Get calories, protein, carbs, and fat estimates
- **Ingredients Detection**: Automatically identify ingredients in your food
- **Seamless Integration**: Results automatically populate the manual log screen

## Setup Instructions

### 1. Install Python Dependencies

The meal analyzer requires Python 3.7+ and several packages. Run the startup script to automatically install dependencies:

```bash
python3 start_meal_analyzer.py
```

Or manually install:

```bash
pip3 install -r meal_analyzer_requirements.txt
```

### 2. Set Up OpenAI API Key

You need an OpenAI API key to use the meal analysis feature:

1. Get an API key from [OpenAI](https://platform.openai.com/api-keys)
2. Set the environment variable:

```bash
export OPENAI_API_KEY='your-actual-api-key-here'
```

Or create a `.env` file in the project root:

```
OPENAI_API_KEY=your-actual-api-key-here
```

### 3. Start the Backend Server

Run the meal analyzer API server:

```bash
python3 start_meal_analyzer.py
```

The server will start on `http://localhost:5001`

### 4. Start the React Native App

In a separate terminal, start your React Native app:

```bash
npm start
# or
expo start
```

## How to Use

### 1. Open the Food Camera

1. Navigate to the main screen
2. Tap the camera button to open the food scanner
3. Select "Scan Food" mode (first option)

### 2. Take a Photo

1. Point the camera at your meal
2. Make sure the food is well-lit and clearly visible
3. Tap the capture button to take a photo

### 3. Wait for Analysis

1. The app will show a loading indicator
2. The image is sent to the AI for analysis
3. This process typically takes 10-30 seconds

### 4. Review and Edit Results

1. The analysis results will automatically populate the manual log screen
2. You can edit any of the values:
   - Food name
   - Calories
   - Protein, carbs, and fat
   - Ingredients list
   - Serving size

### 5. Save Your Food

1. Review all the information
2. Tap "Save Food" to log it to your daily intake
3. The food will appear in your food log

## Troubleshooting

### API Not Available

If you see "API Unavailable" error:

1. Make sure the Python server is running (`python3 start_meal_analyzer.py`)
2. Check that the server is accessible at `http://localhost:5001`
3. Verify your OpenAI API key is set correctly

### Analysis Fails

If analysis fails:

1. Check your internet connection
2. Verify your OpenAI API key is valid and has credits
3. Try taking a clearer photo with better lighting
4. Use the "Manual Entry" option as a fallback

### Poor Analysis Results

For better results:

1. Take photos in good lighting
2. Make sure the food is clearly visible
3. Avoid blurry or dark photos
4. Try different angles if the first analysis isn't accurate

## API Endpoints

The meal analyzer provides these endpoints:

- `GET /health` - Health check
- `POST /save-temp` - Save uploaded image temporarily
- `POST /run-analysis` - Analyze image with AI
- `POST /cleanup` - Clean up temporary files

## File Structure

```
Plates-master/
├── meal_analyzer_api.py          # Flask API server
├── meal_analyzer_requirements.txt # Python dependencies
├── start_meal_analyzer.py        # Startup script
├── src/
│   ├── services/
│   │   └── mealAnalysisService.js # React Native service
│   └── screens/
│       ├── FoodCameraScreen.js   # Updated camera screen
│       └── ManualLogScreen.js    # Updated log screen
└── MEAL_ANALYZER_README.md       # This file
```

## Development Notes

- The AI analysis uses OpenAI's GPT-4 Vision model
- Images are temporarily stored on the server during analysis
- All temporary files are automatically cleaned up
- The service gracefully handles API failures with fallback options

## Cost Considerations

- Each analysis uses OpenAI API credits
- Typical cost: $0.01-0.05 per analysis
- Consider implementing usage limits for production

## Future Enhancements

- Batch processing for multiple foods
- Offline analysis capabilities
- Custom nutrition databases
- Portion size estimation
- Allergen detection
