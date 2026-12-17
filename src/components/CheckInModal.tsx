import { CalendarCheck2, Check, Sparkles, X } from 'lucide-react';
import { useMall } from '../store/MallContext';

const DAYS = [
  { day: 1, pts: 20 },
  { day: 2, pts: 20 },
  { day: 3, pts: 20 },
  { day: 4, pts: 20 },
  { day: 5, pts: 20 },
  { day: 6, pts: 20 },
  { day: 7, pts: 50 },
];

export function CheckInModal() {
  const { activeModal, setActiveModal, member, performCheckIn } = useMall();

  if (activeModal.type !== 'checkin') return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4 animate-fade-in"
      onClick={() => setActiveModal({ type: 'none' })}
    >
      <div
        className="w-full max-w-[340px] overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-gradient-to-r from-[#140B8C] to-[#2318BA] px-5 pt-5 pb-4 text-white">
          <button
            type="button"
            aria-label="关闭签到弹窗"
            onClick={() => setActiveModal({ type: 'none' })}
            className="absolute top-3 right-3 rounded-full p-1 text-white/70 hover:bg-white/10"
          >
            <X size={18} />
          </button>
          <div className="flex items-center gap-2 text-[#A9F92E]">
            <CalendarCheck2 size={18} />
            <span className="text-[12px] font-bold">每日签到领积分</span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-[28px] font-black">{member.points}</span>
            <span className="text-[11px] text-indigo-200">当前可用积分</span>
          </div>
          <p className="mt-1 text-[11px] text-indigo-200">
            已连续签到 {member.checkInStreak} 天 · 连签 7 天额外赠 50 积分
          </p>
        </div>

        <div className="p-4">
          <div className="grid grid-cols-7 gap-1.5">
            {DAYS.map(({ day, pts }) => {
              const done = day <= member.checkInStreak;
              const isNext = day === member.checkInStreak + 1 && !member.checkedInToday;
              return (
                <div
                  key={day}
                  className={`flex flex-col items-center rounded-lg py-2 text-center ${
                    done
                      ? 'bg-[#EEF1FF] text-[#140B8C]'
                      : isNext
                        ? 'bg-[#FFF1F2] text-[#E12B38] ring-1 ring-[#E12B38]'
                        : 'bg-[#F5F6F8] text-slate-400'
                  }`}
                >
                  <span className="text-[9px]">D{day}</span>
                  <span className="my-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[10px] font-bold shadow-2xs">
                    {done ? <Check size={11} strokeWidth={3} /> : `+${pts}`}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={member.checkedInToday}
            onClick={performCheckIn}
            className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-[13.5px] font-bold transition-transform active:scale-95 ${
              member.checkedInToday
                ? 'bg-slate-100 text-slate-400'
                : 'bg-[#E12B38] text-white shadow-xs'
            }`}
          >
            <Sparkles size={15} />
            {member.checkedInToday ? '今日已签到，明天继续' : '立即签到 +20 积分'}
          </button>

          <button
            type="button"
            onClick={() => setActiveModal({ type: 'points_mall' })}
            className="mt-2.5 w-full text-center text-[11.5px] font-medium text-[#140B8C]"
          >
            去积分商城兑换防雾喷剂 / 满减券 &gt;
          </button>
        </div>
      </div>
    </div>
  );
}
