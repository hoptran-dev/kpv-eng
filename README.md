# Horae & Verbum — Catholic Liturgical Reader

A serene, mobile-first web app for praying the **Liturgy of the Hours (Divine Office)** and reading the **Daily Mass Readings** in English, with parallel Vietnamese translations, interlinear IPA transcription, tap-to-lookup vocabulary, and full typography customization.

## GitHub Actions & GitHub Pages

A workflow is included at `.github/workflows/deploy.yml` to automatically run unit tests, type-check, build, and deploy the frontend to GitHub Pages when pushed to `main` or `master`:

1. Push the repository to GitHub.
2. In your repository on GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab to watch the workflow run (or trigger it manually with **Run workflow**).

> Note: GitHub Pages hosts static frontend files only. For live Gemini API routes (`/api/*` for daily readings, Vietnamese translation, IPA, and dictionary lookup), run the Express server on a Node.js host with `GEMINI_API_KEY` set in its environment.

## Running Locally (Full-Stack)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   GEMINI_API_KEY="your_api_key_here"
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Running Tests

```bash
npx tsx --test src/utils/liturgy.test.ts src/utils/tokenizer.test.ts
```

## Production Build

```bash
npm run build
NODE_ENV=production npm start
```
