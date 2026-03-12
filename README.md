# Smart Healthcare History & Disease Surveillance System

Three-tier MedTech platform for centralized patient history, QR-based smart health cards, doctor-led record updates, emergency access, and disease analytics.

## Stack

- Frontend: React + Vite + Chart.js + Leaflet + html5-qrcode
- Backend: Django + Django REST Framework
- Database: MySQL (MySQL Workbench)
- QR generation: qrcode
- Prediction: scikit-learn linear regression on disease trend history

## Features

- Role-based login for admin, doctor, and patient flows
- Patient registration with QR health card generation
- Doctor QR scan or token lookup for instant patient access
- Medical record updates with diagnosis, prescription, and notes
- Admin analytics dashboard with disease charts, location heatmap, and outbreak prediction
- Emergency mode showing blood group, allergies, chronic disease history, and emergency contact
- Accessibility toggles including large text mode and browser speech search on supported devices

## Project Structure

```text
hack20/
  backend/
  frontend/
```

## Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

Before running migrations, create the MySQL database using MySQL Workbench:

```sql
CREATE DATABASE healthcare CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then set `MYSQL_USER` and `MYSQL_PASSWORD` in your environment (defaults to `root` with empty password).

## Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

If your backend is not on `http://localhost:8000/api`, set `VITE_API_BASE_URL` from `frontend/.env.example`.

## Demo Accounts

- Admin: `admin.command` / `Health@123`
- Doctor: `doctor.mumbai` / `Health@123`
- Patient: `patient.aarav` / `Health@123`

## Judge Flow

1. Sign in as doctor and register a patient.
2. Open the generated QR health card.
3. Scan or paste the QR token to load patient history.
4. Add a diagnosis and prescription.
5. Sign in as admin to view trend charts, heatmap, and prediction output.
6. Sign in as patient to show the downloadable QR card and prescription history.