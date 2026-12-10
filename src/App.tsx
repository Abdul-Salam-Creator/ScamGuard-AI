import { lazy, Suspense, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toasts } from "./components/Toasts";
import type { ToastMessage } from "./types";

const AppShell = lazy(() => import("./components/AppShell").then((module) => ({ default: module.AppShell })));
const Dashboard = lazy(() => import("./pages/Dashboard").then((module) => ({ default: module.Dashboard })));
const History = lazy(() => import("./pages/History").then((module) => ({ default: module.History })));
const Insights = lazy(() => import("./pages/Insights").then((module) => ({ default: module.Insights })));
const Landing = lazy(() => import("./pages/Landing").then((module) => ({ default: module.Landing })));
const Scanner = lazy(() => import("./pages/Scanner").then((module) => ({ default: module.Scanner })));
const Settings = lazy(() => import("./pages/Settings").then((module) => ({ default: module.Settings })));

export default function App() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const location = useLocation();

  useEffect(() => {
    document.documentElement.classList.toggle("theme-light", localStorage.getItem("scamguard-theme") === "light");
  }, []);

  function notify(message: string, type: ToastMessage["type"] = "info") {
    const id = Date.now();
    setToasts((current) => [...current, { id, message, type }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4000);
  }

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div key={location.pathname} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.18 }}>
          <Suspense fallback={<div className="route-loading" role="status">Loading ScamGuard…</div>}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/app" element={<AppShell />}>
                <Route index element={<Dashboard />} />
                <Route path="scanner" element={<Scanner notify={notify} />} />
                <Route path="history" element={<History notify={notify} />} />
                <Route path="insights" element={<Insights />} />
                <Route path="settings" element={<Settings notify={notify} />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
      <Toasts items={toasts} dismiss={(id) => setToasts((current) => current.filter((toast) => toast.id !== id))} />
    </>
  );
}
