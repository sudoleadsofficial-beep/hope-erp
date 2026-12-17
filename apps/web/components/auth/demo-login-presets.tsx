'use client';

type DemoPreset = {
  role: string;
  name: string;
  email: string;
  badge: string;
};

/**
 * Local standalone Demo Mode presets only.
 * Loaded strictly when NEXT_PUBLIC_DEMO_MODE !== "false" so this module is
 * eliminated from production JavaScript bundles.
 * DemoStore authenticates by role/email in browser memory and never requires
 * or stores real database passwords.
 */
const DEMO_PRESETS: DemoPreset[] = [
  { role: 'Admin', name: 'Dr. Zeeshan Malik', email: 'admin@zmhospital.com', badge: 'Full Access' },
  { role: 'Doctor', name: 'Dr. Muhammad Tariq', email: 'dr.tariq@zmhospital.com', badge: 'Clinical & OPD' },
  { role: 'Receptionist', name: 'Fatima Noor', email: 'fatima.noor@zmhospital.com', badge: 'Front Desk' },
  { role: 'Pharmacist', name: 'Bilal Ahmed', email: 'bilal.ahmed@zmhospital.com', badge: 'Pharmacy & Dispensing' },
  { role: 'Staff', name: 'Hamza Farooq', email: 'hamza.farooq@zmhospital.com', badge: 'Ward Operations' },
];

export function DemoLoginPresets({
  selectedEmail,
  isLoading,
  onSelectPreset,
}: {
  selectedEmail: string;
  isLoading: boolean;
  onSelectPreset: (email: string) => void;
}) {
  return (
    <div className="mt-5 pt-4 border-t border-[#E2E8F0]">
      <p className="text-xs font-semibold text-[#263548] mb-2 flex items-center justify-between">
        <span>Quick Demo Role Login:</span>
        <span className="text-[10px] text-[#718096] font-normal">Click to sign in</span>
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {DEMO_PRESETS.map((p) => (
          <button
            key={p.role}
            type="button"
            onClick={() => onSelectPreset(p.email)}
            disabled={isLoading}
            className={`text-left p-2 rounded-lg border text-xs transition ${
              selectedEmail === p.email
                ? 'border-[#2457A7] bg-[#EAF2FB] font-semibold text-[#2457A7]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F0F5FA] text-[#263548]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium">{p.role}</span>
              <span className="text-[10px] text-[#718096]">{p.badge}</span>
            </div>
            <div className="text-[10px] text-[#718096] truncate mt-0.5">{p.email}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
