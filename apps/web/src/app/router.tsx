import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";

const rootRoute = createRootRoute({ component: Outlet });

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => <main className="p-8 font-display text-3xl uppercase">Sendquest</main>,
});

export const router = createRouter({
  routeTree: rootRoute.addChildren([homeRoute]),
});

// why: TanStack Router's documented way to type links and params app-wide,
// https://tanstack.com/router/latest/docs/framework/react/guide/type-safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
