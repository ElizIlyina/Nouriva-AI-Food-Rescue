from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.agents.charity_matching import CharityMatchingAgent
from app.agents.surplus_prediction import SurplusPredictionAgent
from app.db.session import get_db
from app.models import FoodDonation, FoodRescueAnalysis
from app.schemas.donation import DonationCreate, DonationResponse


router = APIRouter(
    prefix="/food-rescue",
    tags=["AI Food Rescue"],
)

prediction_agent = SurplusPredictionAgent()
matching_agent = CharityMatchingAgent()


class AnalysisApprovalRequest(BaseModel):
    status: Literal["approved", "rejected"]


@router.post("/process", status_code=status.HTTP_201_CREATED)
def process_food_rescue(
    donation_data: DonationCreate,
    db: Session = Depends(get_db),
):
    try:
        donation = FoodDonation(**donation_data.model_dump())

        db.add(donation)
        db.flush()

        risk_analysis = prediction_agent.analyze(donation)

        if risk_analysis["risk_level"] == "expired":
            charity_matches = []
        else:
            charity_matches = matching_agent.match(
                donation=donation,
                db=db,
            )

        analysis = FoodRescueAnalysis(
            donation_id=donation.id,
            risk_score=risk_analysis["risk_score"],
            risk_level=risk_analysis["risk_level"],
            urgency=risk_analysis["urgency"],
            hours_remaining=risk_analysis["hours_remaining"],
            recommended_action=risk_analysis["recommended_action"],
            charity_matches=charity_matches,
            human_approval_required=True,
            approval_status="pending",
        )

        db.add(analysis)
        db.commit()

        db.refresh(donation)
        db.refresh(analysis)

        donation_response = DonationResponse.model_validate(
            donation
        ).model_dump(mode="json")

        return {
            "workflow_status": "completed",
            "message": "Food rescue analysis completed",
            "donation": donation_response,
            "analysis": {
                "id": analysis.id,
                "risk_score": analysis.risk_score,
                "risk_level": analysis.risk_level,
                "urgency": analysis.urgency,
                "hours_remaining": analysis.hours_remaining,
                "recommended_action": analysis.recommended_action,
                "charity_matches": analysis.charity_matches,
                "approval_status": analysis.approval_status,
                "human_approval_required": analysis.human_approval_required,
                "analyzed_at": analysis.analyzed_at.isoformat(),
            },
            "human_approval_required": analysis.human_approval_required,
        }

    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Food rescue workflow failed",
        ) from exc


@router.get("/analyses/{analysis_id}")
def get_food_rescue_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
):
    analysis = db.get(FoodRescueAnalysis, analysis_id)

    if analysis is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Food rescue analysis not found",
        )

    return {
        "id": analysis.id,
        "donation_id": analysis.donation_id,
        "risk_score": analysis.risk_score,
        "risk_level": analysis.risk_level,
        "urgency": analysis.urgency,
        "hours_remaining": analysis.hours_remaining,
        "recommended_action": analysis.recommended_action,
        "charity_matches": analysis.charity_matches,
        "approval_status": analysis.approval_status,
        "human_approval_required": analysis.human_approval_required,
        "analyzed_at": analysis.analyzed_at.isoformat(),
    }


@router.patch("/analyses/{analysis_id}/approval")
def update_food_rescue_approval(
    analysis_id: int,
    approval_data: AnalysisApprovalRequest,
    db: Session = Depends(get_db),
):
    analysis = db.get(FoodRescueAnalysis, analysis_id)

    if analysis is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Food rescue analysis not found",
        )

    if analysis.approval_status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Approval decision has already been made",
        )

    analysis.approval_status = approval_data.status
    analysis.human_approval_required = False

    db.commit()
    db.refresh(analysis)

    return {
        "id": analysis.id,
        "donation_id": analysis.donation_id,
        "approval_status": analysis.approval_status,
        "human_approval_required": analysis.human_approval_required,
        "message": (
            "Analysis approved"
            if analysis.approval_status == "approved"
            else "Analysis rejected"
        ),
    }