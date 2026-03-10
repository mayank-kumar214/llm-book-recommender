import pandas as pd
import numpy as np
import os

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from langchain_community.document_loaders import TextLoader
from langchain_text_splitters import CharacterTextSplitter
from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

import uvicorn

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
CSV_PATH = os.path.join(BASE_DIR, "books_with_emotions.csv")
TXT_PATH = os.path.join(BASE_DIR, "tagged_descriptions.txt")
DB_DIR = os.path.join(BASE_DIR, "vector_db")

books = pd.read_csv(CSV_PATH)
books["isbn13"] = books["isbn13"].astype(str)
books["description"] = books["description"].fillna("")
books["authors"] = books["authors"].fillna("Unknown")

books["large_thumbnail"] = books["thumbnail"].fillna("")
books["large_thumbnail"] = books["large_thumbnail"] + "&fife=w800"
books["large_thumbnail"] = np.where(
    books["large_thumbnail"] == "&fife=w800",
    "/static/cover-not-found.jpg",
    books["large_thumbnail"],
)

tfidf = TfidfVectorizer(stop_words="english")
tfidf_matrix = tfidf.fit_transform(books["description"])

embedding = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

if os.path.exists(DB_DIR) and os.listdir(DB_DIR):
    db_books = Chroma(
        persist_directory=DB_DIR,
        embedding_function=embedding,
    )
else:
    raw_documents = TextLoader(TXT_PATH, encoding="utf-8").load()
    text_splitter = CharacterTextSplitter(chunk_size=500, chunk_overlap=50)
    documents = text_splitter.split_documents(raw_documents)
    db_books = Chroma.from_documents(
        documents,
        embedding=embedding,
        persist_directory=DB_DIR,
    )

retriever = db_books.as_retriever(search_kwargs={"k": 50})

categories = ["All"] + sorted(
    str(c) for c in books["simple_categories"].dropna().unique()
)
tones = ["All", "Happy", "Surprising", "Angry", "Suspenseful", "Sad"]


def _safe_float(val, default=0.0):
    """Return a JSON-safe float, replacing NaN / None with *default*."""
    if val is None:
        return default
    try:
        f = float(val)
        if pd.isna(f):
            return default
        return round(f, 4)
    except (TypeError, ValueError):
        return default


def extract_isbn(text: str):
    try:
        token = text.split()[0]
        isbn = token.replace(":", "").replace('"', "").strip()
        if isbn.isdigit():
            return isbn
    except Exception:
        pass
    return None


def vector_search(query: str):
    recs = retriever.invoke(query)
    return [
        isbn
        for rec in recs
        if (isbn := extract_isbn(rec.page_content)) is not None
    ]


def keyword_search(query: str, top_k: int = 50):
    query_vec = tfidf.transform([query])
    scores = cosine_similarity(query_vec, tfidf_matrix).flatten()
    top_indices = scores.argsort()[-top_k:][::-1]
    return books.iloc[top_indices]["isbn13"].tolist()


def hybrid_search(query: str):
    combined = vector_search(query) + keyword_search(query)
    score_map: dict[str, float] = {}
    for rank, isbn in enumerate(combined):
        if isbn not in score_map:
            score_map[isbn] = 0
        score_map[isbn] += 1 / (rank + 1)
    return sorted(score_map, key=score_map.get, reverse=True)


def retrieve_semantic_recommendations(
    query: str,
    category: str = "All",
    tone: str = "All",
    final_top_k: int = 16,
):
    isbn_list = hybrid_search(query)
    recs = books[books["isbn13"].isin(isbn_list)]

    if category != "All":
        recs = recs[recs["simple_categories"] == category]

    tone_map = {
        "Happy": "joy",
        "Surprising": "surprise",
        "Angry": "anger",
        "Suspenseful": "fear",
        "Sad": "sadness",
    }
    if tone in tone_map:
        recs = recs.sort_values(tone_map[tone], ascending=False)

    return recs.head(final_top_k)


app = FastAPI(title="AI Book Recommender")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


class RecommendRequest(BaseModel):
    query: str
    category: str = "All"
    tone: str = "All"


@app.get("/")
async def root():
    return FileResponse(os.path.join(STATIC_DIR, "index.html"))


@app.get("/api/categories")
async def get_categories():
    return {"categories": categories}


@app.get("/api/tones")
async def get_tones():
    return {"tones": tones}


@app.post("/api/recommend")
def recommend(req: RecommendRequest):
    """Synchronous so FastAPI runs it in a thread-pool
    (the search is CPU-bound)."""
    if not req.query or not req.query.strip():
        return {"books": [], "message": "empty_query"}

    recs = retrieve_semantic_recommendations(req.query, req.category, req.tone)

    if recs.empty:
        return {"books": [], "message": "no_results"}

    result = []
    for _, row in recs.iterrows():
        cat = row.get("simple_categories", "")
        if pd.isna(cat):
            cat = ""

        result.append(
            {
                "title": str(row.get("title", "Untitled")),
                "authors": str(row.get("authors", "Unknown")),
                "description": str(row.get("description", "")),
                "large_thumbnail": str(
                    row.get("large_thumbnail", "/static/cover-not-found.jpg")
                ),
                "average_rating": _safe_float(
                    row.get("average_rating"), None
                ),
                "simple_categories": str(cat),
                "joy": _safe_float(row.get("joy", 0)),
                "surprise": _safe_float(row.get("surprise", 0)),
                "anger": _safe_float(row.get("anger", 0)),
                "fear": _safe_float(row.get("fear", 0)),
                "sadness": _safe_float(row.get("sadness", 0)),
            }
        )

    return {"books": result, "message": "success"}


if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=7860, reload=True)