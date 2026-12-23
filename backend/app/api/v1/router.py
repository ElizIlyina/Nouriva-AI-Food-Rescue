
from fastapi import APIRouter

from app.api.v1.endpoints import (
    donations,
    food_rescue,
    health,
)


api_router = APIRouter()

api_router.include_router(health.router)
api_router.include_router(donations.router)
api_router.include_router(food_rescue.router)
