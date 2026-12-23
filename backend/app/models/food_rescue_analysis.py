
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, JSON, String, Boolean
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class FoodRescueAnalysis(Base):
    __tablename__ = "food_rescue_analyses"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    donation_id: Mapped[int] = mapped_column(
        ForeignKey("food_donations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    risk_score: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    risk_level: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    urgency: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    hours_remaining: Mapped[float] = mapped_column(
        nullable=False,
    )

    recommended_action: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
    )

    charity_matches: Mapped[list] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )

    human_approval_required: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
    )

    approval_status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="pending",
        server_default="pending",
    )

    analyzed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
