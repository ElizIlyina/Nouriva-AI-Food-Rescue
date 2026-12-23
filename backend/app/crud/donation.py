
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.food_donation import FoodDonation
from app.schemas.donation import DonationCreate, DonationUpdate


def create_donation(
    db: Session,
    donation_data: DonationCreate,
) -> FoodDonation:
    donation = FoodDonation(
        **donation_data.model_dump(),
        status="available",
    )

    db.add(donation)
    db.commit()
    db.refresh(donation)

    return donation


def get_donations(
    db: Session,
    skip: int = 0,
    limit: int = 100,
) -> list[FoodDonation]:
    statement = (
        select(FoodDonation)
        .order_by(FoodDonation.created_at.desc())
        .offset(skip)
        .limit(limit)
    )

    return list(db.scalars(statement).all())


def get_donation(
    db: Session,
    donation_id: int,
) -> FoodDonation | None:
    return db.get(FoodDonation, donation_id)


def update_donation(
    db: Session,
    donation: FoodDonation,
    update_data: DonationUpdate,
) -> FoodDonation:
    changes = update_data.model_dump(exclude_unset=True)

    for field, value in changes.items():
        setattr(donation, field, value)

    db.commit()
    db.refresh(donation)

    return donation


def delete_donation(
    db: Session,
    donation: FoodDonation,
) -> None:
    db.delete(donation)
    db.commit()
