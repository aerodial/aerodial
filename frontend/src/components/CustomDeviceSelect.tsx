import { useState, useEffect, useRef } from "react";

export const CustomDeviceSelect = ({
  label,
  value,
  options,
  onChange,
  disabled,
  icon,
}: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      )
        setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption =
    options.find((o: any) => o.value === value) || options[0];

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-[12px] text-slate-500 dark:text-[#a1a1aa] mb-1.5 font-medium ml-1">
        {label}
      </label>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-3 py-2.5 text-sm bg-white dark:bg-[#09090b] border border-slate-200 dark:border-[#3f3f46] text-slate-900 dark:text-[#f4f4f5] rounded-lg transition-all outline-none ${
          disabled
            ? "opacity-50 cursor-not-allowed"
            : "hover:border-slate-300 dark:hover:border-[#52525b] focus:border-[#ec4899] dark:focus:border-[#ec4899] focus:shadow-[0_0_0_2px_rgba(236,72,153,0.15)] cursor-pointer"
        } ${isOpen ? "border-[#ec4899] dark:border-[#ec4899] shadow-[0_0_0_2px_rgba(236,72,153,0.15)]" : ""}`}
      >
        <div className="flex items-center gap-2.5 truncate">
          <span
            className={`flex-shrink-0 transition-colors ${isOpen ? "text-[#ec4899]" : "text-slate-400 dark:text-[#a1a1aa]"}`}
          >
            {icon}
          </span>
          <span className="truncate text-[13px]">{selectedOption?.label}</span>
        </div>
        <svg
          className={`w-3.5 h-3.5 text-slate-400 dark:text-[#a1a1aa] transition-transform duration-300 flex-shrink-0 ${isOpen ? "rotate-180 text-[#ec4899]" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-2 bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#3f3f46] rounded-lg shadow-xl dark:shadow-[0_15px_40px_rgba(0,0,0,0.8)] max-h-48 overflow-y-auto custom-scrollbar overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          {options.map((option: any) => (
            <div
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`px-3 py-2.5 text-[13px] cursor-pointer transition-colors flex items-center gap-2.5 ${
                value === option.value
                  ? "bg-[#ec4899]/10 text-[#ec4899]"
                  : "text-slate-600 dark:text-[#d4d4d8] hover:bg-slate-50 dark:hover:bg-[#27272a] hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${value === option.value ? "bg-[#ec4899] shadow-[0_0_8px_rgba(236,72,153,0.8)]" : "bg-transparent"}`}
              ></span>
              <span className="truncate">{option.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};