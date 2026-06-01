from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.models.models import Product, Customer, Order, OrderItem, OrderStatus

router = APIRouter()


@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_products = db.query(Product).count()
    total_customers = db.query(Customer).count()
    total_orders = db.query(Order).count()

    total_revenue = db.query(func.sum(Order.total_amount)).filter(
        Order.status != OrderStatus.cancelled
    ).scalar() or 0.0

    pending_orders = db.query(Order).filter(Order.status == OrderStatus.pending).count()
    low_stock_products = db.query(Product).filter(
        Product.stock_quantity <= Product.low_stock_threshold
    ).count()
    out_of_stock = db.query(Product).filter(Product.stock_quantity == 0).count()

    # Orders by status
    status_counts = db.query(
        Order.status, func.count(Order.id)
    ).group_by(Order.status).all()
    orders_by_status = {s.value: c for s, c in status_counts}

    # Recent orders (last 5)
    recent_orders = db.query(Order).order_by(Order.created_at.desc()).limit(5).all()
    recent_orders_data = [
        {
            "id": o.id,
            "customer_id": o.customer_id,
            "status": o.status.value,
            "total_amount": o.total_amount,
            "created_at": o.created_at.isoformat() if o.created_at else None
        }
        for o in recent_orders
    ]

    # Low stock products
    low_stock_items = db.query(Product).filter(
        Product.stock_quantity <= Product.low_stock_threshold
    ).order_by(Product.stock_quantity).limit(5).all()
    low_stock_data = [
        {
            "id": p.id,
            "name": p.name,
            "sku": p.sku,
            "stock_quantity": p.stock_quantity,
            "low_stock_threshold": p.low_stock_threshold
        }
        for p in low_stock_items
    ]

    # Top selling products
    top_products = db.query(
        Product.name,
        func.sum(OrderItem.quantity).label("total_sold")
    ).join(OrderItem).group_by(Product.id, Product.name).order_by(
        func.sum(OrderItem.quantity).desc()
    ).limit(5).all()

    return {
        "total_products": total_products,
        "total_customers": total_customers,
        "total_orders": total_orders,
        "total_revenue": round(total_revenue, 2),
        "pending_orders": pending_orders,
        "low_stock_products": low_stock_products,
        "out_of_stock": out_of_stock,
        "orders_by_status": orders_by_status,
        "recent_orders": recent_orders_data,
        "low_stock_items": low_stock_data,
        "top_products": [{"name": name, "total_sold": int(sold)} for name, sold in top_products]
    }
