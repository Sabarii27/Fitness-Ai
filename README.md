# FitAI

AI mode: set GEMINI_API_KEY in backend/.env. Left empty, the app runs in a labelled mock mode.

Chat history: Opening AI chat starts a fresh conversation. Previous conversations remain available in the history list.

Needs Node.js 22 or newer (`node -v`).

## Run it (two terminals in VS Code)
Terminal 1:

    cd backend
    npm install
    copy .env.example .env
    notepad .env
    npm run dev

In `.env`, set MONGODB_URI (Atlas > Connect > Drivers) and JWT_SECRET. Generate a secret with:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

In Atlas, add your IP under Network Access.

Terminal 2:

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173

## Test in Postman
JSON body for register: {"name":"Asha","email":"asha@example.com","password":"password123"}

| Request | Expect |
|---|---|
| POST http://localhost:5000/api/auth/register | 201 |
| Same request again | 409 |
| POST /api/auth/login with a wrong password | 401 |
| POST /api/auth/login with the right password | 200 and a cookie |
| GET /api/auth/me | 200 |
| POST /api/auth/logout, then GET /api/auth/me | 401 |

## Why an HttpOnly cookie
Page scripts cannot read the token, which limits theft through injected scripts. Cookies are sent automatically, so SameSite=Lax is set to reduce cross-site request forgery. When deploying, route /api through a Vercel rewrite to Render so both share one site.
