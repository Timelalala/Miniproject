# Accident Dashboard + Model Training (React + Tailwind + Node.js + SQL)

## Structure
- `backend/` Node.js API + SQLite + data loader + model training
- `frontend/` React + Tailwind dashboard

## Dataset paths (default)
- `C:/Users/Time/Desktop/accident_data.csv`
- `C:/Users/Time/Desktop/behavior_data.xlsx` (supports CSV content with wrong extension)
- `C:/Users/Time/Desktop/clean_weather_hourly.csv`

## Run Backend
```bash
cd backend
npm install
npm start
```
Backend URL: `http://localhost:4000`

## Run Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend URL: `http://localhost:5173`

## API quick start
1. `POST /api/load-data` to import CSV/XLSX into SQLite
2. `GET /api/overview` and `GET /api/daily-trend` for dashboard data
3. `POST /api/train` for model training
4. `GET /api/model/latest` for latest model metrics
