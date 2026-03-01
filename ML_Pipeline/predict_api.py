from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import joblib
import pandas as pd
import numpy as np

app = FastAPI(title="Construction ML Predictor", version="1.0")

# 1. Load trained models and scalers on startup
print("Loading ML models and scalers...")
try:
    model = joblib.load("best_model.pkl")
    scaler_X = joblib.load("scaler_X.pkl")
    scaler_y = joblib.load("scaler_y.pkl")
    print("✅ Models loaded successfully!")
except Exception as e:
    print(f"❌ Error loading models: {e}")
    # In a real app we'd exit here if models are totally missing,
    # but for development we'll let the server start and fail on predict.

# 2. Define expected JSON request body structure
class PredictionRequest(BaseModel):
    floors: int
    builtUpArea: float
    rainfall: float
    humidity: float
    windSpeed: float
    temperature: float
    clayPercent: float
    sandPercent: float
    siltPercent: float
    bulkDensity: float
    soilMoisture: float
    soilPH: float
    slope: int
    floodProne: int
    currentFoundation: float
    currentColumn: float

# 3. Create prediction endpoint
@app.post("/predict")
async def predict_ideal_structure(data: PredictionRequest):
    try:
        # Step A: Format input into a DataFrame matching training structure exactly
        input_data = pd.DataFrame([{
            "floors": data.floors,
            "builtUpArea": data.builtUpArea,
            "rainfall": data.rainfall,
            "humidity": data.humidity,
            "windSpeed": data.windSpeed,
            "temperature": data.temperature,
            "clayPercent": data.clayPercent,
            "sandPercent": data.sandPercent,
            "siltPercent": data.siltPercent,
            "bulkDensity": data.bulkDensity,
            "soilMoisture": data.soilMoisture,
            "soilPH": data.soilPH,
            "slope": data.slope,
            "floodProne": data.floodProne,
            "currentFoundation": data.currentFoundation,
            "currentColumn": data.currentColumn
        }])

        # Step B: Scale inputs using the fitted StandardScaler
        input_scaled = scaler_X.transform(input_data)

        # Step C: Make prediction
        prediction_scaled = model.predict(input_scaled)

        # Step D: Inverse scale the output to get real-world values
        prediction = scaler_y.inverse_transform(prediction_scaled)[0]

        # Extract values (Order: idealFoundation, idealColumn, riskScore)
        ideal_foundation = round(float(prediction[0]), 2)
        ideal_column = round(float(prediction[1]), 2)
        
        # Ensure risk score is capped between 0 and 1
        risk_score = round(max(0.0, min(1.0, float(prediction[2]))), 2)

        # Step E: Return structured JSON response
        return {
            "status": "success",
            "predictions": {
                "idealFoundationDepth": ideal_foundation,
                "idealColumnThickness": ideal_column,
                "riskScore": risk_score
            }
        }

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

# Add a simple health check route
@app.get("/")
def health_check():
    return {"status": "ok", "service": "ML Predictor running"}
