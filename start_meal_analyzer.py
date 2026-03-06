#!/usr/bin/env python3
"""
Startup script for Plates Meal Analyzer API
This script checks for dependencies and starts the API server
"""

import os
import sys
import subprocess
import importlib.util

def check_python_version():
    """Check if Python version is compatible"""
    if sys.version_info < (3, 7):
        print("❌ Python 3.7 or higher is required")
        print(f"Current version: {sys.version}")
        return False
    print(f"✅ Python version: {sys.version.split()[0]}")
    return True

def check_dependencies():
    """Check if required packages are installed"""
    required_packages = [
        'flask',
        'flask_cors',
        'requests'
    ]
    
    missing_packages = []
    
    for package in required_packages:
        try:
            if package == 'flask_cors':
                import flask_cors
            else:
                importlib.import_module(package)
            print(f"✅ {package} is installed")
        except ImportError:
            missing_packages.append(package)
            print(f"❌ {package} is not installed")
    
    if missing_packages:
        print(f"\n📦 Installing missing packages: {', '.join(missing_packages)}")
        try:
            subprocess.check_call([
                sys.executable, '-m', 'pip', 'install', 
                '-r', 'meal_analyzer_requirements.txt'
            ])
            print("✅ All packages installed successfully")
        except subprocess.CalledProcessError as e:
            print(f"❌ Failed to install packages: {e}")
            return False
    
    return True

def check_openai_key():
    """Check if OpenAI API key is set"""
    api_key = os.getenv('OPENAI_API_KEY')
    if not api_key or api_key == 'your-openai-api-key-here':
        print("⚠️  OpenAI API key not set")
        print("Please set your OpenAI API key:")
        print("export OPENAI_API_KEY='your-actual-api-key-here'")
        print("\nOr create a .env file with:")
        print("OPENAI_API_KEY=your-actual-api-key-here")
        return False
    
    print("✅ OpenAI API key is set")
    return True

def start_server():
    """Start the Flask server"""
    print("\n🚀 Starting Plates Meal Analyzer API...")
    print("📡 Server will be available at: http://localhost:5001")
    print("🔍 Health check: http://localhost:5001/health")
    print("🍽️ Press Ctrl+C to stop the server\n")
    
    try:
        # Import and run the Flask app
        from meal_analyzer_api import app
        app.run(debug=True, host='0.0.0.0', port=5001)
    except KeyboardInterrupt:
        print("\n👋 Server stopped by user")
    except Exception as e:
        print(f"❌ Error starting server: {e}")
        return False
    
    return True

def main():
    """Main function"""
    print("🍽️ Plates Meal Analyzer API Startup")
    print("=" * 40)
    
    # Check Python version
    if not check_python_version():
        sys.exit(1)
    
    # Check dependencies
    if not check_dependencies():
        print("\n❌ Dependency check failed")
        sys.exit(1)
    
    # Check OpenAI key
    if not check_openai_key():
        print("\n⚠️  Warning: OpenAI API key not configured")
        print("The server will start but analysis will fail without a valid API key")
        response = input("\nContinue anyway? (y/N): ")
        if response.lower() != 'y':
            sys.exit(1)
    
    # Start server
    if not start_server():
        sys.exit(1)

if __name__ == '__main__':
    main()
