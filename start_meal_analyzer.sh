#!/bin/bash

# Plates Meal Analyzer Startup Script
# This script starts both the backend API and provides instructions for the React Native app

echo "🍽️ Plates Meal Analyzer Startup"
echo "================================"

# Check if Python 3 is available
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed or not in PATH"
    echo "Please install Python 3.7 or higher"
    exit 1
fi

# Check if Node.js is available
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed or not in PATH"
    echo "Please install Node.js to run the React Native app"
    exit 1
fi

# Check if OpenAI API key is set
if [ -z "$OPENAI_API_KEY" ]; then
    echo "⚠️  OpenAI API key not set"
    echo "Please set your OpenAI API key:"
    echo "export OPENAI_API_KEY='your-actual-api-key-here'"
    echo ""
    echo "Or create a .env file with:"
    echo "OPENAI_API_KEY=your-actual-api-key-here"
    echo ""
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

echo "✅ Prerequisites check passed"
echo ""

# Start the Python backend
echo "🚀 Starting Meal Analyzer API..."
echo "Backend will run on: http://localhost:5001"
echo "Press Ctrl+C to stop the backend"
echo ""

# Run the Python startup script
python3 start_meal_analyzer.py
