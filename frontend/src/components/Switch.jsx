export const Switch = ({ checked = false, onChange, id, disabled = false }) => {
  return (
    <label
      htmlFor={id}
      className={`relative inline-flex items-center align-middle ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
        className="sr-only peer"
      />
      <span
        aria-hidden="true"
        className="relative w-11 h-6 bg-gray-200 rounded-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-sky-300 peer-checked:bg-sky-500 peer-checked:after:translate-x-full peer-checked:after:border-white"
      />
    </label>
  );
};
