import { categorySchema } from "@sendquest/shared/pack";
import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
} from "@tanstack/react-router";
import { z } from "zod";
import { RouteError, RouteNotFound, RoutePending } from "./RouteStatus.tsx";

const rootRoute = createRootRoute({
  component: Outlet,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  pendingComponent: RoutePending,
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: lazyRouteComponent(() => import("../features/home/HomeScreen.tsx"), "HomeScreen"),
});

const playSearch = z.object({
  tab: z.enum(["pair", "map", "brief", "progress"]).catch("map"),
  q: z.string().optional().catch(undefined),
  cat: categorySchema.optional().catch(undefined),
});

const playRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/play/$id",
  validateSearch: playSearch,
  component: lazyRouteComponent(() => import("../features/play/PlayScreen.tsx"), "PlayScreen"),
  errorComponent: RouteError,
});

const newRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/new",
  component: lazyRouteComponent(
    () => import("../features/editor/EditorScreen.tsx"),
    "NewPackScreen",
  ),
  errorComponent: RouteError,
});

const editRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/edit/$id",
  validateSearch: z.object({ created: z.boolean().optional().catch(undefined) }),
  component: lazyRouteComponent(
    () => import("../features/editor/EditorScreen.tsx"),
    "EditPackScreen",
  ),
  errorComponent: RouteError,
});

export const router = createRouter({
  routeTree: rootRoute.addChildren([homeRoute, playRoute, newRoute, editRoute]),
  defaultPendingMs: 150,
});

// why: TanStack Router's documented way to type links and params app-wide,
// https://tanstack.com/router/latest/docs/framework/react/guide/type-safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
