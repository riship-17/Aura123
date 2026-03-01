import pandas as pd
import numpy as np
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.multioutput import MultiOutputRegressor
from xgboost import XGBRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# 1. Load Dataset
print("Loading synthetic dataset...")
try:
    df = pd.read_csv("synthetic_construction_dataset.csv")
except FileNotFoundError:
    print("Dataset not found! Please run generate_dataset.py first.")
    exit(1)

# 2. Split X (Inputs) and Y (Outputs)
X = df[["floors", "builtUpArea", "rainfall", "humidity", "windSpeed",
        "temperature", "clayPercent", "sandPercent", "siltPercent",
        "bulkDensity", "soilMoisture", "soilPH", "slope", "floodProne",
        "currentFoundation", "currentColumn"]]

y = df[["idealFoundation", "idealColumn", "riskScore"]]

# 3. Train-Test Split (80% Train, 20% Test)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# 4. Feature Scaling
print("Scaling features...")
scaler_X = StandardScaler()
scaler_y = StandardScaler()

X_train_scaled = scaler_X.fit_transform(X_train)
X_test_scaled = scaler_X.transform(X_test)

# Scale targets so models train efficiently on normalized distributions
y_train_scaled = scaler_y.fit_transform(y_train)

# Save scalers for prediction pipeline
joblib.dump(scaler_X, "scaler_X.pkl")
joblib.dump(scaler_y, "scaler_y.pkl")

# 5. Define Models
models = {
    "Linear Regression": LinearRegression(),
    "Random Forest": RandomForestRegressor(n_estimators=100, random_state=42),
    "XGBoost": MultiOutputRegressor(XGBRegressor(n_estimators=100, learning_rate=0.1, random_state=42))
}

results = []
best_r2 = -float("inf")
best_model_name = None
best_model = None

# 6. Train and Evaluate Models
print("\nTraining and evaluating models...\n")
print(f"{'Model':<20} | {'MAE':<10} | {'RMSE':<10} | {'R² Score':<10}")
print("-" * 59)

for name, model in models.items():
    # Train
    model.fit(X_train_scaled, y_train_scaled)
    
    # Predict
    y_pred_scaled = model.predict(X_test_scaled)
    
    # Inverse transform to calculate metrics on original scale
    y_pred = scaler_y.inverse_transform(y_pred_scaled)
    
    # Calculate Metrics
    mae = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    r2 = r2_score(y_test, y_pred)
    
    print(f"{name:<20} | {mae:<10.4f} | {rmse:<10.4f} | {r2:<10.4f}")
    
    results.append({
        "Model": name,
        "MAE": mae,
        "RMSE": rmse,
        "R2": r2
    })
    
    # Track the best model
    if r2 > best_r2:
        best_r2 = r2
        best_model_name = name
        best_model = model

# 7. Final Model Selection
print("\n" + "=" * 59)
print(f"🌟 Best Model: {best_model_name} (R² = {best_r2:.4f})")
print("=" * 59)

# Save the best performing model
joblib.dump(best_model, "best_model.pkl")
print(f"\n{best_model_name} and Data Scalers saved successfully to ML_Pipeline folder!")
