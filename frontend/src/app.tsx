import { Suspense } from "react";
import { Route, Routes } from "react-router";
import { MotionRoot } from "@/components/motion";
import { TopBar } from "@/components/nav";
import { Calls } from "@/components/call";
import { Arrive } from "@/components/arrive";
import NotFound from "@/pages/not-found";
import { ROUTES } from "@/routes";

export function App() {
  return (
    <MotionRoot>
      <TopBar />
      <Calls />
      <Suspense fallback={<main className="min-h-svh bg-ground" />}>
        <Routes>
          {ROUTES.map(({ path, View }) => <Route key={path} path={path} element={<View />} />)}
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Arrive />
      </Suspense>
    </MotionRoot>
  );
}
