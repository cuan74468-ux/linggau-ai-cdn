// CANVAS BOOTSTRAP — self-resolving pointer (Pola Affiliate Go, tanpa kopya).
//
// Membaca SHA commit terbaru repo CDN publik lewat GitHub API (commits/main),
// lalu memuat seluruh berkas dari jsDelivr @<sha> (cdn lalu fastly). Bila API gagal: jatuh ke @main
// (cdn -> fastly). Semua base gagal -> tampilkan pesan galat Bahasa Indonesia,
// TANPA fail-open dan tanpa layar kosong.
//
// TIDAK memuat kunci API, token, email, atau rahasia apa pun.

(function () {
  "use strict";
  const entry = document.currentScript;
  const REPO = "cuan74468-ux/linggau-ai-cdn";
  const CDN = "https://cdn.jsdelivr.net/gh/" + REPO;
  const FASTLY = "https://fastly.jsdelivr.net/gh/" + REPO;
  const API = "https://api.github.com/repos/" + REPO + "/commits/main";


  function galat(pesan) {
    const el = document.getElementById("__loader");
    const teks = "Aplikasi belum dapat dimuat. " + pesan + " Periksa koneksi internet lalu muat ulang halaman.";
    if (el) {
      el.innerHTML = "";
      const h = document.createElement("h1");
      h.textContent = "Linggau AI";
      const p = document.createElement("p");
      p.setAttribute("role", "alert");
      p.textContent = teks;
      el.append(h, p);
    } else {
      document.body.textContent = teks;
    }
    console.error("LINGGAU_BOOT_GAGAL", pesan);
  }

  async function shaTerbaru() {
    try {
      const r = await fetch(API, { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(9000) });
      if (!r.ok) return null;
      const j = await r.json();
      return typeof j?.sha === "string" && /^[0-9a-f]{40}$/.test(j.sha) ? j.sha : null;
    } catch {
      return null;
    }
  }

  async function ambilDari(base, path, integrity) {
    try {
      const r = await fetch(base + "/" + path, { cache: "no-cache", credentials: "omit", signal: AbortSignal.timeout(9000), ...(integrity ? { integrity } : {}) });
      if (!r.ok) return null;
      return await r.text();
    } catch {
      return null;
    }
  }

  function muatApp(base, integrity) {
    return new Promise((selesai) => {
      const s = document.createElement("script");
      s.dataset.base = base;
      // Canvas dapat mengganti node skrip saat menyiapkan pratinjau. Port
      // pada loader biasa tetap hidup sampai mount; entry/ID mendukung shell lama.
      const port = document.getElementById("__loader")?.linggauTransport
        ?? entry?.linggauTransport
        ?? document.getElementById("linggau-bootstrap")?.linggauTransport;
      if (typeof port === "function") s.linggauTransport = port;
      s.integrity = integrity;
      s.crossOrigin = "anonymous";
      s.src = base + "/app.js";
      const timer = setTimeout(() => akhir(null), 15000);
      function akhir(mulai) {
        clearTimeout(timer);
        s.onload = s.onerror = null;
        s.remove();
        selesai(mulai);
      }
      s.onload = () => akhir(typeof s.mulai === "function" ? s.mulai : null);
      s.onerror = () => akhir(null);
      document.head.append(s);
    });
  }

  async function main() {
    const sha = await shaTerbaru();
    const bases = [];
    if (sha) bases.push(CDN + "@" + sha, FASTLY + "@" + sha);
    bases.push(CDN + "@main", FASTLY + "@main");

    let pakaiBase = null;
    for (const base of bases) {
      const data = await ambilDari(base, "version.json");
      if (!data) continue;
      let versi;
      try { versi = JSON.parse(data); } catch { continue; }
      if (!versi?.versi || !/^[a-f0-9]{40}$/.test(versi.commit)) continue;
      const appHash = versi.integrity?.["app.js"];
      const cssHash = versi.integrity?.["styles.css"];
      const formatHash = /^sha256-[A-Za-z0-9+/]{43}=$/;
      if (!formatHash.test(appHash) || !formatHash.test(cssHash)) continue;
      // SRI mencegah JS dan CSS dari commit berbeda tercampur ketika @main tertahan cache.
      const css = await ambilDari(base, "styles.css", cssHash);
      if (!css?.includes(".akses-layar")) continue;
      const mulai = await muatApp(base, appHash);
      if (!mulai) continue;
      const root = document.createElement("main");
      root.id = "app";
      await mulai(root, versi.versi, versi.commit);
      if (!root.childElementCount) throw Error("MOUNT_KOSONG");
      const style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
      document.getElementById("__loader").replaceWith(root);
      pakaiBase = base;
      break;
    }
    if (!pakaiBase) {
      galat("Berkas aplikasi tidak dapat dimuat dari server.");
      return;
    }
    console.info("LINGGAU_BOOT_SELESAI", pakaiBase.split("@").pop());
  }

  const mulai = () => main().catch(() => galat("Aplikasi gagal dijalankan."));
  if (document.readyState !== "loading") mulai();
  else document.addEventListener("DOMContentLoaded", mulai, { once: true });
})();
