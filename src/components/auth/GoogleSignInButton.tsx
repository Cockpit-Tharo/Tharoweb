"use client";

import React, { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with";
              shape?: "rectangular" | "pill";
              width?: number;
            }
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onCredential: (credential: string) => void;
  onError?: (msg: string) => void;
  text?: "signin_with" | "signup_with" | "continue_with";
}

const GIS_SCRIPT_ID = "google-identity-services-sdk";

export default function GoogleSignInButton({
  onCredential,
  onError,
  text = "continue_with",
}: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);
  const [clientId, setClientId] = useState<string>(
    () => (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim()
  );
  const [ready, setReady] = useState(false);

  // Fallback: fetch public Google clientId from shared backend if NEXT_PUBLIC_GOOGLE_CLIENT_ID isn't set yet at build time
  useEffect(() => {
    if (clientId) return;
    let active = true;
    fetch("/api/core/auth/google/config", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.enabled && typeof data.clientId === "string") {
          setClientId(data.clientId.trim());
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    const initButton = () => {
      if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp) => {
            if (resp?.credential) {
              onCredentialRef.current(resp.credential);
            } else {
              onError?.("Google sign-in did not return a credential.");
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        containerRef.current.innerHTML = "";
        const width = Math.min(380, Math.max(240, containerRef.current.clientWidth || 340));
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: "outline",
          size: "large",
          text,
          shape: "rectangular",
          width,
        });
        setReady(true);
      } catch {
        onError?.("Could not initialize Google Sign-In button.");
      }
    };

    if (window.google?.accounts?.id) {
      initButton();
      return () => {
        cancelled = true;
      };
    }

    let script = document.getElementById(GIS_SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = GIS_SCRIPT_ID;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", initButton);
    return () => {
      cancelled = true;
      script?.removeEventListener("load", initButton);
    };
  }, [clientId, text, onError]);

  if (!clientId) return null;

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "12px", marginTop: "4px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <div style={{ height: "1px", flex: 1, background: "rgba(17, 24, 39, 0.1)" }} />
        <span style={{ fontSize: "11px", fontWeight: 600, color: "#6b7280", letterSpacing: "0.06em", textTransform: "uppercase" }}>
          or
        </span>
        <div style={{ height: "1px", flex: 1, background: "rgba(17, 24, 39, 0.1)" }} />
      </div>
      <div
        ref={containerRef}
        style={{
          width: "100%",
          minHeight: "42px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: ready ? 1 : 0.6,
          transition: "opacity 160ms ease",
        }}
      />
    </div>
  );
}
