# KrishiMitra Experimental Forecasting Reference (`ml-service/`)

This directory contains `pipeline.py`, a **standalone Python reference implementation** of the KrishiMitra time-series Data Sufficiency Gate and baseline evaluation methodology.

### Relationship to the Live Backend
- **Live Runtime (Node.js):** All live API endpoints (`/api/price-prediction/predict`, `/api/price-prediction/readiness`, `/api/price-prediction/ingest`) execute the **JavaScript implementation** in `src/services/predictionService.js`. Node.js does **not** invoke Python or a FastAPI server at runtime.
- **Python Reference (`ml-service/pipeline.py`):** Demonstrates the same core methodology—chronological 70/30 train-test split (no shuffling), strict past-window feature calculation (zero future leakage), and **Naive Persistence (Lag-1)** vs. **7-Day Moving Average** evaluation using MAE and RMSE.
- **Threshold Difference:**
  - `ml-service/pipeline.py`: `MIN_REQUIRED_OBSERVATIONS = 30`, `RECOMMENDED_PRODUCTION_THRESHOLD = 90`.
  - `src/services/predictionService.js`: `EARLY_TREND_THRESHOLD = 7`, `MIN_OBSERVATIONS_THRESHOLD = 14`, `RECOMMENDED_PRODUCTION_THRESHOLD = 90`.
- **Future Work (`requirements.txt`):** `fastapi`, `uvicorn`, `numpy`, `pandas`, `scikit-learn`, `pydantic`, and `requests` are listed for an optional future microservice once multi-season longitudinal data (`>= 90` days) is collected.
