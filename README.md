# StockFlow — Inventory & Order Management System

A full-stack inventory and order management system built with **FastAPI**, **React**, **PostgreSQL**, and **Docker**.

---

## ✨ Features

- **Products**: Add, edit, delete products with unique SKUs, categories, pricing, and stock tracking
- **Customers**: Manage customers with unique email validation
- **Orders**: Create orders with automatic stock deduction and insufficient-stock validation
- **Inventory**: Real-time stock management with low-stock alerts and manual stock adjustments
- **Dashboard**: Analytics with revenue, order status charts, top products, and low-stock alerts
- **Order Status Pipeline**: pending → confirmed → shipped → delivered (+ cancellation with stock restore)
- **Fully Containerized**: Docker + Docker Compose for one-command startup

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | FastAPI (Python 3.11) |
| Database | PostgreSQL 15 |
| ORM | SQLAlchemy 2 |
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Container | Docker + Docker Compose |

---

## 📁 Project Structure

```
stockflow/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entry point
│   │   ├── core/database.py     # DB connection & session
│   │   ├── models/models.py     # SQLAlchemy models
│   │   ├── schemas/schemas.py   # Pydantic validation schemas
│   │   └── routes/
│   │       ├── products.py      # Product CRUD + stock API
│   │       ├── customers.py     # Customer CRUD
│   │       ├── orders.py        # Order creation with business logic
│   │       └── dashboard.py     # Analytics API
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/index.js         # Axios API client
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx    # Analytics dashboard
│   │   │   ├── Products.jsx     # Product management
│   │   │   ├── Customers.jsx    # Customer management
│   │   │   └── Orders.jsx       # Order management
│   │   ├── App.jsx              # Router + sidebar layout
│   │   └── main.jsx
│   ├── nginx.conf
│   └── Dockerfile
├── docker-compose.yml
└── init.sql
```

---

## 🚀 Quick Start (Local with Docker)

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed
- [Git](https://git-scm.com/) installed

### Step 1: Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/stockflow.git
cd stockflow
```

### Step 2: Start everything
```bash
docker compose up --build
```
This will:
1. Start PostgreSQL database
2. Start the FastAPI backend (auto-creates all tables)
3. Build and start the React frontend

### Step 3: Open the app
| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |
| API Docs (ReDoc) | http://localhost:8000/redoc |

### Stop everything
```bash
docker compose down
```

### Stop and delete all data
```bash
docker compose down -v
```

---

## 🔧 Local Development (Without Docker)

### Backend
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set environment variable
export DATABASE_URL="postgresql://your_user:your_pass@localhost:5432/stockflow_db"

# Run the server
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend

# Install dependencies
npm install

# Set API URL
echo "VITE_API_URL=http://localhost:8000" > .env

# Start dev server
npm run dev
```

---

## 🌐 Deployment Guide

### Backend — Deploy to Render (Free)

1. Go to [render.com](https://render.com) → Sign up / Log in
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Configure:
   - **Root Directory**: `backend`
   - **Runtime**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add Environment Variable:
   - Key: `DATABASE_URL`
   - Value: your PostgreSQL connection string (see step below)
6. Create a **PostgreSQL** database on Render (free tier):
   - New → PostgreSQL → copy the "External Database URL"
   - Paste it as the `DATABASE_URL` environment variable
7. Click **Deploy**

Your backend URL will be: `https://your-app-name.onrender.com`

### Frontend — Deploy to Vercel (Free)

1. Go to [vercel.com](https://vercel.com) → Sign up with GitHub
2. Click **"New Project"** → Import your repository
3. Configure:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add Environment Variable:
   - Key: `VITE_API_URL`
   - Value: your Render backend URL (e.g. `https://stockflow-api.onrender.com`)
5. Click **Deploy**

Your frontend URL will be: `https://your-app-name.vercel.app`

### Alternative: Deploy Backend to Railway

1. Go to [railway.app](https://railway.app)
2. New Project → Deploy from GitHub repo
3. Add a PostgreSQL plugin
4. Set `DATABASE_URL` from the plugin's connection string
5. Set `PORT=8000` in environment variables

---

## 🐳 Docker Hub (Push Image)

```bash
# Build backend image
docker build -t YOUR_DOCKERHUB_USERNAME/stockflow-backend:latest ./backend

# Push to Docker Hub
docker login
docker push YOUR_DOCKERHUB_USERNAME/stockflow-backend:latest

# Build frontend image
docker build --build-arg VITE_API_URL=https://your-backend-url.com \
  -t YOUR_DOCKERHUB_USERNAME/stockflow-frontend:latest ./frontend
docker push YOUR_DOCKERHUB_USERNAME/stockflow-frontend:latest
```

---

## 📋 API Endpoints

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | List all products (supports `?search=`, `?category=`, `?low_stock=true`) |
| GET | `/api/products/{id}` | Get product by ID |
| POST | `/api/products` | Create product (unique SKU enforced) |
| PUT | `/api/products/{id}` | Update product |
| PATCH | `/api/products/{id}/stock` | Update stock (set/add/subtract) |
| DELETE | `/api/products/{id}` | Delete product |

### Customers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/customers` | List all customers |
| GET | `/api/customers/{id}` | Get customer with order history |
| POST | `/api/customers` | Create customer (unique email enforced) |
| PUT | `/api/customers/{id}` | Update customer |
| DELETE | `/api/customers/{id}` | Delete customer |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/orders` | List orders (supports `?status=`, `?customer_id=`) |
| GET | `/api/orders/{id}` | Get order with items |
| POST | `/api/orders` | Create order (validates stock, auto-deducts) |
| PATCH | `/api/orders/{id}/status` | Update order status |
| DELETE | `/api/orders/{id}` | Delete order (restores stock) |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Full analytics summary |

---

## 🔑 Business Rules Implemented

1. **Unique SKU**: Creating a product with a duplicate SKU returns HTTP 400
2. **Unique Email**: Customers must have a unique email address
3. **Stock Validation**: Orders cannot be placed if any product has insufficient stock
4. **Auto Stock Deduction**: Stock is automatically reduced when an order is created
5. **Stock Restore on Cancel**: Cancelling or deleting an order restores inventory
6. **Low Stock Alerts**: Products with stock ≤ threshold are flagged across the app

---

## 🌱 Environment Variables

### Backend
| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://stockflow_user:stockflow_pass@db:5432/stockflow_db` |

### Frontend
| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:8000` |

---

## 👩‍💻 Author

Built by Anwesha Mondal — B.Tech CSE (Cybersecurity), JKLU
