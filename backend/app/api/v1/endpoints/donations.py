
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.crud import donation as donation_crud
from app.db.session import get_db
from app.schemas.donation import (
    DonationCreate,
    DonationResponse,
    DonationUpdate,
)


router = APIRouter(
    prefix="/donations",
    tags=["Food Donations"],
)


@router.post(
    "",
    response_model=DonationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_donation(
    donation_data: DonationCreate,
    db: Session = Depends(get_db),
):
    return donation_crud.create_donation(db, donation_data)


@router.get(
    "",
    response_model=list[DonationResponse],
)
def list_donations(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    return donation_crud.get_donations(
        db,
        skip=skip,
        limit=limit,
    )


@router.get(
    "/{donation_id}",
    response_model=DonationResponse,
)
def get_donation(
    donation_id: int,
    db: Session = Depends(get_db),
):
    donation = donation_crud.get_donation(db, donation_id)

    if donation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Food donation not found",
        )

    return donation


@router.patch(
    "/{donation_id}",
    response_model=DonationResponse,
)
def update_donation(
    donation_id: int,
    update_data: DonationUpdate,
    db: Session = Depends(get_db),
):
    donation = donation_crud.get_donation(db, donation_id)

    if donation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Food donation not found",
        )

    return donation_crud.update_donation(
        db,
        donation,
        update_data,
    )


@router.delete(
    "/{donation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_donation(
    donation_id: int,
    db: Session = Depends(get_db),
):
    donation = donation_crud.get_donation(db, donation_id)

    if donation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Food donation not found",
        )

    donation_crud.delete_donation(db, donation)

    return Response(status_code=status.HTTP_204_NO_CONTENT)
