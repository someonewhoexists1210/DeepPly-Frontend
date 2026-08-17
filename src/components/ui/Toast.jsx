// components/Toast.jsx
import { useState } from "react";

export default function Toast({ title, message, type = "info" }) {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const baseStyle =
    "fixed bottom-5 right-5 max-w-sm w-full px-4 py-3 rounded-md shadow-lg flex gap-3 z-50 border border-1-2 bg-zinc-900 shadow-black/40";

  const themes = {
    info: "border-1-blue-500",
    success: "border-1-emerald-500",
    error: "border-1-rose-500",
    warning: "border-1-amber-500",
  };

  return (
    <div className={`${baseStyle} ${themes[type]}`}>
      <div className="flex-1">
        {title && (
          <div className="font-medium text-zinc-100 text-sm mb-0.5">{title}</div>
        )}
        <div className="text-sm text-zinc-400">{message}</div>
      </div>

      <button
        onClick={() => setVisible(false)}
        className="self-start text-zinc-500 hover:text-zinc-200 transition-colors"
      >
        ✕
      </button>
    </div>
  );
}