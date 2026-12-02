"use client";

import { useEffect, useState } from "react";
import { Database, Plus, Save, ShieldCheck, Trash2, Users } from "lucide-react";
import {
  saveSchoolSettings,
  seedSampleEvents,
  subscribeAllTeachers,
  updateTeacherAccess
} from "@/lib/data-service";
import type { SchoolSettings, TeacherProfile } from "@/types/models";

interface SchoolConfigPanelProps {
  currentTeacher: TeacherProfile;
  settings: SchoolSettings;
  onNotify: (msg: string) => void;
}

export default function SchoolConfigPanel({
  currentTeacher,
  settings,
  onNotify
}: SchoolConfigPanelProps) {
  const isSuperAdmin = currentTeacher.role === "SUPER_ADMIN";
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [autoApprove, setAutoApprove] = useState(
    settings.autoApproveTeachers ?? true
  );
  const [newClassInputs, setNewClassInputs] = useState<Record<string, string>>({
    "6": "",
    "7": "",
    "8": "",
    "9": ""
  });
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSchoolName(settings.schoolName);
    setAutoApprove(settings.autoApproveTeachers ?? true);
  }, [settings]);

  useEffect(() => {
    return subscribeAllTeachers(setTeachers);
  }, []);

  async function handleSaveGeneral(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSaving(true);
    try {
      await saveSchoolSettings({
        ...settings,
        schoolName: schoolName.trim() || settings.schoolName,
        autoApproveTeachers: autoApprove
      });
      onNotify("✅ Đã lưu cấu hình chung toàn trường!");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddClass(e: React.FormEvent, gradeKey: string) {
    e.preventDefault();
    if (!isSuperAdmin) return;
    const raw = (newClassInputs[gradeKey] || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    if (!raw) return;

    const allExisting = Object.values(settings.grades || {}).flat();
    if (allExisting.includes(raw)) {
      onNotify(`⚠️ Lớp ${raw} đã tồn tại trong danh sách trường!`);
      return;
    }

    const nextGradeList = [...(settings.grades?.[gradeKey] || []), raw].sort(
      (a, b) => a.localeCompare(b, undefined, { numeric: true })
    );

    await saveSchoolSettings({
      ...settings,
      grades: {
        ...settings.grades,
        [gradeKey]: nextGradeList
      }
    });
    setNewClassInputs((prev) => ({ ...prev, [gradeKey]: "" }));
    onNotify(`✅ Đã thêm lớp ${raw} vào Khối ${gradeKey}!`);
  }

  async function handleRemoveClass(gradeKey: string, clsName: string) {
    if (!isSuperAdmin) return;
    const nextGradeList = (settings.grades?.[gradeKey] || []).filter(
      (c) => c !== clsName
    );
    await saveSchoolSettings({
      ...settings,
      grades: {
        ...settings.grades,
        [gradeKey]: nextGradeList
      }
    });
    onNotify(`🗑️ Đã xóa lớp ${clsName} khỏi Khối ${gradeKey}.`);
  }

  async function handleSeedSample() {
    if (!isSuperAdmin) return;
    await seedSampleEvents(currentTeacher);
    onNotify("🎉 Đã khởi tạo bộ hoạt động mẫu lên hệ thống!");
  }

  return (
    <div className="space-y-6">
      {!isSuperAdmin && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          💡 Bạn đang xem cấu hình ở chế độ Giáo viên bộ môn. Chỉ tài khoản{" "}
          <strong>Super Admin (Tổng phụ trách / BGH)</strong> mới có quyền thêm
          hoặc xóa danh sách lớp học và phân quyền giáo viên.
        </div>
      )}

      {/* 1. Cấu hình Danh sách Lớp học theo Khối 6 - 9 */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              🏫 Cấu Hình Danh Sách Lớp Học Toàn Trường (Khối 6 – 9)
            </h2>
            <p className="text-xs text-slate-500">
              Khi thêm hoặc bớt lớp tại đây, dropdown chọn lớp trên Form đăng ký
              của học sinh toàn trường sẽ cập nhật ngay lập tức.
            </p>
          </div>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={handleSeedSample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <Database className="h-3.5 w-3.5 text-violet-600" />
              Nạp / Khôi phục 4 sự kiện mẫu
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["6", "7", "8", "9"].map((g) => {
            const list = settings.grades?.[g] || [];
            return (
              <div
                key={g}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-slate-900">
                      Khối {g}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-500 border border-slate-200">
                      {list.length} lớp
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {list.map((cls) => (
                      <span
                        key={cls}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 shadow-sm"
                      >
                        {cls}
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => handleRemoveClass(g, cls)}
                            title={`Xóa lớp ${cls}`}
                            className="ml-0.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                {isSuperAdmin && (
                  <form
                    onSubmit={(e) => handleAddClass(e, g)}
                    className="flex gap-1.5 pt-2 border-t border-slate-200/70"
                  >
                    <input
                      type="text"
                      value={newClassInputs[g] || ""}
                      onChange={(e) =>
                        setNewClassInputs((prev) => ({
                          ...prev,
                          [g]: e.target.value
                        }))
                      }
                      placeholder={`VD: ${g}A${list.length + 1}`}
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-violet-600"
                    />
                    <button
                      type="submit"
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-700"
                    >
                      <Plus className="h-3.5 w-3.5" /> Thêm
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Cấu hình Tên trường & Quyền tự động kích hoạt GV */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="text-base font-extrabold text-slate-900">
          ⚙️ Thiết Lập Trường & Đăng Ký Giáo Viên
        </h3>
        <form
          onSubmit={handleSaveGeneral}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-end"
        >
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Tên trường hiển thị trên cổng
            </label>
            <input
              type="text"
              disabled={!isSuperAdmin}
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-violet-600 disabled:bg-slate-100"
            />
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              disabled={!isSuperAdmin}
              checked={autoApprove}
              onChange={(e) => setAutoApprove(e.target.checked)}
              className="h-4 w-4 accent-violet-600"
            />
            Cho phép giáo viên mới đăng ký được tạo hoạt động ngay (không chờ duyệt)
          </label>

          {isSuperAdmin && (
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-violet-700"
              >
                <Save className="h-4 w-4" />
                {saving ? "Đang lưu..." : "Lưu thiết lập chung"}
              </button>
            </div>
          )}
        </form>
      </section>

      {/* 3. Danh sách Tài khoản Giáo viên */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-violet-600" />
          <h3 className="text-base font-extrabold text-slate-900">
            Danh Sách Tài Khoản Thầy Cô ({teachers.length})
          </h3>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <th className="px-4 py-3 font-bold">Thầy / Cô</th>
                <th className="px-4 py-3 font-bold">Bộ môn / Chức vụ</th>
                <th className="px-4 py-3 font-bold">Vai trò</th>
                <th className="px-4 py-3 font-bold">Trạng thái</th>
                {isSuperAdmin && (
                  <th className="px-4 py-3 font-bold text-right">Phân quyền</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teachers.map((t) => (
                <tr key={t.uid}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{t.fullName}</div>
                    <div className="text-xs text-slate-500">{t.email}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{t.department}</td>
                  <td className="px-4 py-3">
                    {t.role === "SUPER_ADMIN" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-800">
                        <ShieldCheck className="h-3 w-3" /> Super Admin
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                        Giáo viên
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {t.active ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        Đang hoạt động
                      </span>
                    ) : (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                        Chờ duyệt / Khóa
                      </span>
                    )}
                  </td>
                  {isSuperAdmin && (
                    <td className="px-4 py-3 text-right space-x-1.5">
                      {t.uid !== currentTeacher.uid && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              updateTeacherAccess(t.uid, { active: !t.active })
                            }
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            {t.active ? "Tạm khóa" : "Kích hoạt"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateTeacherAccess(t.uid, {
                                role:
                                  t.role === "SUPER_ADMIN"
                                    ? "TEACHER"
                                    : "SUPER_ADMIN"
                              })
                            }
                            className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-700 hover:bg-violet-100"
                          >
                            {t.role === "SUPER_ADMIN"
                              ? "Chuyển về GV"
                              : "Cấp Super Admin"}
                          </button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
