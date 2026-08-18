from dotenv import load_dotenv
load_dotenv(dotenv_path="../.env")

from fastapi import FastAPI, UploadFile, File, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from groq import Groq
import pandas as pd
import io
import os

from database import engine, get_db, Base
from models import Transaction

Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

CATEGORIES = {
    "Food & Dining": ["chipotle", "mcdonald", "starbucks", "whole foods", "kroger", "subway", "pizza", "restaurant", "cafe", "doordash", "grubhub", "uber eats"],
    "Transportation": ["uber", "lyft", "shell", "bp", "exxon", "chevron", "gas", "parking", "transit"],
    "Entertainment": ["spotify", "netflix", "hulu", "disney", "youtube", "steam", "xbox", "playstation"],
    "Shopping": ["amazon", "walmart", "target", "ebay", "etsy", "best buy"],
    "Utilities": ["electric", "water", "internet", "phone", "at&t", "verizon", "comcast"],
    "Health": ["pharmacy", "cvs", "walgreens", "doctor", "dental", "gym", "fitness"],
}

def categorize(merchant: str) -> str:
    merchant_lower = merchant.lower()
    for category, keywords in CATEGORIES.items():
        if any(kw in merchant_lower for kw in keywords):
            return category
    return "Other"

@app.get("/")
def root():
    return {"message": "ExpenseIQ API is running"}

@app.post("/upload")
async def upload_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    contents = await file.read()
    df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    df.columns = df.columns.str.lower().str.strip()

    transactions = []
    for _, row in df.iterrows():
        merchant = str(row.get("merchant", row.get("description", "Unknown")))
        t = Transaction(
            date=str(row.get("date", "")),
            merchant=merchant,
            amount=float(row.get("amount", 0)),
            category=categorize(merchant),
        )
        transactions.append(t)

    db.add_all(transactions)
    db.commit()
    return {"uploaded": len(transactions)}

@app.get("/transactions")
def get_transactions(db: Session = Depends(get_db)):
    return db.query(Transaction).all()

@app.get("/summary")
def get_summary(db: Session = Depends(get_db)):
    transactions = db.query(Transaction).all()
    if not transactions:
        return {"total": 0, "count": 0, "by_category": {}}

    total = sum(t.amount for t in transactions)
    by_category = {}
    for t in transactions:
        by_category[t.category] = by_category.get(t.category, 0) + t.amount

    return {
        "total": round(total, 2),
        "count": len(transactions),
        "by_category": {k: round(v, 2) for k, v in sorted(by_category.items(), key=lambda x: -x[1])}
    }

@app.get("/ai-summary")
def ai_summary(db: Session = Depends(get_db)):
    transactions = db.query(Transaction).all()
    if not transactions:
        return {"insight": "No transactions found. Upload a CSV to get started."}

    total = sum(t.amount for t in transactions)
    by_category = {}
    for t in transactions:
        by_category[t.category] = by_category.get(t.category, 0) + t.amount

    breakdown = "\n".join([f"- {cat}: ${amt:.2f}" for cat, amt in sorted(by_category.items(), key=lambda x: -x[1])])
    prompt = f"""You are a friendly personal finance assistant. Analyze this spending data and give a 3-4 sentence plain English summary with one actionable tip.

Total spent: ${total:.2f}
Number of transactions: {len(transactions)}
Spending by category:
{breakdown}

Be conversational, specific, and helpful. Don't use bullet points."""

    api_key = os.getenv("GROQ_API_KEY")
    client = Groq(api_key=api_key)
    message = client.chat.completions.create(
        model="openai/gpt-oss-20b",
        max_tokens=300,
        messages=[{"role": "user", "content": prompt}]
    )
    return {"insight": message.choices[0].message.content}