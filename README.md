# expenseiq
Full-stack expense tracking app with AI-powered spending insights
## Live Features
- Upload any bank CSV export and parse transactions automatically
- Smart auto-categorization (Food & Dining, Transportation, Shopping, Entertainment, etc.)
- Spending dashboard with totals and category breakdown
- AI-generated financial summary with personalized savings tips

## Tech Stack
- **Backend:** Python, FastAPI, SQLAlchemy, SQLite
- **Frontend:** React, Vite
- **AI:** Groq LLM API
- **Version Control:** Git, GitHub

## Running Locally

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173`
