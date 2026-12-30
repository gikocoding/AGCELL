import { useState } from "react";
import { Eye, EyeOff, Loader2, Lock, Moon, Sun, User } from "lucide-react";
import AgCellLogo from "../components/ui/AgCellLogo.jsx";
import CustomScrollbarStyles from "../components/ui/CustomScrollbarStyles.jsx";

export default function LoginPage({
  dark,
  setDark,
  bgMain,
  card,
  subText,
  inputCls,
  handleLogin,
  loginUser,
  setLoginUser,
  loginPass,
  setLoginPass,
  loginErr,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await handleLogin(e);
    } finally {
      setSubmitting(false);
    }
  };

  const focusRing =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CFA856]";
  const fieldCls = `w-full h-12 pl-11 rounded-xl text-sm outline-none transition-shadow focus:ring-2 focus:ring-[#CFA856] ${inputCls}`;
  const iconCls = `absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${subText}`;

  return (
    <div
      className={`min-h-screen flex items-center justify-center px-4 py-20 relative ${bgMain}`}
    >
      <CustomScrollbarStyles dark={dark} />

      <button
        type="button"
        onClick={() => setDark((d) => !d)}
        aria-label={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
        className={`absolute top-5 right-5 h-11 w-11 flex items-center justify-center rounded-full border ${card} ${focusRing}`}
      >
        {dark ? (
          <Sun size={18} className="text-[#F5D061]" />
        ) : (
          <Moon size={18} />
        )}
      </button>

      <main
        className={`w-full max-w-sm md:max-w-3xl md:grid md:grid-cols-2 rounded-3xl overflow-hidden shadow-2xl shadow-black/10 ${card}`}
      >
        {/* Panel brand: selalu gelap agar emas logo menonjol */}
        <div className="flex items-center justify-center bg-[#15130F] px-8 py-8 md:py-16">
          <div className="md:scale-125">
            <AgCellLogo stacked dark size={72} />
          </div>
        </div>

        <div className="px-6 py-8 sm:px-10 md:py-12">
          <h1 className="text-2xl font-bold tracking-tight">Selamat datang</h1>
          <p className={`mt-1 text-sm ${subText}`}>Masuk untuk melanjutkan.</p>

          <form onSubmit={onSubmit} className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="login-user"
                className="block mb-1.5 text-sm font-medium"
              >
                Username
              </label>
              <div className="relative">
                <User size={17} className={iconCls} />
                <input
                  id="login-user"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={`${fieldCls} pr-4`}
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-pass"
                className="block mb-1.5 text-sm font-medium"
              >
                Password
              </label>
              <div className="relative">
                <Lock size={17} className={iconCls} />
                <input
                  id="login-pass"
                  type={showPass ? "text" : "password"}
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  autoComplete="current-password"
                  className={`${fieldCls} pr-12`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={
                    showPass ? "Sembunyikan password" : "Tampilkan password"
                  }
                  className={`absolute right-1 top-1 h-10 w-10 flex items-center justify-center rounded-lg ${subText} ${focusRing}`}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {loginErr && (
              <div
                role="alert"
                className={`p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm ${dark ? "text-red-400" : "text-red-700"}`}
              >
                {loginErr}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`w-full h-12 !mt-6 rounded-xl bg-gradient-to-r from-[#CFA856] to-[#F5D061] text-black font-bold text-sm flex items-center justify-center gap-2 transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60 disabled:cursor-wait motion-reduce:transition-none ${focusRing}`}
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? "Memproses…" : "Masuk"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
