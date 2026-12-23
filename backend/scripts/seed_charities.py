import sys
from pathlib import Path

sys.path.insert(
    0,
    str(Path(__file__).resolve().parents[1])
)
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import CharityOrganization


DEMO_CHARITIES = [
    {
        "name": "Dubai Community Food Bank (Demo)",
        "email": "foodbank@demo.example",
        "address": "Al Quoz, Dubai, UAE",
        "city": "Dubai",
        "food_capacity_kg": 500,
        "is_active": True,
    },
    {
        "name": "Hope Food Support (Demo)",
        "email": "hope@demo.example",
        "address": "Deira, Dubai, UAE",
        "city": "Dubai",
        "food_capacity_kg": 100,
        "is_active": True,
    },
    {
        "name": "Green Community Kitchen (Demo)",
        "email": "kitchen@demo.example",
        "address": "Jumeirah, Dubai, UAE",
        "city": "Dubai",
        "food_capacity_kg": 200,
        "is_active": True,
    },
]


def seed_charities():
    with SessionLocal() as db:
        added = 0

        for item in DEMO_CHARITIES:
            existing = db.scalar(
                select(CharityOrganization).where(
                    CharityOrganization.email == item["email"]
                )
            )

            if existing:
                continue

            db.add(CharityOrganization(**item))
            added += 1

        db.commit()

        print(f"Demo charities added: {added}")
        print(
            "Total active charities:",
            db.scalar(
                select(CharityOrganization).where(
                    CharityOrganization.is_active.is_(True)
                ).count()
            ) if False else "Seed completed",
        )


if __name__ == "__main__":
    seed_charities()
