Yes. For a **2-hour URL Shortener**, without `venv`, I'd keep the architecture very simple.

# URL Shortener — Architecture

## 1. Tech Stack

```text
Frontend
├── HTML
├── CSS
└── JavaScript

Backend
└── Python + Flask

Database
└── SQLite + SQLAlchemy
```

No authentication, Docker, Redis, or `venv` for the MVP.

---

## 2. Project Structure

```text
url-shortener/
│
├── app.py
├── models.py
├── requirements.txt
├── architecture.md
│
├── templates/
│   └── index.html
│
└── static/
    ├── style.css
    └── script.js
```

### Responsibilities

| File                   | Responsibility             |
| ---------------------- | -------------------------- |
| `app.py`               | Flask app + API routes     |
| `models.py`            | SQLAlchemy database models |
| `templates/index.html` | UI                         |
| `static/style.css`     | Styling                    |
| `static/script.js`     | API calls + UI logic       |
| `requirements.txt`     | Python dependencies        |
| `architecture.md`      | Project documentation      |

---

# 3. High-Level Architecture

```text
                    Browser
                       │
                       │
                       ▼
              ┌─────────────────┐
              │   HTML / JS UI   │
              └────────┬────────┘
                       │
                       │ HTTP
                       ▼
              ┌─────────────────┐
              │     Flask       │
              │                 │
              │     Routes      │
              └────────┬────────┘
                       │
                       │ SQLAlchemy
                       ▼
              ┌─────────────────┐
              │     SQLite      │
              │                 │
              │      urls       │
              └─────────────────┘
```

---

# 4. Database Design

Only one table is required for the MVP.

## `urls`

```text
┌────────────────────────────┐
│ urls                       │
├────────────────────────────┤
│ id           INTEGER PK    │
│ original_url TEXT          │
│ short_code   VARCHAR(10)   │
│ clicks       INTEGER       │
│ created_at   DATETIME      │
└────────────────────────────┘
```

Example:

```text
id   original_url              short_code   clicks
────────────────────────────────────────────────────
1    https://google.com        a8Kx92       12
2    https://youtube.com       xY72Qa       5
3    https://github.com        p91LmQ       20
```

`short_code` should be **unique**.

---

# 5. API Architecture

## Create Short URL

```http
POST /api/shorten
```

Request:

```json
{
  "url": "https://google.com"
}
```

Response:

```json
{
  "short_url": "http://localhost:5000/a8Kx92",
  "short_code": "a8Kx92"
}
```

---

## Get All URLs

```http
GET /api/urls
```

Response:

```json
[
  {
    "id": 1,
    "original_url": "https://google.com",
    "short_code": "a8Kx92",
    "clicks": 12
  }
]
```

---

## Redirect

```http
GET /<short_code>
```

Example:

```text
GET /a8Kx92
```

Flow:

```text
/a8Kx92
    │
    ▼
Find short_code in DB
    │
    ▼
Increment clicks
    │
    ▼
Get original_url
    │
    ▼
HTTP 302 Redirect
    │
    ▼
https://google.com
```

---

## Delete URL

```http
DELETE /api/urls/<id>
```

Example:

```http
DELETE /api/urls/1
```

---

# 6. URL Creation Flow

```text
User enters URL
       │
       ▼
JavaScript
       │
       │ POST /api/shorten
       ▼
Flask
       │
       ▼
Validate URL
       │
       ▼
Generate short code
       │
       ▼
Check code uniqueness
       │
       ▼
Save to SQLite
       │
       ▼
Return short URL
       │
       ▼
Display to user
```

Example:

```text
https://youtube.com/watch?v=123
                 │
                 ▼
            "a8Kx92"
                 │
                 ▼
http://localhost:5000/a8Kx92
```

---

# 7. Short Code Generation

For the MVP, generate a random 6-character code.

```python
import random
import string

def generate_code():
    characters = string.ascii_letters + string.digits

    return ''.join(
        random.choices(characters, k=6)
    )
```

Example:

```text
a8Kx92
X72LmQ
p91QaZ
```

Before saving:

```text
Generate code
     │
     ▼
Does it already exist?
   /       \
 YES        NO
  │          │
  ▼          ▼
Generate    Save
again
```

---

# 8. Flask Architecture

Keep `app.py` simple for the first version.

```python
from flask import Flask, request, jsonify, redirect
from models import db, URL

app = Flask(__name__)

# Database configuration

# Routes

# Run application
```

Routes:

```text
POST   /api/shorten
GET    /api/urls
DELETE /api/urls/<id>
GET    /<short_code>
```

---

# 9. Frontend Architecture

```text
index.html
     │
     ├── URL input
     ├── Shorten button
     │
     └── URL list
             │
             ├── Original URL
             ├── Short URL
             ├── Click count
             └── Delete button
```

JavaScript communicates with Flask:

```javascript
fetch("/api/shorten", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        url: input.value
    })
});
```

---

# 10. Requirements

Since you're **not using a virtual environment**, install globally:

```bash
pip3 install flask flask-sqlalchemy
```

`requirements.txt`:

```text
Flask
Flask-SQLAlchemy
```

---

# 11. Running the Application

```bash
python3 app.py
```

Then open:

```text
http://localhost:5000
```

---

# 12. MVP Scope

### Must Have

* [ ] Create short URL
* [ ] Store URL in SQLite
* [ ] Generate unique short code
* [ ] Redirect short URL
* [ ] Track click count
* [ ] Display created URLs
* [ ] Delete URL

### Don't Build Yet

* Authentication
* Redis
* PostgreSQL
* Docker
* Rate limiting
* QR codes
* Custom aliases
* Analytics dashboard
* URL expiration
* Microservices

Those can be **Phase 2** features.

---

# 13. Final Architecture

```text
                    ┌──────────────┐
                    │    User      │
                    └──────┬───────┘
                           │
                           ▼
                    ┌──────────────┐
                    │ HTML + JS    │
                    └──────┬───────┘
                           │
                      HTTP Requests
                           │
                           ▼
              ┌────────────────────────┐
              │        Flask           │
              │                        │
              │  /api/shorten          │
              │  /api/urls             │
              │  /api/urls/<id>        │
              │  /<short_code>         │
              └───────────┬────────────┘
                          │
                     SQLAlchemy
                          │
                          ▼
                  ┌───────────────┐
                  │    SQLite     │
                  │               │
                  │     urls      │
                  └───────────────┘
```

This is a **clean enough architecture for a 2-hour project**, while still being something you can confidently explain in a Flask/backend interview.
