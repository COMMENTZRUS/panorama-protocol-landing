"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Mode = "login" | "signup";

interface Props {
  mode: Mode;
}

interface StoredUser {
  name: string;
  email: string;
  password: string;
}

const STORAGE_KEY = "panorama_saas_users";

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const title = useMemo(() => (isSignup ? "Create your Panorama SaaS account" : "Login to Panorama SaaS"), [isSignup]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password.trim()) {
      setMessage("Email and password are required.");
      return;
    }

    const users = readUsers();
    if (isSignup) {
      if (!name.trim()) {
        setMessage("Name is required.");
        return;
      }
      if (password.length < 8) {
        setMessage("Password should be at least 8 characters.");
        return;
      }
      if (password !== confirm) {
        setMessage("Passwords do not match.");
        return;
      }
      if (users.some((u) => u.email === normalizedEmail)) {
        setMessage("An account with this email already exists.");
        return;
      }
      users.push({ name: name.trim(), email: normalizedEmail, password });
      writeUsers(users);
      setMessage("Sign up complete. Redirecting to login...");
      window.setTimeout(() => router.push("/saas/login"), 700);
      return;
    }

    const found = users.find((u) => u.email === normalizedEmail && u.password === password);
    if (!found) {
      setMessage("Invalid credentials. Try signing up first.");
      return;
    }
    localStorage.setItem("panorama_saas_session", JSON.stringify({ email: found.email, name: found.name }));
    setMessage("Login successful. Redirecting to SaaS dashboard...");
    window.setTimeout(() => router.push("/saas"), 650);
  };

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", padding: "28px 20px 8px" }}>
      <h1 style={{ color: "#f4ecd8", fontSize: 30, marginBottom: 10 }}>{title}</h1>
      <p style={{ color: "#d8ccec", marginBottom: 18 }}>
        {isSignup
          ? "Start with account setup, then continue into your operator workspace."
          : "Use your account credentials to access the Panorama SaaS operator console."}
      </p>

      <form
        onSubmit={onSubmit}
        style={{
          display: "grid",
          gap: 12,
          border: "1px solid #4f3b84",
          borderRadius: 12,
          background: "#231253",
          padding: 18,
        }}
      >
        {isSignup ? (
          <label style={{ display: "grid", gap: 4, color: "#f4ecd8" }}>
            Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Operator"
              style={{ borderRadius: 8, border: "1px solid #6a56a4", padding: "10px 12px", background: "#150a33", color: "#fff" }}
            />
          </label>
        ) : null}

        <label style={{ display: "grid", gap: 4, color: "#f4ecd8" }}>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@panorama.dev"
            style={{ borderRadius: 8, border: "1px solid #6a56a4", padding: "10px 12px", background: "#150a33", color: "#fff" }}
          />
        </label>

        <label style={{ display: "grid", gap: 4, color: "#f4ecd8" }}>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            style={{ borderRadius: 8, border: "1px solid #6a56a4", padding: "10px 12px", background: "#150a33", color: "#fff" }}
          />
        </label>

        {isSignup ? (
          <label style={{ display: "grid", gap: 4, color: "#f4ecd8" }}>
            Confirm password
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
              style={{ borderRadius: 8, border: "1px solid #6a56a4", padding: "10px 12px", background: "#150a33", color: "#fff" }}
            />
          </label>
        ) : null}

        <button
          type="submit"
          style={{
            marginTop: 4,
            borderRadius: 8,
            border: "none",
            padding: "11px 13px",
            background: "#f4ecd8",
            color: "#21124b",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {isSignup ? "Create account" : "Login"}
        </button>

        <p style={{ minHeight: 20, margin: 0, color: "#d8ccec", fontSize: 14 }}>{message}</p>
      </form>
    </div>
  );
}
