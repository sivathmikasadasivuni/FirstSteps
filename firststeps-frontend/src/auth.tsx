import { useState, type FormEvent } from "react";
import Logo from "./components/Brand";
function injectCss(id: string, css: string) {
  if (typeof document === "undefined") return;
  let el = document.getElementById(id) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement("style");
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = css;
}

const CSS = `
/* Login page + signed-in user in header */
.login-wrap { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem; position: relative; background: radial-gradient(900px 420px at 50% -8%, var(--orange-tint), transparent 70%), var(--bg); }
.login-theme { position: absolute; top: 1rem; right: 1.2rem; }
.login-card { background: var(--card); border: 1px solid var(--line); width: min(400px, 100%); border-radius: 24px; padding: 2.4rem 2rem 2rem; box-shadow: 0 30px 70px -28px rgba(194,65,12,.4); display: grid; gap: 1rem; }
.login-card .field { text-align: left; }
.login-logo { display: grid; place-items: center; margin: 0 auto .6rem; }
.login-logo .brand-logo { border-radius: 20px; }
.login-btn { justify-content: center; width: 100%; margin-top: .3rem; }
.login-or { display: flex; align-items: center; gap: .8rem; color: var(--faint); font-size: .8rem; }
.login-or::before, .login-or::after { content: ""; flex: 1; height: 1px; background: var(--line); }
.sso-btn { display: flex; align-items: center; justify-content: center; gap: .7rem; width: 100%; padding: .72rem 1rem; border: 1px solid var(--line-strong); background: var(--card); color: var(--ink); border-radius: 12px; font-weight: 600; font-size: .95rem; cursor: pointer; transition: background .15s, border-color .15s, box-shadow .15s; }
.sso-btn:hover { background: var(--surface-2); border-color: var(--orange-line); box-shadow: 0 4px 12px -8px rgba(0,0,0,.3); }
.reviewer { display: flex; align-items: center; gap: .6rem; font-size: .85rem; }
.avatar { width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, #FB923C, #EA580C); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: .82rem; }
.reviewer-name { font-weight: 600; }
`;
injectCss("fs-auth-css", CSS);

// Demo-only authentication: ANY username / password is accepted.
// Replace with a real login (backend auth / SSO) before production.
const KEY = "fs.user";

export function login(username: string, _password: string): string {
  return username.trim().toLowerCase() || "maker.demo";
}
export const getSession = (): string | null => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
export const saveSession = (u: string) => localStorage.setItem(KEY, u);
export const clearSession = () => localStorage.removeItem(KEY);

type SsoProvider = "microsoft" | "aws";

function ssoLogin(provider: SsoProvider) {
  // TODO: point these at your backend SSO routes
  // Microsoft = Entra ID (Azure AD), AWS = IAM Identity Center
  const urls: Record<SsoProvider, string> = {
    microsoft: "/api/auth/sso/microsoft",
    aws: "/api/auth/sso/aws",
  };
  console.info("SSO URL:", urls[provider]);
  window.alert(`${provider === "microsoft" ? "Microsoft" : "AWS"} sign-in is not configured yet.`);
  // when ready: window.location.href = urls[provider];
}

const MicrosoftLogo = () => (
  <svg width="20" height="20" viewBox="0 0 21 21" aria-hidden>
    <rect x="1" y="1" width="9" height="9" fill="#F25022" />
    <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
    <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
    <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
  </svg>
);

const AwsLogo = () => (
  <svg width="26" height="20" viewBox="0 0 26 20" aria-hidden>
    <text x="13" y="11" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor" fontFamily="Arial, sans-serif">aws</text>
    <path d="M3 15c6 3.5 14 3.5 20 0" fill="none" stroke="#FF9900" strokeWidth="2" strokeLinecap="round" />
    <path d="M20 13l3 1.6-1.2 3" fill="none" stroke="#FF9900" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export function LoginPage({ onLogin }: { onLogin: (user: string) => void }) {
  const [username, setUsername] = useState("demo@gmail.com");
  const [password, setPassword] = useState("demo123");

  function submit(e: FormEvent) {
    e.preventDefault();
    onLogin(login(username, password));
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <div className="login-logo">
          <Logo size={84} />
        </div>

        <label className="field">
          <span className="field-label">Username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus placeholder="Enter any username" />
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Enter any password" />
        </label>

        <button className="btn btn-primary btn-lg login-btn" type="submit">
          Sign in
        </button>

        <div className="login-or"><span>or continue with</span></div>
        <button type="button" className="sso-btn" onClick={() => ssoLogin("microsoft")}>
          <MicrosoftLogo /> <span>Sign in with Microsoft</span>
        </button>
        <button type="button" className="sso-btn" onClick={() => ssoLogin("aws")}>
          <AwsLogo /> <span>Sign in with AWS</span>
        </button>
      </form>
    </div>
  );
}