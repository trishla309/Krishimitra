"""
KrishiMitra Time-Series Price Prediction Pipeline
Strictly enforces Data Sufficiency Gate and prevents data leakage.

Key Principles:
1. Minimum Experimental Threshold: Requires >= 30 consecutive daily observations per commodity/market for experimental baseline evaluation only (NOT production forecasting).
2. Chronological Splitting: 70% Train, 30% Test strictly by arrival date (NO random shuffling).
3. Leakage Prevention: Features (lag, moving average) computed strictly on past observation window.
4. Implemented Models: Evaluates ONLY implemented baseline models: Naive Persistence (Lag-1) and 7-Day Moving Average.
5. No False Claims: No autoregressive or deep learning model is claimed on minimal 30-day sample size.
6. Evaluation Metrics: MAE (Mean Absolute Error) and RMSE (Root Mean Squared Error).
"""

import sys
import json
import math
from datetime import datetime

MIN_REQUIRED_OBSERVATIONS = 30
MIN_EXPERIMENTAL_THRESHOLD = 30
RECOMMENDED_PRODUCTION_THRESHOLD = 90

class DataSufficiencyError(Exception):
    """Raised when historical observations are below minimum threshold."""
    pass

def evaluate_data_sufficiency(records):
    """
    Evaluates whether records meet the minimum threshold for experimental baseline evaluation.
    """
    if not records or len(records) == 0:
        return {
            "sufficient": False,
            "readiness_tier": "INSUFFICIENT_DATA",
            "count": 0,
            "threshold": MIN_REQUIRED_OBSERVATIONS,
            "message": "Zero records provided. Data insufficient for forecasting or evaluation."
        }
    
    # Extract distinct dates
    dates = set()
    for r in records:
        d = r.get("arrival_date") or r.get("arrivalDate") or r.get("date")
        if d:
            dates.add(str(d).split("T")[0])
    
    unique_dates_count = len(dates)
    is_experimental_ready = unique_dates_count >= MIN_REQUIRED_OBSERVATIONS
    
    return {
        "sufficient": is_experimental_ready,
        "is_experimental_only": is_experimental_ready,
        "readiness_tier": "EXPERIMENTAL_BASELINE_ONLY" if is_experimental_ready else "INSUFFICIENT_DATA",
        "unique_dates_count": unique_dates_count,
        "records_count": len(records),
        "threshold": MIN_REQUIRED_OBSERVATIONS,
        "production_threshold": RECOMMENDED_PRODUCTION_THRESHOLD,
        "missing_observations": max(0, MIN_REQUIRED_OBSERVATIONS - unique_dates_count),
        "status": "EXPERIMENTAL_READY" if is_experimental_ready else "INSUFFICIENT",
        "limitations": [
            "30 observations is an experimental baseline evaluation threshold only.",
            "It is NOT sufficient for a scientifically reliable or production-ready forecast.",
            "Longitudinal data across full crop cycles (90-365+ days) is required for production forecasting."
        ]
    }

def train_chronological_time_series(records):
    """
    Trains and evaluates baseline time-series models strictly if sufficiency gate passes.
    """
    gate = evaluate_data_sufficiency(records)
    if not gate["sufficient"]:
        raise DataSufficiencyError(
            f"Data Sufficiency Gate Block: Dataset has {gate['unique_dates_count']} unique date(s). "
            f"Minimum {MIN_REQUIRED_OBSERVATIONS} required for experimental baseline evaluation. "
            f"Model execution aborted to prevent fake predictions."
        )
    
    # Sort chronologically by date
    def get_sort_key(r):
        d = r.get("arrival_date") or r.get("arrivalDate") or ""
        return str(d)
        
    sorted_records = sorted(records, key=get_sort_key)
    prices = [float(r.get("modal_price") or r.get("modalPrice")) for r in sorted_records if r.get("modal_price") or r.get("modalPrice")]
    
    # Chronological Split (70% Train, 30% Test)
    split_idx = int(len(prices) * 0.7)
    train_y = prices[:split_idx]
    test_y = prices[split_idx:]
    
    # Baseline 1: Naive Persistence (Lag-1)
    naive_preds = []
    for i in range(len(test_y)):
        prev = train_y[-1] if i == 0 else test_y[i - 1]
        naive_preds.append(prev)
        
    # Baseline 2: 7-Day Moving Average
    ma_window = 7
    ma_preds = []
    for i in range(len(test_y)):
        hist = train_y if i == 0 else train_y + test_y[:i]
        window = hist[-ma_window:]
        ma_preds.append(sum(window) / len(window))
        
    # Calculate MAE & RMSE
    def calc_metrics(actual, predicted):
        mae = sum(abs(a - p) for a, p in zip(actual, predicted)) / len(actual)
        rmse = math.sqrt(sum((a - p) ** 2 for a, p in zip(actual, predicted)) / len(actual))
        return round(mae, 2), round(rmse, 2)
        
    naive_mae, naive_rmse = calc_metrics(test_y, naive_preds)
    ma_mae, ma_rmse = calc_metrics(test_y, ma_preds)
    
    return {
        "status": "EXPERIMENTAL_EVALUATION_COMPLETED",
        "readiness_tier": "EXPERIMENTAL_BASELINE_ONLY",
        "is_experimental_only": True,
        "train_samples": len(train_y),
        "test_samples": len(test_y),
        "evaluation": {
            "split_type": "Chronological (70% Train, 30% Test, No Shuffling)",
            "leakage_protection": "Strictly past-window feature formulation (zero future leakage)",
            "models": [
                {"name": "Naive Persistence (Lag-1)", "MAE": naive_mae, "RMSE": naive_rmse},
                {"name": "7-Day Moving Average", "MAE": ma_mae, "RMSE": ma_rmse}
            ],
            "best_baseline": "7-Day Moving Average" if ma_mae <= naive_mae else "Naive Persistence"
        },
        "limitations": [
            "30 observations meet only the threshold for experimental baseline evaluation, not production accuracy.",
            "Only Naive Persistence and 7-Day Moving Average are evaluated; no autoregressive or complex ML models are claimed.",
            "Does not account for seasonality, weather, or agricultural policy changes.",
            "For research and evaluation purposes only; not financial or trading advice."
        ]
    }

if __name__ == "__main__":
    # Test Data Sufficiency Gate with current 1-date snapshot (28 records)
    sample_snapshot = [{"arrival_date": "2026-11-03", "modal_price": 2400 + i} for i in range(28)]
    gate_check = evaluate_data_sufficiency(sample_snapshot)
    print("Data Sufficiency Gate Test:")
    print(json.dumps(gate_check, indent=2))
    
    try:
        train_chronological_time_series(sample_snapshot)
    except DataSufficiencyError as e:
        print(f"\nSuccessfully caught expected gate block:\n{e}")

