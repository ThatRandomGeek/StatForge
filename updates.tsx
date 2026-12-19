/// <reference types="vite/client" />
import { useEffect, useState } from "react";
import type { Data } from "./schema";
import { local } from "./data";

export function useUpdates(d: Data) {
  const [status, set] = useState("Checking for updates");
  const [waiting, wait] = useState<ServiceWorker>();
  const [registration, register] = useState<ServiceWorkerRegistration>();
  const active = d.sessions.some((s) => !s.end);
  useEffect(() => {
    if (!("serviceWorker" in navigator) || import.meta.env.DEV) {
      set("Automatic updates unavailable");
      return;
    }
    const sw = navigator.serviceWorker;
    let disposed = false,
      last = 0;
    const initial = sw.controller;
    const changed = () => {
      if (!initial || sw.controller === initial) return;
      if (d.sessions.some((s) => !s.end)) {
        set("Update ready after training");
        return;
      }
      const stamp = Number(sessionStorage.getItem("statforge-reload"));
      if (Date.now() - stamp < 30000) {
        set("Update installed · reopen when ready");
        return;
      }
      sessionStorage.setItem("statforge-reload", String(Date.now()));
      location.reload();
    };
    sw.addEventListener("controllerchange", changed);
    let reg: ServiceWorkerRegistration | undefined;
    const inspect = () => {
      if (disposed || !reg) return;
      if (reg.waiting) {
        wait(reg.waiting);
        set("Update available");
        return;
      }
      if (reg.installing) {
        set("Downloading update");
        reg.installing.onstatechange = inspect;
      } else set("Up to date");
    };
    const check = () => {
      if (
        document.hidden ||
        !navigator.onLine ||
        !reg ||
        Date.now() - last < 30000
      )
        return;
      last = Date.now();
      reg.update().then(inspect, () => set("Update check unavailable"));
    };
    const online = () => {
      last = 0;
      check();
    };
    sw.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(
      (r) => {
        reg = r;
        register(r);
        r.onupdatefound = inspect;
        inspect();
        check();
      },
      () => set("Offline · check later"),
    );
    const interval = setInterval(check, 30 * 60 * 1000);
    window.addEventListener("online", online);
    document.addEventListener("visibilitychange", check);
    return () => {
      disposed = true;
      clearInterval(interval);
      sw.removeEventListener("controllerchange", changed);
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", check);
    };
  }, [d]);
  async function activate() {
    if (!waiting || d.sessions.some((s) => !s.end)) return;
    try {
      await local.save(d);
      if (d.sessions.some((s) => !s.end)) return;
      set("Applying update · close any other StatForge windows");
      waiting.postMessage("activate-saved");
    } catch {
      set("Save failed · update deferred");
    }
  }
  useEffect(() => {
    if (waiting && !active) {
      const timer = setTimeout(activate, 1800);
      return () => clearTimeout(timer);
    }
  }, [waiting, active]);
  return {
    notice:
      waiting && active ? (
        <small role="status">Update ready after workout</small>
      ) : null,
    controls: (
      <>
        <p aria-live="polite">
          v0.1.6 ·{" "}
          {waiting && active ? "Update deferred until workout ends" : status}
        </p>
        {waiting ? (
          <button disabled={active} onClick={activate}>
            Apply update
          </button>
        ) : (
          <button
            disabled={!registration}
            onClick={() => {
              set("Checking for updates");
              registration?.update().then(
                (r) => {
                  if (r.waiting) wait(r.waiting);
                  set(r.installing ? "Downloading update" : "Up to date");
                },
                () => set("Offline · check later"),
              );
            }}
          >
            Check for updates
          </button>
        )}
      </>
    ),
  };
}
