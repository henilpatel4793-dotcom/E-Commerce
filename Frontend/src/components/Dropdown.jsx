import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

// Reusable dropdown: closes on outside-click and when an item is clicked.
export default function Dropdown({ trigger, triggerClassName = "", children, width = "w-52" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((v) => !v)} className={triggerClassName}>
        {trigger}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onClick={() => setOpen(false)}
            className={`absolute right-0 z-50 mt-2 ${width} overflow-hidden rounded-xl border border-slate-100 bg-white shadow-lg`}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
