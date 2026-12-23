
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


DonationStatus = Literal[
    "available",
    "reserved",
    "collected",
    "distributed",
    "cancelled",
]


class DonationCreate(BaseModel):
    product_name: str = Field(min_length=2, max_length=200)
    category: str = Field(min_length=2, max_length=100)
    quantity_kg: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2,
    )
    expiry_date: datetime
    donor_name: str = Field(min_length=2, max_length=200)
    pickup_address: str = Field(min_length=5, max_length=500)
    description: str | None = Field(
        default=None,
        max_length=2000,
    )

    @field_validator("expiry_date")
    @classmethod
    def validate_expiry_date(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("expiry_date must include a timezone")

        return value


class DonationUpdate(BaseModel):
    product_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=200,
    )
    category: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )
    quantity_kg: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=10,
        decimal_places=2,
    )
    expiry_date: datetime | None = None
    donor_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=200,
    )
    pickup_address: str | None = Field(
        default=None,
        min_length=5,
        max_length=500,
    )
    description: str | None = Field(
        default=None,
        max_length=2000,
    )
    status: DonationStatus | None = None

    @field_validator("expiry_date")
    @classmethod
    def validate_expiry_date(
        cls,
        value: datetime | None,
    ) -> datetime | None:
        if value is not None and (
            value.tzinfo is None or value.utcoffset() is None
        ):
            raise ValueError("expiry_date must include a timezone")

        return value

    @model_validator(mode="after")
    def validate_update(self):
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided")

        for field in self.model_fields_set:
            if field != "description" and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")

        return self


class DonationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_name: str
    category: str
    quantity_kg: Decimal
    expiry_date: datetime
    donor_name: str
    pickup_address: str
    description: str | None
    status: DonationStatus
    created_at: datetime
