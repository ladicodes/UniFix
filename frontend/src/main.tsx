import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "@/app";
import "@/styles/globals.css";

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Built pages arrive as finished HTML; the dev server sends an empty one.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
