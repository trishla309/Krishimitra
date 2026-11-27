# KrishiMitra Machine Learning Microservice (`ml-service/`)

This directory is designated for the future Python-based ML microservice.

### Purpose:
- **Mandi Price Prediction**: Time-series forecasting models (ARIMA / Prophet / LSTM / XGBoost) trained on historical Agmarknet crop prices.
- **Crop Recommendation**: Soil & climate-based recommendation engine (NPK levels, temperature, humidity, rainfall).
- **Inference API**: Lightweight FastAPI server exposing REST endpoints consumed by the Next.js backend (`src/services/mlServiceClient.js`).

