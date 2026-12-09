import { useEffect } from "react";
import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import { Collection } from "./components/Collection";
import { Footer } from "./components/Footer";
import { Generator } from "./components/Generator";
import { Header } from "./components/Header";
import { SparkField } from "./components/SparkField";

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return null;
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <SparkField />
      <div className="app-shell">
        <a className="skip" href="#content">
          Skip to content
        </a>
        <Header />
        <main id="content">
          <Routes>
            <Route path="/" element={<Collection />} />
            <Route path="/forge" element={<Generator />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </HashRouter>
  );
}
