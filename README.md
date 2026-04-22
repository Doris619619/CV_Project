# CV_Project

A small Next.js app that uploads a resume PDF, optionally accepts a job description, and generates likely interview questions through your model API.

## Setup

1. Copy `.env.example` to `.env.local`.
2. Fill in:
   - `CLOD_BASE_URL`
   - `CLOD_MODEL`
   - `CLOD_API_KEY`
3. Install dependencies:

```bash
npm install
```

4. Start the app:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000).

## Notes

- The backend expects an OpenAI-compatible chat completions endpoint at `CLOD_BASE_URL/chat/completions`.
- Supported input: one PDF file up to 10MB.
- If you set environment variables with `setx`, restart the terminal or Cursor so the app can see the new values.