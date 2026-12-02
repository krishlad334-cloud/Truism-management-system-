import { useState } from 'react';

function getStrengthMeta(password) {
  if (!password) return null;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 8) {
    return { label: 'Too short (min 8 chars)', barClass: 'w-1/4 bg-rose-500', textClass: 'text-rose-600' };
  }
  if (score <= 2) {
    return { label: 'Fair strength', barClass: 'w-2/4 bg-amber-500', textClass: 'text-amber-700' };
  }
  if (score === 3) {
    return { label: 'Good strength', barClass: 'w-3/4 bg-cyan-500', textClass: 'text-cyan-700' };
  }
  return { label: 'Strong password', barClass: 'w-full bg-teal-600', textClass: 'text-teal-700' };
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder = '••••••••',
  required = true,
  minLength,
  showStrength = false,
  autoComplete,
}) {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? getStrengthMeta(value) : null;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-bold uppercase tracking-wider text-slate-600"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-4 pr-12 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-500/15 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-200/70 hover:text-teal-700 transition-colors cursor-pointer"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {strength && (
        <div className="space-y-1 pt-0.5">
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-300 ${strength.barClass}`} />
          </div>
          <p className={`text-[11px] font-semibold ${strength.textClass}`}>{strength.label}</p>
        </div>
      )}
    </div>
  );
}
