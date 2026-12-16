import { useState, useRef, useEffect } from "react";
import { HiCheck } from "react-icons/hi";
import { IoChevronDownOutline } from "react-icons/io5";

const options = ["Startup MVP", "SaaS Platform", "Portfolio", "Redesign"];

export default function CustomSelect({
  selected,
  onSelect,
  id,
}: {
  selected: string;
  onSelect: (value: string) => void;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div ref={ref} onKeyDown={handleKeyDown} className="relative w-full">
      {/* Trigger */}
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between
                   bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10
                   rounded-xl px-4 py-3
                   hover:bg-slate-200/60 dark:hover:bg-white/10
                   focus:outline-none focus:border-indigo-500 dark:focus:border-white/30
                   transition-all duration-200"
      >
        <span className={selected ? "text-slate-900 dark:text-white" : "text-slate-400 dark:text-white/50"}>
          {selected || "What are we building?"}
        </span>

        <IoChevronDownOutline
          size={18}
          className={`text-slate-400 dark:text-white/60 transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown */}
      <div
        role="listbox"
        aria-hidden={!open}
        className={`absolute left-0 mt-2 w-full
                    rounded-xl border border-slate-200 dark:border-white/10
                    bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl
                    shadow-2xl overflow-hidden
                    transform transition-all duration-200 origin-top z-30
                    ${
                      open
                        ? "opacity-100 scale-100 translate-y-0 pointer-events-auto visible"
                        : "opacity-0 scale-95 -translate-y-2 pointer-events-none invisible"
                    }`}
      >
        {options.map((option) => {
          const isActive = selected === option;

          return (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={isActive}
              tabIndex={open ? 0 : -1}
              onClick={() => {
                onSelect(option);
                setOpen(false);
              }}
              className="w-full text-left flex items-center justify-between
                         px-4 py-3 cursor-pointer
                         text-slate-700 dark:text-white/80 hover:text-slate-900 dark:hover:text-white
                         hover:bg-slate-100 dark:hover:bg-white/10
                         focus:outline-none focus:bg-slate-100 dark:focus:bg-white/10
                         transition"
            >
              <span>{option}</span>

              {isActive && <HiCheck size={16} className="text-indigo-600 dark:text-white/70" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
