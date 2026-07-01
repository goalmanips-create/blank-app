import { Link } from "react-router-dom";
export default function NotFoundPage() {
  return (
    <div className="mv-container py-32 text-center">
      <div className="text-6xl font-extrabold tracking-tight text-slate-900">404</div>
      <p className="text-slate-500 mt-3">This page doesn’t exist in the Molvix lab.</p>
      <Link to="/" className="mv-btn-primary mt-8 inline-flex">Back home</Link>
    </div>
  );
}
