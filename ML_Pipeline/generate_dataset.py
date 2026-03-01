import numpy as np
import pandas as pd
import random

rows = 15000
data = []

print(f"Generating {rows} rows of synthetic construction data with REAL SOIL PARAMETERS...")

for _ in range(rows):
    floors = random.randint(1, 15)
    builtUpArea = random.randint(500, 10000)
    rainfall = random.uniform(0, 150)
    humidity = random.uniform(30, 95)
    windSpeed = random.uniform(0, 30)
    temperature = random.uniform(-5, 45)
    
    # Soil Profile
    clayPercent = random.uniform(5, 75)
    sandPercent = random.uniform(5, 80)
    siltPercent = max(0, 100 - clayPercent - sandPercent)
    bulkDensity = random.uniform(1.0, 1.8)  # kg/dm3
    soilMoisture = random.uniform(0.05, 0.6)  # 5% to 60%
    soilPH = random.uniform(4.5, 8.5)
    
    floodProne = random.randint(0, 1)
    slope = random.randint(0, 2)

    # ------------------ ENGINEERING LOGIC ------------------ #
    # Foundation Depth Base Rule
    idealFoundation = floors * 0.8
    if clayPercent > 40:
        idealFoundation += 1.5
    if bulkDensity < 1.3:
        idealFoundation += 1
    if soilMoisture > 0.3:
        idealFoundation += 0.8
    if rainfall > 50:
        idealFoundation += 1

    # Column Thickness Rule
    idealColumn = 250 + (floors * 20)
    if windSpeed > 15:
        idealColumn += 40
    if soilPH < 5.5:
        idealColumn += 20

    # Simulate Current Design Input for the model to judge
    currentFoundation = idealFoundation - random.uniform(-1, 2)
    currentColumn = idealColumn - random.uniform(-40, 40)

    # Risk Score Calculation (0 to 1)
    risk = 0
    if currentFoundation < idealFoundation:
        risk += 0.35 * (idealFoundation - currentFoundation)
    if currentColumn < idealColumn:
        risk += 0.25
        
    if clayPercent > 50:
        risk += 0.15
    if soilMoisture > 0.4:
        risk += 0.15
    if bulkDensity < 1.2:
        risk += 0.1

    risk = min(max(risk, 0), 1)

    data.append([
        floors, builtUpArea, round(rainfall, 2), round(humidity, 2), round(windSpeed, 2),
        round(temperature, 2), round(clayPercent, 1), round(sandPercent, 1), round(siltPercent, 1),
        round(bulkDensity, 2), round(soilMoisture, 3), round(soilPH, 1), slope, floodProne,
        round(currentFoundation, 2), round(currentColumn, 2),
        round(idealFoundation, 2), round(idealColumn, 2), round(risk, 2)
    ])

columns = [
    "floors", "builtUpArea", "rainfall", "humidity", "windSpeed",
    "temperature", "clayPercent", "sandPercent", "siltPercent",
    "bulkDensity", "soilMoisture", "soilPH", "slope", "floodProne",
    "currentFoundation", "currentColumn",
    "idealFoundation", "idealColumn", "riskScore"
]

df = pd.DataFrame(data, columns=columns)

output_file = "synthetic_construction_dataset.csv"
df.to_csv(output_file, index=False)

print(f"Dataset generated successfully and saved to {output_file}!")
