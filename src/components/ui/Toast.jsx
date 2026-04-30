// components/Toast.jsx
import { useState } from "react";

export default function Toast({ title, message, type = "info" }) {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const baseStyle =
    "fixed bottom-5 right-5 max-w-sm w-full px-4 py-3 rounded-lg shadow-lg flex gap-3 z-50";

  const themes = {
    info: "bg-blue-900/90 text-blue-100 border border-blue-700",
    success: "bg-emerald-900/90 text-emerald-100 border border-emerald-700",
    error: "bg-rose-900/90 text-rose-100 border border-rose-700",
    warning: "bg-amber-900/90 text-amber-100 border border-amber-700",
  };

  return (
    <div className={`${baseStyle} ${themes[type]}`}>
      <div className="flex-1">
        {title && (
          <div className="font-semibold text-sm mb-1">{title}</div>
        )}
        <div className="text-sm opacity-90">{message}</div>
      </div>

      <button
        onClick={() => setVisible(false)}
        className="text-blue-300 hover:text-white transition text-sm"
      >
        ✕
      </button>
    </div>
  );
}