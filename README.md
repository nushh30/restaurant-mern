# Restaurant MERN Application (CSE 3395 Mini Project)

Full-stack Restaurant Menu & Scraper application built with MongoDB, Express.js, React (Vite), and Node.js.

## Database Configuration
- **Database name:** `food`
- **Collection name:** `menu_data`
- **Backend env vars:** `PORT`, `MONGODB_URI`, `DB_NAME=food`, `JWT_SECRET`, `CORS_ORIGIN`
- **Frontend env vars:** `VITE_API_URL`

## Local Setup

### 1. Backend
```bash
cd backend
cp .env.example .env   # Fill in MONGODB_URI and JWT_SECRET
npm install
npm run test:db        # Tests connection, schema validation, insert, retrieve, delete
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:5000
npm install
npm run dev
```

## Cloud Deployment
1. **MongoDB Atlas:** Create cluster, create DB user, allow `0.0.0.0/0`, use database `food`.
2. **Render (Backend):** Deploy `backend/` as Web Service (`npm install` / `npm start`), set `MONGODB_URI`, `DB_NAME=food`, `JWT_SECRET`, `CORS_ORIGIN`.
3. **Render Static Site / Vercel (Frontend):** Deploy `frontend/` (`npm install && npm run build`, output `dist`), set `VITE_API_URL` to your Render backend URL.
