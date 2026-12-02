"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Copy,
  Database,
  MailPlus,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Users
} from "lucide-react";
import {
  addAllowedTeacherEmail,
  removeAllowedTeacherEmail,
  saveSchoolSettings,
  seedSampleEvents,
  subscribeAllTeachers,
  subscribeAllowedTeacherEmails,
  updateTeacherAccess
} from "@/lib/data-service";
import type {
  AllowedTeacherEmail,
  SchoolSettings,
  TeacherProfile,
  TeacherRole
} from "@/types/models";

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
  const [portalName, setPortalName] = useState(
    settings.portalName || "Tiếng nói giờ ra chơi"
  );
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [newClassInputs, setNewClassInputs] = useState<Record<string, string>>({
    "6": "",
    "7": "",
    "8": "",
    "9": ""
  });

  // Whitelist Email State
  const [allowedEmails, setAllowedEmails] = useState<AllowedTeacherEmail[]>([]);
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [wlEmail, setWlEmail] = useState("");
  const [wlName, setWlName] = useState("");
  const [wlDept, setWlDept] = useState("");
  const [wlRole, setWlRole] = useState<TeacherRole>("TEACHER");
  const [addingWl, setAddingWl] = useState(false);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPortalName(settings.portalName || "Tiếng nói giờ ra chơi");
    setSchoolName(settings.schoolName);
  }, [settings]);

  useEffect(() => {
    const unsubTeachers = subscribeAllTeachers(setTeachers);
    const unsubAllowed = isSuperAdmin
      ? subscribeAllowedTeacherEmails(setAllowedEmails)
      : () => {};
    return () => {
      unsubTeachers();
      unsubAllowed();
    };
  }, [isSuperAdmin]);

  const activatedEmailSet = useMemo(() => {
    return new Set(teachers.map((t) => t.email.toLowerCase()));
  }, [teachers]);

  async function handleSaveGeneral(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSaving(true);
    try {
      await saveSchoolSettings({
        ...settings,
        portalName: portalName.trim() || "Tiếng nói giờ ra chơi",
        schoolName: schoolName.trim(),
        autoApproveTeachers: false
      });
      onNotify("✅ Đã lưu Tên cổng hoạt động & Tên trường! Giao diện toàn trang đã cập nhật ngay.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddWhitelistEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setAddingWl(true);
    try {
      const cleanEmail = wlEmail.trim().toLowerCase();
      await addAllowedTeacherEmail({
        email: cleanEmail,
        fullName: wlName,
        department: wlDept,
        role: wlRole,
        addedBy: currentTeacher.email
      });
      setWlEmail("");
      setWlName("");
      setWlDept("");
      setWlRole("TEACHER");
      onNotify(
        `✅ Đã cấp quyền cho email ${cleanEmail}! Thầy/cô có thể vào trang /admin chọn "Kích hoạt Email được cấp" để đặt mật khẩu.`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Không thể thêm email vào danh sách."
      );
    } finally {
      setAddingWl(false);
    }
  }

  function handleCopyInviteZalo(item: AllowedTeacherEmail) {
    if (typeof window === "undefined") return;
    const adminUrl = `${window.location.origin}/admin`;
    const text = `Chào ${item.fullName}, nhà trường đã cấp quyền tài khoản Giáo viên quản lý hoạt động ngoại khóa cho email [${item.email}]. Thầy/cô truy cập ${adminUrl} -> chọn tab "Kích hoạt Email được cấp" để đặt mật khẩu đăng nhập nhé!`;
    navigator.clipboard?.writeText(text);
    onNotify(`📋 Đã sao chép tin nhắn hướng dẫn kích hoạt cho ${item.fullName}!`);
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
          💡 Bạn đang xem ở chế độ Giáo viên bộ môn. Chỉ tài khoản{" "}
          <strong>Super Admin (Tổng phụ trách / BGH)</strong> mới có quyền cấp
          phép Email giáo viên mới và chỉnh sửa danh sách lớp toàn trường.
        </div>
      )}

      {/* 1. WHITELIST EMAIL GIÁO VIÊN (CHẶN HỌC SINH TẠO TÀI KHOẢN) */}
      {isSuperAdmin && (
        <section className="rounded-3xl border border-violet-200 bg-white p-6 shadow-sm space-y-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-800">
              <MailPlus className="h-3.5 w-3.5" /> Bảo mật Cổng Giáo Viên
            </div>
            <h2 className="mt-2 text-lg font-extrabold text-slate-900">
              Danh Sách Email Giáo Viên Được Phép (Whitelist)
            </h2>
            <p className="text-xs text-slate-500">
              Học sinh hoàn toàn không thể tự tạo tài khoản giáo viên. Chỉ những
              Email được bạn thêm tại đây mới kích hoạt được mật khẩu tại{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">
                /admin
              </code>
              .
            </p>
          </div>

          <form
            onSubmit={handleAddWhitelistEmail}
            className="grid grid-cols-1 gap-3 rounded-2xl border border-violet-100 bg-violet-50/60 p-4 sm:grid-cols-2 lg:grid-cols-5 items-end"
          >
            <div className="lg:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Email Thầy / Cô *
              </label>
              <input
                type="email"
                required
                value={wlEmail}
                onChange={(e) => setWlEmail(e.target.value)}
                placeholder="VD: maihuong@gmail.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-violet-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Họ và tên *
              </label>
              <input
                type="text"
                required
                value={wlName}
                onChange={(e) => setWlName(e.target.value)}
                placeholder="VD: Cô Mai Hương"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-violet-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tổ / Bộ môn *
              </label>
              <input
                type="text"
                required
                value={wlDept}
                onChange={(e) => setWlDept(e.target.value)}
                placeholder="VD: GV Thể chất"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-violet-600"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={wlRole}
                onChange={(e) => setWlRole(e.target.value as TeacherRole)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-bold outline-none focus:border-violet-600"
              >
                <option value="TEACHER">Giáo viên</option>
                <option value="SUPER_ADMIN">Super Admin</option>
              </select>
              <button
                type="submit"
                disabled={addingWl}
                className="shrink-0 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-violet-700 disabled:opacity-50"
              >
                + Cấp quyền
              </button>
            </div>
          </form>

          {allowedEmails.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
              Chưa có email giáo viên bổ sung nào trong Whitelist. Hãy điền
              khung trên để cấp quyền cho các thầy cô trong trường!
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <th className="px-4 py-3 font-bold">Email được cấp phép</th>
                    <th className="px-4 py-3 font-bold">Thầy / Cô</th>
                    <th className="px-4 py-3 font-bold">Quyền</th>
                    <th className="px-4 py-3 font-bold">Trạng thái kích hoạt</th>
                    <th className="px-4 py-3 font-bold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allowedEmails.map((item) => {
                    const isActivated = activatedEmailSet.has(
                      item.email.toLowerCase()
                    );
                    return (
                      <tr key={item.email}>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {item.email}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800">
                            {item.fullName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {item.department}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {item.role === "SUPER_ADMIN" ? (
                            <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-800">
                              Super Admin
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                              Giáo viên
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {isActivated ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" /> Đã kích hoạt
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                              <Clock className="h-3 w-3" /> Chờ đặt mật khẩu
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5">
                          {!isActivated && (
                            <button
                              type="button"
                              onClick={() => handleCopyInviteZalo(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100"
                            >
                              <Copy className="h-3 w-3" /> Copy gửi Zalo
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              await removeAllowedTeacherEmail(item.email);
                              onNotify(
                                `🗑️ Đã gỡ ${item.email} khỏi danh sách cấp phép.`
                              );
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3 w-3" /> Gỡ
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* 2. Cấu hình Danh sách Lớp học theo Khối 6 - 9 */}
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
              🌱 Nạp 8 hoạt động mẫu Demo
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
                    <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-bold text-slate-500">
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
                    className="flex gap-1.5 border-t border-slate-200/70 pt-2"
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

      {/* 3. Tên Cổng Hoạt Động & Tên Trường */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            ⚙️ Cấu Hình Tên Cổng & Tên Trường Hiển Thị
          </h3>
          <p className="text-xs text-slate-500">
            Thay đổi tên cổng (mặc định: &ldquo;Tiếng nói giờ ra chơi&rdquo;) và
            tên trường hiển thị trên thanh tiêu đề toàn trang.
          </p>
        </div>
        <form
          onSubmit={handleSaveGeneral}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-end"
        >
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Tên Cổng Hoạt Động *
            </label>
            <input
              type="text"
              required
              disabled={!isSuperAdmin}
              value={portalName}
              onChange={(e) => setPortalName(e.target.value)}
              placeholder="VD: Tiếng nói giờ ra chơi"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-violet-600 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Tên Trường (Có thể đổi sang bất kỳ trường nào)
            </label>
            <input
              type="text"
              disabled={!isSuperAdmin}
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="VD: Trường THCS Nguyễn Du"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-violet-600 disabled:bg-slate-100"
            />
          </div>

          {isSuperAdmin && (
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-violet-700"
              >
                <Save className="h-4 w-4" />
                {saving ? "Đang lưu..." : "Lưu Tên Cổng & Tên Trường"}
              </button>
            </div>
          )}
        </form>
      </section>

      {/* 4. Danh sách Tài khoản Giáo viên Đã Kích Hoạt */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-violet-600" />
          <h3 className="text-base font-extrabold text-slate-900">
            Tài Khoản Thầy Cô Đã Kích Hoạt ({teachers.length})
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
                  <th className="px-4 py-3 font-bold text-right">Quản lý</th>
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
                        Đã khóa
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
                            {t.active ? "Khóa tài khoản" : "Mở khóa"}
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
