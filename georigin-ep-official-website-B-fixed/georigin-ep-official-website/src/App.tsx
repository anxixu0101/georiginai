import { lazy, Suspense, useEffect } from "react";
import { Outlet, Routes, Route } from "react-router";
import Layout from "@/components/Layout";

const Games = lazy(() => import("@/pages/Games"));
const Devlog = lazy(() => import("@/pages/Devlog"));
const Post = lazy(() => import("@/pages/Post"));

function ReturnHome() {
  useEffect(() => {
    window.location.replace("/");
  }, []);
  return <a href="/">GeOrigin home</a>;
}

export default function App() {
  return (
    <Routes>
      <Route
        element={
          <Layout>
            <Suspense
              fallback={
                <p role="status" className="px-6 py-24 text-center">
                  Loading…
                </p>
              }
            >
              <Outlet />
            </Suspense>
          </Layout>
        }
      >
        <Route path="/games" element={<Games />} />
        <Route path="/devlog" element={<Devlog />} />
        <Route path="/devlog/:slug" element={<Post />} />
      </Route>
      <Route path="*" element={<ReturnHome />} />
    </Routes>
  );
}
