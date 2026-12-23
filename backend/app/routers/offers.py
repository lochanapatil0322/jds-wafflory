from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import require_roles
from ..utils import now_ist

# Public: what customers see
router = APIRouter(prefix="/offers", tags=["Offers"])

# Owner only: manage offers
admin_router = APIRouter(prefix="/admin/offers", tags=["Admin"])

MAX_SHOWN = 3


@router.get("/active", response_model=list[schemas.OfferOut])
def active_offers(db: Session = Depends(get_db)):
    today = now_ist().date()
    return (
        db.query(models.Offer)
        .filter(
            models.Offer.is_active.is_(True),
            models.Offer.start_date <= today,
            models.Offer.end_date >= today,
        )
        .order_by(models.Offer.end_date.asc(), models.Offer.id.asc())
        .limit(MAX_SHOWN)
        .all()
    )


@admin_router.get("", response_model=list[schemas.OfferOut])
def list_offers(
    user: models.User = Depends(require_roles("owner")),
    db: Session = Depends(get_db),
):
    return (
        db.query(models.Offer)
        .order_by(models.Offer.start_date.desc(), models.Offer.id.desc())
        .all()
    )


@admin_router.post("", response_model=schemas.OfferOut, status_code=201)
def create_offer(
    data: schemas.OfferCreate,
    user: models.User = Depends(require_roles("owner")),
    db: Session = Depends(get_db),
):
    offer = models.Offer(**data.model_dump())
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return offer


class BannerIn(BaseModel):
    data: str = Field(max_length=700_000, pattern=r"^data:image/jpeg;base64,[A-Za-z0-9+/=]+$")


@admin_router.post("/{offer_id}/image")
def set_banner(
    offer_id: int,
    body: BannerIn,
    user: models.User = Depends(require_roles("owner")),
    db: Session = Depends(get_db),
):
    if db.get(models.Offer, offer_id) is None:
        raise HTTPException(status_code=404, detail="Offer not found")
    db.merge(models.OfferImage(offer_id=offer_id, data=body.data))
    db.commit()
    return {"ok": True}


@admin_router.patch("/{offer_id}", response_model=schemas.OfferOut)
def update_offer(
    offer_id: int,
    data: schemas.OfferUpdate,
    user: models.User = Depends(require_roles("owner")),
    db: Session = Depends(get_db),
):
    offer = db.get(models.Offer, offer_id)
    if offer is None:
        raise HTTPException(status_code=404, detail="Offer not found")

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(offer, field, value)

    # The dates must still make sense after the change (nothing is saved if they do not)
    if offer.end_date < offer.start_date:
        raise HTTPException(status_code=400, detail="The end date cannot be before the start date.")
    if (offer.end_date - offer.start_date).days > 366:
        raise HTTPException(status_code=400, detail="An offer can run for at most one year.")

    db.commit()
    db.refresh(offer)
    return offer