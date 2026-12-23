
from datetime import datetime, timezone


class SurplusPredictionAgent:
    """
    Estimates food spoilage risk using expiry date,
    product category and available quantity.

    This is a deterministic MVP agent, not a food
    safety certification system.
    """

    CATEGORY_RISK = {
        "dairy": 1.3,
        "meat": 1.5,
        "fish": 1.7,
        "seafood": 1.7,
        "fruits": 1.0,
        "vegetables": 1.0,
        "bakery": 0.8,
        "frozen": 0.5,
        "canned": 0.2,
        "other": 1.0,
    }

    def analyze(self, donation):
        now = datetime.now(timezone.utc)
        expiry_date = donation.expiry_date

        if expiry_date.tzinfo is None:
            expiry_date = expiry_date.replace(
                tzinfo=timezone.utc
            )

        hours_remaining = (
            expiry_date - now
        ).total_seconds() / 3600

        category = donation.category.strip().lower()
        category_factor = self.CATEGORY_RISK.get(
            category, 1.0
        )

        quantity = float(donation.quantity_kg)

        if hours_remaining <= 0:
            risk_level = "expired"
            risk_score = 100
            urgency = "immediate"

        else:
            time_risk = max(
                0,
                100 - hours_remaining * 2
            )

            quantity_risk = min(quantity * 0.2, 15)

            risk_score = min(
                100,
                round(
                    time_risk * category_factor
                    + quantity_risk
                )
            )

            if hours_remaining <= 24 or risk_score >= 75:
                risk_level = "high"
                urgency = "immediate"

            elif hours_remaining <= 72 or risk_score >= 45:
                risk_level = "medium"
                urgency = "high"

            else:
                risk_level = "low"
                urgency = "normal"

        return {
            "donation_id": donation.id,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "urgency": urgency,
            "hours_remaining": round(hours_remaining, 1),
            "recommended_action": (
                "Do not redistribute expired food. "
                "Check food safety and discard if required."
                if risk_level == "expired"
                else "Prioritize inspection and redistribution."
                if risk_level == "high"
                else "Arrange redistribution and monitor expiry."
                if risk_level == "medium"
                else "Keep in suitable storage and monitor."
            ),
            "human_review_required": True,
        }
