document.addEventListener("DOMContentLoaded", () => {

  // ── Dark / Light Toggle ──
  const html   = document.documentElement;
  const toggle = document.getElementById("modeToggle");
  const saved  = localStorage.getItem("pfg-mode");
  if (saved) html.setAttribute("data-theme", saved);
  toggle.addEventListener("click", () => {
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    localStorage.setItem("pfg-mode", next);
  });

  // ── Image Tab Switcher ──
  const tabs       = document.querySelectorAll(".img-tab");
  const tabUrl     = document.getElementById("tab-url");
  const tabFile    = document.getElementById("tab-file");
  let   activeTab  = "url";

  tabs.forEach(btn => {
    btn.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      btn.classList.add("active");
      activeTab = btn.dataset.tab;
      tabUrl.style.display  = activeTab === "url"  ? "block" : "none";
      tabFile.style.display = activeTab === "file" ? "block" : "none";
      clearImgError();
    });
  });

  // ── File Upload via FileReader ──
  const fileInput      = document.getElementById("imageFile");
  const fileDrop       = document.getElementById("fileDrop");
  const fileDropText   = document.getElementById("fileDropText");
  const imgPreviewWrap = document.getElementById("imgPreviewWrap");
  const imgPreview     = document.getElementById("imgPreview");
  const imgClear       = document.getElementById("imgClear");
  let   localImageData = null;   // base64 data URL for local file

  function loadFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      localImageData = e.target.result;
      imgPreview.src = localImageData;
      imgPreviewWrap.style.display = "inline-block";
      fileDropText.textContent = file.name;
      clearImgError();
    };
    reader.readAsDataURL(file);
  }

  fileInput.addEventListener("change", () => loadFile(fileInput.files[0]));

  fileDrop.addEventListener("click", () => fileInput.click());

  fileDrop.addEventListener("dragover",  (e) => { e.preventDefault(); fileDrop.classList.add("dragover"); });
  fileDrop.addEventListener("dragleave", ()  => fileDrop.classList.remove("dragover"));
  fileDrop.addEventListener("drop", (e) => {
    e.preventDefault();
    fileDrop.classList.remove("dragover");
    loadFile(e.dataTransfer.files[0]);
  });

  imgClear.addEventListener("click", () => {
    localImageData   = null;
    fileInput.value  = "";
    imgPreview.src   = "";
    imgPreviewWrap.style.display = "none";
    fileDropText.textContent     = "Click or drag image here";
  });

  // ── URL input live preview ──
  const urlInput = document.getElementById("image_url");
  urlInput.addEventListener("blur", () => {
    const url = urlInput.value.trim();
    if (url.startsWith("http")) {
      const t = new Image();
      t.onload  = () => { urlInput.style.borderColor = "var(--accent-dim)"; };
      t.onerror = () => { urlInput.style.borderColor = "var(--error)"; };
      t.src = url;
    }
  });

  function clearImgError() {
    document.getElementById("err-image_url").textContent = "";
    document.getElementById("fg-image_url").classList.remove("has-error");
  }

  // ── AJAX Form Submit ──
  const form      = document.getElementById("profileForm");
  const submitBtn = document.getElementById("submitBtn");
  const btnText   = submitBtn.querySelector(".btn-text");
  const btnArrow  = submitBtn.querySelector(".btn-arrow");
  const emptyState  = document.getElementById("emptyState");
  const profileCard = document.getElementById("profileCard");
  const cardAvatar  = document.getElementById("cardAvatar");
  const cardName    = document.getElementById("cardName");
  const cardBio     = document.getElementById("cardBio");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Clear errors
    ["name","bio","image_url"].forEach(f => {
      document.getElementById("err-" + f).textContent = "";
      document.getElementById("fg-" + f).classList.remove("has-error");
    });

    // Determine image source
    let imageValue = "";
    if (activeTab === "url") {
      imageValue = urlInput.value.trim();
    } else {
      imageValue = localImageData || "";   // base64 or empty
    }

    // Client-side image check
    if (!imageValue) {
      document.getElementById("err-image_url").textContent = "⚠ Please provide an image URL or upload a file.";
      document.getElementById("fg-image_url").classList.add("has-error");
      return;
    }

    // Loading state
    btnText.textContent      = "Generating…";
    btnArrow.textContent     = "⟳";
    btnArrow.style.animation = "spin 1s linear infinite";
    submitBtn.disabled       = true;

    const formData = new FormData(form);
    formData.set("image_url", imageValue);   // override with correct value

    try {
      const res  = await fetch("/generate", { method: "POST", body: formData });
      const data = await res.json();

      if (!data.success) {
        Object.entries(data.errors).forEach(([field, msg]) => {
          const errEl = document.getElementById("err-" + field);
          const fgEl  = document.getElementById("fg-" + field);
          if (errEl) errEl.textContent = "⚠ " + msg;
          if (fgEl)  fgEl.classList.add("has-error");
        });
      } else {
        const p = data.profile;
        cardName.textContent = p.name;
        cardBio.textContent  = p.bio;
        cardAvatar.alt       = p.name;

        // Works for both http URL and base64
        cardAvatar.src = p.image_url;
        cardAvatar.onerror = () => {
          cardAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(p.name)}&background=c9a84c&color=fff&size=200`;
        };

        emptyState.style.display  = "none";
        profileCard.style.display = "block";
        profileCard.classList.remove("card-visible");
        requestAnimationFrame(() => setTimeout(() => profileCard.classList.add("card-visible"), 30));

        if (window.innerWidth < 760) profileCard.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } catch (err) {
      console.error("Request failed:", err);
    }

    btnText.textContent      = "Generate Card";
    btnArrow.textContent     = "→";
    btnArrow.style.animation = "";
    submitBtn.disabled       = false;
  });

  // Clear errors on input
  ["name","bio"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", () => {
      document.getElementById("err-" + id).textContent = "";
      document.getElementById("fg-" + id).classList.remove("has-error");
    });
  });

});