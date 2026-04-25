# Testiq — Software Testing Management Platform

A premium Angular 17 web application demo for managing test cases, suites and
artifacts. Built with standalone components, reactive forms, route guards and
a Web3-inspired glassmorphism UI.

## ✨ Features

- **Login** with dummy credentials (validated against a local auth service).
- **Dashboard** with 5 stat cards, activity table, execution progress and updates.
- **Test Cases** page with search, filter, modal CRUD (add / delete) and seeded data.
- **Test Set / Custom / Repository** placeholder pages with future-ready UI.
- **Auth guard** protecting all `/dashboard/*` routes.
- **Toast notifications** for success/error feedback.
- Fully **responsive** (desktop / tablet / mobile).

## 🔐 Demo Credentials

```
Email:    admin@test.com
Password: admin123
```

## 🚀 Getting Started

```bash
npm install
npm start
```

<!-- Then open [http://localhost:4200](http://localhost:4200). -->

## 🧱 Tech Stack

- Angular 17 (Standalone components, Signals)
- TypeScript
- SCSS
- Reactive Forms
- Angular Router

## 📁 Project Structure

```
src/
├── app/
│   ├── app.component.ts
│   ├── app.config.ts
│   ├── app.routes.ts
│   ├── core/
│   │   ├── guards/auth.guard.ts
│   │   └── services/
│   │       ├── auth.service.ts
│   │       ├── test-case.service.ts
│   │       └── toast.service.ts
│   ├── features/
│   │   ├── auth/login/
│   │   └── dashboard/
│   │       ├── dashboard-layout/
│   │       ├── dashboard-home/
│   │       ├── test-cases/
│   │       │   └── test-case-modal/
│   │       ├── test-set/
│   │       ├── custom/
│   │       └── repository/
│   └── shared/
│       ├── components/
│       │   ├── header/
│       │   ├── sidebar/
│       │   ├── stat-card/
│       │   └── toast/
│       └── models/test-case.model.ts
├── index.html
├── main.ts
└── styles.scss
```

## 📜 License

MIT — feel free to use this as a starting point for your own QA tooling.
