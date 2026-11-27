# Claude Architect Prep

A static quiz app (HTML/CSS/JS only) for the 191 CCA-F practice questions.

- **Practice** – random order, pick an answer, see right/wrong plus the explanation. Pools: all / not attempted / wrong ones.
- **Search** – type any words you remember (all words must match) or a question number (`42`, `#42`, `q42`), then click a result to open it.
- **Progress** – saved in your browser's localStorage.
- **Key phrases** – the parts of each question that decide the answer are underlined (edit `keys.js` to change them).

Run locally: open `index.html` in a browser (no server needed).

## Deploy to GitHub Pages
1. Create an empty repo on github.com (e.g. `claude-architect-quiz`).
2. `git remote add origin https://github.com/<you>/claude-architect-quiz.git && git push -u origin main`
3. Repo → Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.

## Deploy to Render
New → Static Site → connect the repo → Build command: *(empty)* → Publish directory: `.`
