from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import models
from ..database import get_db
from ..deps import require_roles
from ..ratelimit import RateLimiter

router = APIRouter(tags=["Feedback"])
limit = RateLimiter(5, 600, "Too many messages. Please try again later.")
team = require_roles("owner", "staff")
F = models.Feedback


class FeedbackIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    kind: Literal["review", "complaint"]
    item_id: int | None = None
    stars: int | None = Field(default=None, ge=1, le=5)
    name: str = Field(min_length=2, max_length=60)
    phone: str | None = Field(default=None, pattern=r"^[6-9][0-9]{9}$")
    message: str = Field(default="", max_length=500)

    @model_validator(mode="after")
    def check(self):
        if self.kind == "review" and self.stars is None:
            raise ValueError("Please choose a star rating.")
        if self.kind == "complaint" and (not self.phone or len(self.message) < 5):
            raise ValueError("Please give your phone number and the problem.")
        return self


@router.post("/feedback", status_code=201, dependencies=[Depends(limit)])
def send(data: FeedbackIn, db: Session = Depends(get_db)):
    if data.item_id is not None and db.get(models.Item, data.item_id) is None:
        raise HTTPException(404, "Item not found")
    db.add(F(**data.model_dump()))
    db.commit()
    return {"ok": True}


@router.get("/feedback/reviews")
def reviews(item_id: int | None = None, every: bool = False, db: Session = Depends(get_db)):
    q = db.query(F).filter(F.kind == "review", F.done.is_(False))
    if not every:
        q = q.filter(F.item_id == item_id)
    names = dict(db.query(models.Item.id, models.Item.name).all())
    return [{"id": r.id, "name": r.name, "stars": r.stars, "message": r.message,
             "item": names.get(r.item_id), "item_id": r.item_id}
            for r in q.order_by(F.id.desc()).limit(500)]


@router.get("/feedback/ratings")
def ratings(db: Session = Depends(get_db)):
    q = db.query(F.item_id, func.avg(F.stars), func.count()).filter(
        F.kind == "review", F.done.is_(False), F.item_id.is_not(None))
    return {i: [round(float(a), 1), n] for i, a, n in q.group_by(F.item_id)}


@router.get("/admin/feedback")
def inbox(user=Depends(team), db: Session = Depends(get_db)):
    return [{"id": r.id, "kind": r.kind, "name": r.name, "phone": r.phone, "stars": r.stars,
             "message": r.message, "done": r.done}
            for r in db.query(F).order_by(F.done, F.id.desc()).limit(200)]


@router.patch("/admin/feedback/{fid}")
def toggle(fid: int, user=Depends(team), db: Session = Depends(get_db)):
    row = db.get(F, fid)
    if row is None:
        raise HTTPException(404, "Not found")
    if row.kind == "review" and user.role != "owner":
        raise HTTPException(403, "Only the owner can hide reviews.")
    row.done = not row.done
    db.commit()
    return {"done": row.done}