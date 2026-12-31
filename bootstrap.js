// CANVAS BOOTSTRAP — self-resolving pointer (Pola Affiliate Go, tanpa kopya).
//
// Membaca SHA commit terbaru repo CDN publik lewat GitHub API (commits/main),
// lalu memuat seluruh berkas dari jsDelivr @<sha>. Bila API gagal: jatuh ke @main
// (cdn -> fastly). Semua base gagal -> tampilkan pesan galat Bahasa Indonesia,
// TANPA fail-open dan tanpa layar kosong.
//
// TIDAK memuat kunci API, token, email, atau rahasia apa pun.

(function () {
  const REPO = "cuan74468-ux/linggau-ai-cdn";
  const CDN = "https://cdn.jsdelivr.net/gh/" + REPO;
  const FASTLY = "https://fastly.jsdelivr.net/gh/" + REPO;
  const API = "https://api.github.com/repos/" + REPO + "/commits/main";
  const BERKAS = ["styles.css", "app.js", "version.json"];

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
      const r = await fetch(API, { cache: "no-store", credentials: "omit" });
      if (!r.ok) return null;
      const j = await r.json();
      return typeof j?.sha === "string" && /^[0-9a-f]{40}$/.test(j.sha) ? j.sha : null;
    } catch {
      return null;
    }
  }

  async function ambilDari(base, path) {
    try {
      const r = await fetch(base + "/" + path, { cache: "no-cache", credentials: "omit" });
      if (!r.ok) return null;
      return await r.text();
    } catch {
      return null;
    }
  }

  async function main() {
    const sha = await shaTerbaru();
    const bases = [];
    if (sha) bases.push(CDN + "@" + sha);
    bases.push(CDN + "@main", FASTLY + "@main");

    let pakaiBase = null;
    let css = null;
    for (const base of bases) {
      css = await ambilDari(base, "styles.css");
      if (css !== null) { pakaiBase = base; break; }
    }
    if (!pakaiBase) {
      galat("Server aplikasi tidak dapat dijangkau.");
      return;
    }

    // 1) styles
    const style = document.createElement("style");
    style.setAttribute("data-linggau-fresh", "1");
    style.textContent = css;
    document.head.append(style);
    document.querySelectorAll('link[rel="stylesheet"][href*="linggau-ai-cdn"]').forEach((l) => l.remove());

    // 2) app bundle
    const app = await ambilDari(pakaiBase, "app.js");
    if (app === null) {
      galat("Berkas aplikasi tidak dapat diunduh.");
      return;
    }
    const blob = new Blob([app], { type: "text/javascript" });
    const url = URL.createObjectURL(blob);
    await new Promise((selesai, gagal) => {
      const s = document.createElement("script");
      s.src = url;
      s.onload = () => selesai();
      s.onerror = () => gagal(new Error("APP_SCRIPT_FAILED"));
      document.head.append(s);
    }).catch(() => {
      galat("Berkas aplikasi gagal dijalankan.");
    });

    // 3) hapus layar loader
    const loader = document.getElementById("__loader");
    if (loader) loader.remove();
    console.info("LINGGAU_BOOT_SELESAI", SHA_DIPAKAI(pakaiBase));
  }

  function SHA_DIPAKAI(base) {
    return base.split("@").pop() || "main";
  }

  // Pastikan handler DOMContentLoaded yang didaftarkan setelah dokumen siap tetap jalan.
  if (document.readyState !== "loading") {
    Promise.resolve().then(() => document.dispatchEvent(new Event("DOMContentLoaded")));
  }

  main();
})();
