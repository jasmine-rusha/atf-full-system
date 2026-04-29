"""
Models router — ML model metrics, available models, retrain.
"""
from fastapi import APIRouter, Depends, HTTPException
from database import get_db
from services.auth_service import get_current_user
from services.ml_service import MLService

router = APIRouter()


@router.get("/metrics", summary="All model performance metrics")
def get_metrics(current_user=Depends(get_current_user)):
    return MLService.get_all_metrics()


@router.get("/available", summary="List available models by type")
def get_available(current_user=Depends(get_current_user)):
    return MLService.get_available_models()


@router.get("/attack-labels", summary="Supported attack type labels")
def get_labels(current_user=Depends(get_current_user)):
    return {"labels": MLService.get_attack_labels()}


@router.get("/metrics/{model_name}", summary="Single model metrics")
def get_model_metric(model_name: str, current_user=Depends(get_current_user)):
    all_metrics = MLService.get_all_metrics()
    for m in all_metrics:
        if m["model_name"].lower() == model_name.lower():
            return m
    raise HTTPException(404, f"Model '{model_name}' not found")


@router.post("/retrain", summary="Force retrain all classical ML models (admin only)")
def retrain(current_user=Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(403, "Admin access required to retrain models")
    result = MLService.retrain()
    return result
