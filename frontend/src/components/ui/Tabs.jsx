export default function Tabs({ tabs = [], activeTab, onChange }) {
  return (
    <div className="inline-flex flex-wrap gap-1.5 bg-fog p-1 border-2 border-ink rounded">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`px-3 py-1 text-xs font-mono font-bold uppercase tracking-wider rounded border transition ${
            activeTab === tab.id
              ? "bg-sky text-white border-[#3B82F6] shadow-blue-sm"
              : "bg-transparent text-mid border-transparent hover:text-ink hover:bg-paper"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
