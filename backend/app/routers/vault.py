from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.audit import ITEM_CREATED, ITEM_DELETED, ITEM_UPDATED, log_event
from app.database import get_db
from app.models import User, VaultItem
from app.routers.auth import get_current_user
from app.schemas import VaultItemIn, VaultItemOut

router = APIRouter(prefix="/vault/items", tags=["vault"])


def _get_owned_item(db: Session, user: User, item_id: int) -> VaultItem:
    # 404 (not 403) so other users' item ids are not revealed.
    item = (
        db.query(VaultItem)
        .filter(VaultItem.id == item_id, VaultItem.user_id == user.id)
        .first()
    )
    if not item:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item not found")
    return item


@router.post("", response_model=VaultItemOut, status_code=201)
def create_item(
    data: VaultItemIn,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = VaultItem(user_id=user.id, ciphertext=data.ciphertext, iv=data.iv)
    db.add(item)
    log_event(db, ITEM_CREATED, user.id, request)
    db.commit()
    db.refresh(item)
    return item


@router.get("", response_model=list[VaultItemOut])
def list_items(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(VaultItem)
        .filter(VaultItem.user_id == user.id)
        .order_by(VaultItem.id)
        .all()
    )


@router.get("/{item_id}", response_model=VaultItemOut)
def get_item(
    item_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _get_owned_item(db, user, item_id)


@router.put("/{item_id}", response_model=VaultItemOut)
def update_item(
    item_id: int,
    data: VaultItemIn,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = _get_owned_item(db, user, item_id)
    item.ciphertext = data.ciphertext
    item.iv = data.iv
    log_event(db, ITEM_UPDATED, user.id, request)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=204)
def delete_item(
    item_id: int,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = _get_owned_item(db, user, item_id)
    db.delete(item)
    log_event(db, ITEM_DELETED, user.id, request)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
