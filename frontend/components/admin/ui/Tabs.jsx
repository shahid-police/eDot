// Simple controlled tab list (gold underline on the active tab) - the caller owns which panel is
// shown for the active value, this only renders the row of buttons.
export default function Tabs({ tabs, active, onChange }) {
  return (
    <div className="tw:mb-4 tw:flex tw:flex-wrap tw:gap-1 tw:border-b tw:border-admin-border">
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onChange(t)}
          className={`tw:-mb-px tw:border-b-2 tw:px-3 tw:py-2 tw:text-sm tw:font-medium tw:transition-colors ${
            active === t
              ? "tw:border-gold tw:text-chocolate"
              : "tw:border-transparent tw:text-text-secondary tw:hover:text-text-primary"
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
