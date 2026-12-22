# Horae & Verbum — Catholic Liturgical Reader

A serene, mobile-first web app for praying the **Liturgy of the Hours (Divine Office)** and reading the **Daily Mass Readings** in English, with parallel Vietnamese translations, interlinear IPA transcription, tap-to-lookup vocabulary, and full typography customization.

## Running Locally (Full-Stack)

Because the app fetches grounded liturgical content, translations, IPA, and dictionary lookups through server-side Express routes (`/api/*`), run it with Node.js rather than static-only hosting (such as GitHub Pages alone):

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
