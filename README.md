# Openshellf

Build a web app called OpenShelf for practicing business case studies.

VERSION 1 ONLY:

1. Home page: a clean grid of case study cards (title, company, industry, difficulty). Only I (the owner) can add or edit cases, using a simple admin login. Visitors cannot upload.

2. Case page: shows the full case (background, problem, key numbers, competitors, source links) with two tabs: "Practice" and "Ask a doubt".

3. Practice tab: an AI chatbot that acts as a case interviewer.

- Use only the case text plus general business knowledge.

- Ask ONE question at a time, in this order: clarify the problem, market, competitors, key numbers, recommendation.

- Challenge vague answers with a follow-up before moving on.

- Show progress (question X of 8).

- After 6 to 8 questions, give a score out of 100 with strengths, gaps and one thing to improve.

4. Ask a doubt tab: a chatbot that explains concepts (like market size or unit economics) in simple language, using the case as the example. If the case does not contain the answer, it says so and does not guess.

5. Store cases in a database so I can add more later. Make it mobile friendly with a clean, modern design.

DO NOT BUILD YET: public accounts, certificates, public uploads, AI summaries. Structure the code so these can be added later.

Add one sample case: [paste your case here]

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://openshellf.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6626626d-6564-46f1-9c2b-8c5afa31021c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
