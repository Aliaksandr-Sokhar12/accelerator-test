# Training Sessions Workspace

Onboarding task TASK-001 for the Frontend Accelerator: a trainer can view training sessions loaded from a mock API, filter them by status, and create a new session.

Stack: React 19, TypeScript, Vite, MSW (mock API), Vitest + Testing Library.

## Run

```bash
npm install
npm run dev     # http://localhost:5173
```

The mock API (MSW) is enabled only in dev mode. `npm run preview` has no backend and shows the load error state.

## Check

```bash
npm test        # behavior tests (filter, create)
npm run lint
npm run build
```

## Mock errors (dev only)

- `/?mockError=list`: the first list request fails, so you can check the error state and `Retry`.
- `/?mockError=create`: the first create request fails, so you can check the form error and resubmit.

## Task artifacts

`tasks/TASK-001/` contains:

- `requirements.md`
- `implementation-plan.md`
- `review.md`
- `verification.md`
- `workflow-log.md`
