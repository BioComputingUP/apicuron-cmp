---
name: cmp-dashboard-architecture
description: Architectural guidelines for the dashboard components and authentication.
---

# Dashboard Architecture Guidelines

## 1. Smart / Dumb Component Pattern
- The Dashboard UI leverages the Container / Presenter (Smart / Dumb) component pattern.
- **DashboardComponent (Smart)**: Injects services (like `AuthService`), manages state, and orchestrates actions (like routing on logout).
- **NavbarComponent & SidebarComponent (Dumb)**: Presentational components that receive data via `@Input()` and emit events via `@Output()` (e.g., `(logout)="onLogout()"`). They do not directly depend on `AuthService` or `Router`.

## 2. Authentication Management
- All authentication state is centrally managed by the `AuthService`.
- Use `AuthService.login()` for authenticating users.
- Use `AuthService.logout()` to safely clear the user session.
- Guards and UI components must rely on `AuthService` rather than accessing `localStorage` directly.
