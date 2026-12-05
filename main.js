(function () {
  "use strict";

  // ---- Lấy UTM / fbclid / gclid từ URL để đo hiệu quả quảng cáo ----
  function fillTracking(form) {
    var params = new URLSearchParams(window.location.search);
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "fbclid", "gclid"].forEach(function (key) {
      var el = form.querySelector('[name="' + key + '"]');
      if (el) el.value = params.get(key) || "";
    });
    var pageUrlEl = form.querySelector('[name="page_url"]');
    if (pageUrlEl) pageUrlEl.value = window.location.href;
  }

  function initLeadForm() {
    var form = document.getElementById("leadForm");
    if (!form) return;

    fillTracking(form);
    var hotline = form.getAttribute("data-hotline") || "";

    var msgBox = document.getElementById("formMsg");
    var submitBtn = document.getElementById("submitBtn");
    var submitLabel = submitBtn.querySelector("span");
    var defaultLabel = submitLabel.textContent;

    function showMsg(kind, text) {
      msgBox.className = kind ? "form-msg " + kind : "form-msg";
      msgBox.textContent = text || "";
    }

    function fail(text, el) {
      showMsg("error", text);
      if (el) {
        el.classList.add("invalid");
        el.focus();
      }
      return false;
    }

    form.addEventListener("input", function (e) {
      if (e.target.classList) e.target.classList.remove("invalid");
    });

    function validate() {
      var phone = form.phone.value.replace(/[^0-9+]/g, "");
      var email = form.email.value.trim();
      if (form.full_name.value.trim().length < 2) return fail("Vui lòng nhập họ và tên.", form.full_name);
      if (!/^(0\d{9}|\+84\d{9})$/.test(phone)) return fail("Số điện thoại chưa đúng (VD: 0912345678).", form.phone);
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Email chưa đúng định dạng.", form.email);
      if (!form.consent.checked) return fail("Vui lòng đồng ý điều khoản thu thập thông tin để tiếp tục.", form.consent);
      return true;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      showMsg(null, "");
      if (form.website.value.trim() !== "") return; // honeypot
      if (!validate()) return;

      submitBtn.disabled = true;
      submitLabel.textContent = "Đang gửi...";

      fetch("submit.php", { method: "POST", body: new FormData(form), headers: { "X-Requested-With": "XMLHttpRequest" } })
        .then(function (res) {
          return res.json().catch(function () { throw new Error("bad_response"); });
        })
        .then(function (json) {
          if (json && json.ok) {
            // Chuyển sang trang cảm ơn riêng để đo chuyển đổi theo URL (Meta/Google Ads).
            submitLabel.textContent = "Đang chuyển hướng...";
            window.location.href = "cam-on.php" + window.location.search;
          } else {
            showMsg("error", (json && json.message) || "Có lỗi xảy ra, vui lòng thử lại.");
            submitBtn.disabled = false;
            submitLabel.textContent = defaultLabel;
          }
        })
        .catch(function () {
          showMsg("error", "Không thể kết nối máy chủ. Vui lòng thử lại sau ít phút hoặc gọi hotline " + hotline + ".");
          submitBtn.disabled = false;
          submitLabel.textContent = defaultLabel;
        });
    });
  }

  // ---- Nút có data-service: điền sẵn nhu cầu vào form rồi focus ô họ tên ----
  function initServiceButtons() {
    var select = document.getElementById("service");
    if (!select) return;
    document.querySelectorAll("[data-service]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        select.value = btn.getAttribute("data-service");
        var nameInput = document.getElementById("full_name");
        setTimeout(function () { if (nameInput) nameInput.focus({ preventScroll: true }); }, 700);
      });
    });
  }

  // ---- FAQ accordion (có aria-expanded) ----
  function initFaq() {
    document.querySelectorAll(".faq-item").forEach(function (item) {
      var btn = item.querySelector(".faq-q");
      var panel = item.querySelector(".faq-a");
      btn.addEventListener("click", function () {
        var open = item.classList.contains("open");
        document.querySelectorAll(".faq-item.open").forEach(function (o) {
          o.classList.remove("open");
          o.querySelector(".faq-q").setAttribute("aria-expanded", "false");
          o.querySelector(".faq-a").style.maxHeight = null;
        });
        if (!open) {
          item.classList.add("open");
          btn.setAttribute("aria-expanded", "true");
          panel.style.maxHeight = panel.scrollHeight + "px";
        }
      });
    });
  }

  // ---- Menu mobile ----
  function initNav() {
    var toggle = document.getElementById("navToggle");
    var nav = document.getElementById("mainNav");
    if (!toggle || !nav) return;
    function setOpen(open) {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
    }
    toggle.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
    nav.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  }

  // ---- Hiệu ứng xuất hiện khi cuộn (an toàn nếu JS lỗi: mặc định vẫn hiển thị) ----
  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length || !("IntersectionObserver" in window)) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    items.forEach(function (el) { el.classList.add("reveal-init"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.remove("reveal-init");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  function initHeaderShadow() {
    var header = document.querySelector(".site-header");
    if (!header) return;
    function update() { header.classList.toggle("scrolled", window.scrollY > 8); }
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initLeadForm();
    initServiceButtons();
    initFaq();
    initNav();
    initReveal();
    initHeaderShadow();
  });
})();
