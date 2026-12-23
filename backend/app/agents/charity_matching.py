
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import CharityOrganization


class CharityMatchingAgent:
    """
    Matches available food donations with active
    charity organizations using location and capacity.
    """

    def match(
        self,
        donation,
        db: Session,
        limit: int = 5,
    ):
        organizations = db.scalars(
            select(CharityOrganization).where(
                CharityOrganization.is_active.is_(True)
            )
        ).all()

        results = []

        for organization in organizations:
            capacity = float(organization.food_capacity_kg)
            quantity = float(donation.quantity_kg)

            if capacity < quantity:
                continue

            same_city = (
                organization.city.strip().lower()
                in donation.pickup_address.strip().lower()
            )

            score = 50

            if same_city:
                score += 40

            score += min(
                10,
                round(capacity / max(quantity, 1) * 2)
            )

            results.append({
                "organization_id": organization.id,
                "organization_name": organization.name,
                "city": organization.city,
                "available_capacity_kg": capacity,
                "match_score": min(score, 100),
                "location_match": same_city,
                "reason": (
                    "Same city and sufficient capacity"
                    if same_city
                    else "Sufficient capacity; location needs verification"
                ),
                "human_confirmation_required": True,
            })

        results.sort(
            key=lambda item: item["match_score"],
            reverse=True,
        )

        return results[:limit]
