"use client";

import Link from "next/link";
import { Calendar, MapPin, Trophy, User, Users } from "lucide-react";
import { CATEGORY_CONFIG, STATUS_CONFIG } from "@/lib/utils";
import type { SchoolEvent } from "@/types/models";

interface EventCardProps {
  event: SchoolEvent;
  isOwnedByMe?: boolean;
  manageHref?: string;
}

export default function EventCard({
  event,
  isOwnedByMe = false,
  manageHref
}: EventCardProps) {
  const cat = CATEGORY_CONFIG[event.category] || CATEGORY_CONFIG.SPORTS;
  const st = STATUS_CONFIG[event.status] || STATUS_CONFIG.OPEN;
  const unit = event.registrationType === "TEAM" ? "đội" : "bạn";

  const pct = Math.min(
    100,
    Math.round((event.confirmedCount / Math.max(1, event.maxSlots)) * 100)
  );
  const remaining = Math.max(0, event.maxSlots - event.confirmedCount);

  const barColor =
    pct >= 100
      ? "bg-rose-500"
      : pct >= 80
      ? "bg-orange-500"
      : "bg-emerald-500";

  const textCounterColor =
    pct >= 100
      ? "text-rose-600"
      : pct >= 80
      ? "text-orange-600"
      : "text-emerald-600";

  const gradesLabel =
    event.targetGrades.length === 4
      ? "Khối 6 – 9"
      : `Khối ${event.targetGrades.join(", ")}`;

  const topWinner =
    event.status === "PUBLISHED" && event.results.length > 0
      ? [...event.results].sort((a, b) => a.rank - b.rank)[0]
      : null;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      {/* Header Gradient */}
      <div
        className={`bg-gradient-to-r ${cat.bannerGradient} px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-2`}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
          <span>{cat.emoji}</span>
          <span>{cat.label}</span>
        </span>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
          {event.registrationType === "TEAM" ? (
            <Users className="h-3.5 w-3.5" />
          ) : (
            <User className="h-3.5 w-3.5" />
          )}
          <span>
            {event.registrationType === "TEAM" ? "Theo đội" : "Cá nhân"} ·{" "}
            {gradesLabel}
          </span>
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3.5 p-5">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${st.badgeClass}`}
            >
              {event.status === "PUBLISHED" && "🏆 "}
              {st.label}
            </span>
            {isOwnedByMe && (
              <span className="inline-flex items-center rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-bold text-violet-700">
                📌 Hoạt động của tôi
              </span>
            )}
          </div>

          <Link
            href={`/events/${event.id}`}
            className="line-clamp-2 text-lg font-extrabold leading-snug text-slate-900 transition group-hover:text-blue-600"
          >
            {event.title}
          </Link>
        </div>

        <div className="space-y-1.5 text-xs text-slate-600 sm:text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.eventDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.location}</span>
          </div>
          <div className="text-xs text-slate-500">
            👩‍🏫 Phụ trách:{" "}
            <strong className="font-semibold text-slate-700">
              {event.teacherName}
            </strong>{" "}
            ({event.teacherDept})
          </div>
        </div>

        {/* Winner Highlight Box */}
        {topWinner && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950">
            <div className="flex items-center gap-1.5 font-bold text-amber-800">
              <Trophy className="h-4 w-4 text-amber-600" />
              <span>
                {topWinner.title}: {topWinner.winnerName} ({topWinner.className})
              </span>
            </div>
            {event.results.length > 1 && (
              <div className="mt-0.5 text-amber-700">
                Cùng {event.results.length - 1} giải thưởng vinh danh khác
              </div>
            )}
          </div>
        )}

        {/* Real-time Registration Progress */}
        <div className="mt-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
            <span>
              Đã đăng ký:{" "}
              <span className={`${textCounterColor} tabular-nums`}>
                {event.confirmedCount}/{event.maxSlots} {unit}
              </span>
            </span>
            <span className="text-slate-500 tabular-nums">
              {event.waitlistCount > 0
                ? `+${event.waitlistCount} dự bị`
                : event.status === "OPEN" && remaining > 0
                ? `Còn ${remaining} chỗ`
                : `${pct}%`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
        <span className="text-xs text-slate-500">
          {event.maxPerClass
            ? `Tối đa ${event.maxPerClass} ${unit}/lớp`
            : "Mở tự do các lớp"}
        </span>

        <div className="flex items-center gap-2">
          {manageHref && (
            <Link
              href={manageHref}
              className="rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700 transition hover:bg-violet-100"
            >
              ⚙️ Quản lý
            </Link>
          )}
          <Link
            href={`/events/${event.id}`}
            className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
          >
            {event.status === "PUBLISHED"
              ? "🏆 Xem Kết Quả"
              : event.status === "CLOSED"
              ? "Xem danh sách"
              : event.confirmedCount >= event.maxSlots && event.allowWaitlist
              ? "Đăng ký Dự bị"
              : "Đăng ký ngay"}
          </Link>
        </div>
      </div>
    </article>
  );
}
