---
title: Sentiment Book Recommender
emoji: 📚
colorFrom: green
colorTo: blue
sdk: docker
app_port: 7860
---

# 📚 Sentiment Book Recommender

An AI-powered book recommendation system that uses hybrid semantic search and emotion analysis to find the perfect book based on natural language descriptions. Built with LangChain, ChromaDB, and HuggingFace embeddings, served via a FastAPI backend, and deployed on Hugging Face Spaces.

**🚀 Try it live:** [Sentiment Book Recommender on Hugging Face](https://mayank214-llm-book-recommender.hf.space)

---

## 📸 App Interface

|              Search View               |               Results View               |
| :------------------------------------: | :--------------------------------------: |
| ![Search Screen](assets/search-ui.png) | ![Results Screen](assets/results-ui.png) |

|             Dark Mode              |               Mobile View               |
| :--------------------------------: | :-------------------------------------: |
| ![Dark Mode](assets/dark-mode.png) | ![Mobile View](assets/mobile-view.jpeg) |

### 🎬 Demo

![Demo](assets/demo.gif)

---

## 🌟 Features

- **Hybrid Search** — Combines vector similarity (HuggingFace embeddings) with TF-IDF keyword matching using Reciprocal Rank Fusion for highly relevant results.
- **Emotion Filtering** — Filter recommendations by emotional tone: Happy, Sad, Surprising, Angry, or Suspenseful.
- **Category Filtering** — Narrow results by book category.
- **Dark Mode** — Toggle between light and dark themes with persistent preference.
- **Modern UI** — Minimalist green-accented design with responsive card grid layout.
- **Fast Inference** — Pre-built ChromaDB vector store for instant semantic retrieval.

---

## 🛠️ Technologies

**Backend & AI:**

- Python
- FastAPI & Uvicorn
- LangChain (Document Loading, Text Splitting, Retrieval)
- ChromaDB (Vector Database)
- HuggingFace Embeddings (sentence-transformers/all-MiniLM-L6-v2)
- scikit-learn (TF-IDF + Cosine Similarity)
- Pandas & NumPy

**Frontend:**

- HTML5 / CSS3 / JavaScript (Vanilla)
- CSS Custom Properties for theming

---

## 🎯 Architecture

### Recommendation Pipeline

1. **User Query** — User describes the kind of book they want in natural language.
2. **Vector Search** — Query is embedded and matched against book descriptions in ChromaDB (top 50).
3. **Keyword Search** — TF-IDF cosine similarity finds keyword-relevant books (top 50).
4. **Hybrid Fusion** — Results from both searches are merged using Reciprocal Rank Fusion scoring.
5. **Filtering** — Results are filtered by category and sorted by emotional tone if selected.
6. **Response** — Top 16 books returned with metadata, cover images, ratings, and emotion scores.

### Hybrid Search Implementation

```python
def hybrid_search(query):
    combined = vector_search(query) + keyword_search(query)
    score_map = {}
    for rank, isbn in enumerate(combined):
        if isbn not in score_map:
            score_map[isbn] = 0
        score_map[isbn] += 1 / (rank + 1)  # Reciprocal Rank Fusion
    return sorted(score_map, key=score_map.get, reverse=True)
```

---

## 📁 Project Structure

```
app.py                      # FastAPI application & search logic
requirements.txt            # Python dependencies
Dockerfile                  # Container config for deployment
books_with_emotions.csv     # Book data with emotion scores
tagged_descriptions.txt     # Tagged descriptions for vector DB
static/
├── index.html              # Main page
├── style.css               # Themed stylesheet
├── script.js               # Client-side logic
└── cover-not-found.jpg     # Fallback cover image
notebooks/
├── data-exploration.ipynb   # Dataset analysis
├── sentiment-analysis.ipynb # Emotion scoring pipeline
├── text-classification.ipynb # Category classification
└── vector-search.ipynb      # Embedding & retrieval experiments
```

---

## 🚀 Quick Start (Run Locally)

### 1. Clone & Set Up Environment

```bash
git clone https://github.com/mayank-kumar214/llm-book-recommender.git
cd llm-book-recommender

python -m venv venv
source venv/Scripts/activate  # On Windows Git Bash
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Run the Server

```bash
python app.py
```

Navigate to http://localhost:7860 in your browser.

---

## ⚠️ Known Limitations

- The emotion scores are derived from book descriptions, not actual reader sentiment — a book described with dark themes may score high on "sadness" even if the overall story is uplifting.
- Cover images are fetched from Google Books API thumbnails, some books may show a fallback placeholder if the image URL is unavailable.

---

## 👨‍💻 Author

**Mayank Kumar**

- GitHub: [@mayank-kumar214](https://github.com/mayank-kumar214)
- LinkedIn: [Mayank Kumar](https://linkedin.com/in/mayankconnects)
- Email: iammayank214@gmail.com

## 📄 License

MIT License - Open source and free to use.

## 🙏 Acknowledgments

- [LangChain](https://www.langchain.com/) for the retrieval framework
- [ChromaDB](https://www.trychroma.com/) for vector storage
- [HuggingFace](https://huggingface.co/) for embeddings and deployment
- [FastAPI](https://fastapi.tiangolo.com/) for high-performance API
- [scikit-learn](https://scikit-learn.org/) for TF-IDF implementation

## 📊 Project Stats

- **Architecture**: Hybrid Search (Vector + TF-IDF) + FastAPI
- **Embeddings**: sentence-transformers/all-MiniLM-L6-v2
- **Vector DB**: ChromaDB
- **Search Method**: Reciprocal Rank Fusion
- **Inference**: Real-time recommendations
- **Deployment**: Hugging Face Spaces (Docker)

---

⭐ **Star this repo if you found it helpful!** ⭐

_Built with ❤️ to demonstrate NLP-powered book recommendations with modern web deployment_
