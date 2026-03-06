#!/usr/bin/env python3
"""
Plates Meal Analyzer API
Backend API to handle OpenAI requests for meal analysis
"""

import os
import base64
import json
import requests
import subprocess
import tempfile
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# OpenAI API configuration
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
OPENAI_API_URL = "https://api.openai.com/v1/chat/completions"

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({"status": "healthy", "service": "Plates Meal Analyzer API"})

@app.route('/save-temp', methods=['POST'])
def save_temp_file():
    """Save uploaded file temporarily"""
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        temp_path = request.form.get('path', f'/tmp/meal_{os.getpid()}.jpg')
        
        # Save file to temporary location
        file.save(temp_path)
        print(f"💾 Saved temporary file: {temp_path}")
        
        return jsonify({"success": True, "path": temp_path})
        
    except Exception as e:
        print(f"❌ Error saving temp file: {str(e)}")
        return jsonify({"error": f"Failed to save file: {str(e)}"}), 500

@app.route('/run-analysis', methods=['POST'])
def run_analysis():
    """Run the Python analysis script"""
    try:
        data = request.get_json()
        image_path = data.get('imagePath')
        
        if not image_path or not os.path.exists(image_path):
            return jsonify({"error": "Invalid image path"}), 400
        
        print(f"🍽️ Running analysis for: {image_path}")
        
        # Create a modified version of the simple_test.py script
        script_content = f'''#!/usr/bin/env python3
import base64
import requests
import sys
import os

# Your OpenAI API key
API_KEY = os.getenv('OPENAI_API_KEY')

def analyze_meal_image(image_path):
    """Analyze a meal image using OpenAI Vision API"""
    print(f"🍽️ Analyzing image: {{image_path}}")
    
    # Read and encode image
    with open(image_path, 'rb') as image_file:
        image_data = image_file.read()
        image_base64 = base64.b64encode(image_data).decode('utf-8')
        print(f"✅ Image loaded: {{len(image_data)}} bytes")
    
    # Prepare OpenAI API request
    headers = {{
        'Authorization': f'Bearer {{API_KEY}}',
        'Content-Type': 'application/json'
    }}
    
    payload = {{
        "model": "gpt-4o",
        "messages": [
            {{
                "role": "user",
                "content": [
                    {{
                        "type": "text",
                        "text": "Analyze this meal image and provide detailed nutrition information in JSON format. Include: 1) Total estimated calories, 2) Main ingredients/foods visible, 3) Macronutrient breakdown (carbs, protein, fat), 4) Any notable vitamins/minerals, 5) Health tips or recommendations. Format the response as JSON with these fields: calories, protein, carbs, fat, ingredients (array), vitamins, health_tips, food_name. Be specific about portion sizes and provide realistic estimates."
                    }},
                    {{
                        "type": "image_url",
                        "image_url": {{
                            "url": f"data:image/jpeg;base64,{{image_base64}}"
                        }}
                    }}
                ]
            }}
        ],
        "max_tokens": 1500,
        "temperature": 0.7
    }}
    
    # Make request
    print("🍽️ Sending to OpenAI...")
    response = requests.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload)
    
    print(f"📥 Status: {{response.status_code}}")
    
    if response.status_code == 200:
        result = response.json()
        analysis = result['choices'][0]['message']['content']
        print("✅ Analysis completed successfully!")
        return analysis
    else:
        print(f"❌ Error: {{response.status_code}}")
        print(response.text)
        return None

if __name__ == "__main__":
    result = analyze_meal_image("{image_path}")
    if result:
        print("ANALYSIS_RESULT_START")
        print(result)
        print("ANALYSIS_RESULT_END")
    else:
        print("ANALYSIS_ERROR")
'''
        
        # Write script to temporary file
        script_path = f'/tmp/meal_analysis_{os.getpid()}.py'
        with open(script_path, 'w') as f:
            f.write(script_content)
        
        # Run the script
        print(f"🚀 Running analysis script: {script_path}")
        result = subprocess.run(['python3', script_path], 
                              capture_output=True, text=True, timeout=60)
        
        # Clean up script
        os.remove(script_path)
        
        if result.returncode != 0:
            print(f"❌ Script failed: {result.stderr}")
            return jsonify({"error": f"Analysis failed: {result.stderr}"}), 500
        
        # Parse the output
        output = result.stdout
        if "ANALYSIS_ERROR" in output:
            return jsonify({"error": "Analysis failed"}), 500
        
        # Extract analysis result
        start_marker = "ANALYSIS_RESULT_START"
        end_marker = "ANALYSIS_RESULT_END"
        
        start_idx = output.find(start_marker)
        end_idx = output.find(end_marker)
        
        if start_idx == -1 or end_idx == -1:
            return jsonify({"error": "Could not parse analysis result"}), 500
        
        analysis = output[start_idx + len(start_marker):end_idx].strip()
        
        return jsonify({
            "success": True,
            "analysis": analysis
        })
        
    except subprocess.TimeoutExpired:
        return jsonify({"error": "Analysis timed out"}), 408
    except Exception as e:
        print(f"❌ Error running analysis: {str(e)}")
        return jsonify({"error": f"Analysis failed: {str(e)}"}), 500

@app.route('/cleanup', methods=['POST'])
def cleanup_temp_file():
    """Clean up temporary file"""
    try:
        data = request.get_json()
        temp_path = data.get('path')
        
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)
            print(f"🗑️ Cleaned up: {temp_path}")
        
        return jsonify({"success": True})
        
    except Exception as e:
        print(f"⚠️ Cleanup warning: {str(e)}")
        return jsonify({"success": True})  # Don't fail on cleanup errors

@app.errorhandler(413)
def too_large(e):
    return jsonify({"error": "File too large. Please upload an image smaller than 10MB."}), 413

if __name__ == '__main__':
    print("🚀 Starting Plates Meal Analyzer API...")
    print("📡 API will be available at: http://localhost:5001")
    print("🔍 Health check: http://localhost:5001/health")
    print("🍽️ Analyze endpoint: http://localhost:5001/analyze")
    app.run(debug=True, host='0.0.0.0', port=5001)
