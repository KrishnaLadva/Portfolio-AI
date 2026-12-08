import { PartyPopper } from 'lucide-react';
import { isBirthdayDate } from '../utils/birthdayLogic';

interface BirthdayBadgeProps {
  date?: Date;
  className?: string;
}

export default function BirthdayBadge({ date, className = '' }: BirthdayBadgeProps) {
  const currentDate = date ?? new Date();

  if (!isBirthdayDate(currentDate)) {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="Birthday celebration — 25 September"
      className={`inline-flex items-center gap-2 rounded-lg border border-[#29212b] bg-[#fff19e] px-3 py-1.5 text-xs font-semibold text-[#29212b] shadow-[3px_3px_0px_0px_#7e2853] -rotate-1 whitespace-nowrap shrink-0 ${className}`.trim()}
    >
      <PartyPopper className="h-4 w-4 shrink-0 text-[#7e2853]" aria-hidden="true" />
      <span>Birthday</span>
      <span aria-hidden="true" className="text-[#524656]">
        ·
      </span>
      <span className="font-handwritten text-base font-semibold leading-none text-[#7e2853]">
        25 Sep!
      </span>
    </div>
  );
}
