from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.models.models import Product
from app.schemas.schemas import ProductCreate, ProductOut, ProductUpdate, ProductStockUpdate

router = APIRouter()


def product_to_out(p: Product) -> dict:
    d = {c.name: getattr(p, c.name) for c in p.__table__.columns}
    d["is_low_stock"] = p.stock_quantity <= p.low_stock_threshold
    return d


@router.get("/", response_model=List[ProductOut])
def list_products(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    low_stock: Optional[bool] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Product)
    if search:
        query = query.filter(
            Product.name.ilike(f"%{search}%") |
            Product.sku.ilike(f"%{search}%")
        )
    if category:
        query = query.filter(Product.category == category)
    products = query.offset(skip).limit(limit).all()
    result = []
    for p in products:
        d = product_to_out(p)
        if low_stock is True and not d["is_low_stock"]:
            continue
        if low_stock is False and d["is_low_stock"]:
            continue
        result.append(d)
    return result


@router.get("/categories", response_model=List[str])
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(Product.category).distinct().filter(Product.category != None).all()
    return [c[0] for c in cats]


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return product_to_out(p)


@router.post("/", response_model=ProductOut, status_code=201)
def create_product(product: ProductCreate, db: Session = Depends(get_db)):
    existing = db.query(Product).filter(Product.sku == product.sku).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"SKU '{product.sku}' already exists")
    db_product = Product(**product.model_dump())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return product_to_out(db_product)


@router.put("/{product_id}", response_model=ProductOut)
def update_product(product_id: int, product: ProductUpdate, db: Session = Depends(get_db)):
    db_product = db.query(Product).filter(Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    update_data = product.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_product, key, value)
    db.commit()
    db.refresh(db_product)
    return product_to_out(db_product)


@router.patch("/{product_id}/stock", response_model=ProductOut)
def update_stock(product_id: int, stock_update: ProductStockUpdate, db: Session = Depends(get_db)):
    db_product = db.query(Product).filter(Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    if stock_update.operation == "set":
        db_product.stock_quantity = stock_update.quantity
    elif stock_update.operation == "add":
        db_product.stock_quantity += stock_update.quantity
    elif stock_update.operation == "subtract":
        if db_product.stock_quantity < stock_update.quantity:
            raise HTTPException(status_code=400, detail="Insufficient stock")
        db_product.stock_quantity -= stock_update.quantity
    else:
        raise HTTPException(status_code=400, detail="Invalid operation. Use 'set', 'add', or 'subtract'")
    db.commit()
    db.refresh(db_product)
    return product_to_out(db_product)


@router.delete("/{product_id}", status_code=204)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    db_product = db.query(Product).filter(Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(db_product)
    db.commit()
