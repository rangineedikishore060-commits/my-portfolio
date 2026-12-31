import { loadAndRenderPortfolio } from "./portfolio-content.js";

/**
 * ==========================================
 * RANGINEEDI RATNA KISHORE - PORTFOLIO SCRIPT
 * ==========================================
 * 
 * EDIT THESE VARIABLES BELOW TO UPDATE YOUR CODING PROFILE STATS!
 * Whenever you solve new problems, simply change the numbers here,
 * and they will automatically update on the "Coding Profiles" page
 * with a smooth count-up animation.
 */

const CODING_STATS = {
  // LeetCode Stats
  leetcode: {
    easy: 52,         // Update LeetCode Easy problems solved
    medium: 31,       // Update LeetCode Medium problems solved
    hard: 8,          // Update LeetCode Hard problems solved
  },

  // CodeChef Stats
  codechef: {
    problemsSolved: 74, // Update CodeChef problems solved
    starRating: 2,      // Update CodeChef star rating (e.g., 2, 3)
  },

  // HackerRank Stats
  hackerrank: {
    problemsSolved: 110, // Update HackerRank problems solved
    badgesEarned: 4,     // Update number of HackerRank badges earned
  }
};

/**
 * ==========================================
 * CORE PORTFOLIO ENGINE (Do not edit unless needed)
 * ==========================================
 */

function initializePortfolio() {
  // Initialize dark mode theme immediately
  initTheme();

  // Highlight current page in navigation
  highlightActiveLink();

  // Handle responsive mobile menu toggle
  setupMobileMenu();

  // Setup page fade-in on load
  document.body.classList.add("page-fade-in");

  // Setup scroll-triggered reveal animations
  setupScrollReveal();

  // Setup form handling if on contact page
  if (document.getElementById("contact-form")) {
    setupContactForm();
  }

  loadAndRenderPortfolio()
    .then((data) => {
      if (document.getElementById("leetcode-easy-val")) {
        renderCodingStats(data.settings?.codingStats);
      }
      if (document.getElementById("cert-lightbox")) setupCertificationsLightbox();
      setupScrollReveal();
    })
    .catch((error) => {
      console.error("Portfolio content could not be loaded.", error);
      const main = document.querySelector("main");
      if (main) {
        const message = document.createElement("p");
        message.className = "mx-auto max-w-2xl px-4 py-16 text-center text-slate-600 dark:text-slate-300";
        message.setAttribute("role", "alert");
        message.textContent = `Portfolio content could not be loaded: ${error.message}`;
        main.replaceChildren(message);
      }
    });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializePortfolio, { once: true });
} else {
  initializePortfolio();
}

/**
 * THEME MANAGEMENT (Dark / Light Mode Toggle)
 * The preference is shared across pages and falls back to the system preference.
 */
function initTheme() {
  const toggleBtn = document.getElementById("theme-toggle");
  if (!toggleBtn) return;

  const savedTheme = localStorage.getItem("theme");
  const startsDark = savedTheme
    ? savedTheme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(startsDark);

  toggleBtn.addEventListener("click", () => {
    const isDark = !document.documentElement.classList.contains("dark");
    applyTheme(isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
  });
}

function applyTheme(isDark) {
  document.documentElement.classList.toggle("dark", isDark);
  updateThemeIcon(isDark);
}

function updateThemeIcon(isDark) {
  const icon = document.getElementById("theme-toggle-icon");
  if (!icon) return;

  if (isDark) {
    // Show sun icon for switching to light mode
    icon.className = "fa-solid fa-sun text-amber-400 text-lg transition-transform duration-300 hover:rotate-45";
  } else {
    // Show moon icon for switching to dark mode
    icon.className = "fa-solid fa-moon text-slate-700 text-lg transition-transform duration-300 hover:-rotate-12";
  }

  const toggleBtn = document.getElementById("theme-toggle");
  if (toggleBtn) {
    toggleBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    toggleBtn.setAttribute("aria-pressed", String(isDark));
  }
}

/**
 * ACTIVE PAGE HIGHLIGHTING
 * Parses the current file name and matches with the navbar link.
 */
function highlightActiveLink() {
  const path = window.location.pathname;
  const page = path.split("/").pop() || "index.html";
  
  const navLinks = document.querySelectorAll(".nav-link");
  navLinks.forEach(link => {
    const href = link.getAttribute("href");
    if (href === page || (page === "" && href === "index.html")) {
      link.classList.add("nav-link-active");
    } else {
      link.classList.remove("nav-link-active");
    }
  });
}

/**
 * RESPONSIVE MOBILE MENU
 */
function setupMobileMenu() {
  const burger = document.getElementById("menu-burger");
  const menu = document.getElementById("mobile-menu");
  if (!burger || !menu) return;

  burger.addEventListener("click", () => {
    menu.classList.toggle("hidden");
    menu.classList.toggle("flex");
    
    // Toggle burger icon animation
    const icon = burger.querySelector("i");
    if (icon) {
      if (menu.classList.contains("hidden")) {
        icon.className = "fa-solid fa-bars text-xl";
      } else {
        icon.className = "fa-solid fa-xmark text-xl";
      }
    }
  });
}

/**
 * SCROLL REVEAL EFFECT
 * Uses IntersectionObserver to reveal sections as they scroll into view.
 */
function setupScrollReveal() {
  const reveals = document.querySelectorAll(".reveal, .reveal-left, .reveal-right");
  if (reveals.length === 0) return;

  const observerOptions = {
    root: null, // viewport
    threshold: 0.15, // 15% in view
    rootMargin: "0px 0px -50px 0px"
  };

  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("reveal-visible");
        // Optional: stop observing once revealed
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  reveals.forEach(el => observer.observe(el));
}

/**
 * CODING PROFILES STATS LOADER & COUNT-UP
 * Sets up values from the top of this script and animates them.
 */
function renderCodingStats(codingStats = CODING_STATS) {
  // Leetcode
  const ltEasy = codingStats.leetcode?.easy ?? CODING_STATS.leetcode.easy;
  const ltMed = codingStats.leetcode?.medium ?? CODING_STATS.leetcode.medium;
  const ltHard = codingStats.leetcode?.hard ?? CODING_STATS.leetcode.hard;
  const ltTotal = ltEasy + ltMed + ltHard;

  document.getElementById("leetcode-total").setAttribute("data-target", ltTotal);
  document.getElementById("leetcode-easy-val").innerText = ltEasy;
  document.getElementById("leetcode-medium-val").innerText = ltMed;
  document.getElementById("leetcode-hard-val").innerText = ltHard;

  // CodeChef
  document.getElementById("codechef-solved").setAttribute("data-target", codingStats.codechef?.problemsSolved ?? CODING_STATS.codechef.problemsSolved);
  document.getElementById("codechef-stars").innerText = codingStats.codechef?.starRating ?? CODING_STATS.codechef.starRating;

  // HackerRank
  document.getElementById("hackerrank-solved").setAttribute("data-target", codingStats.hackerrank?.problemsSolved ?? CODING_STATS.hackerrank.problemsSolved);
  document.getElementById("hackerrank-badges").innerText = codingStats.hackerrank?.badgesEarned ?? CODING_STATS.hackerrank.badgesEarned;

  // LeetCode bar widths
  const easyPct = Math.round((ltEasy / ltTotal) * 100) || 0;
  const medPct = Math.round((ltMed / ltTotal) * 100) || 0;
  const hardPct = Math.round((ltHard / ltTotal) * 100) || 0;

  // Initialize count-up on elements with data-target
  const countUpElements = document.querySelectorAll("[data-target]");
  
  const animateCount = (el) => {
    const target = parseInt(el.getAttribute("data-target"), 10);
    const duration = 1500; // 1.5 seconds
    const startTime = performance.now();

    const updateCount = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing outQuad
      const easedProgress = progress * (2 - progress);
      const currentVal = Math.floor(easedProgress * target);
      
      el.innerText = currentVal;

      if (progress < 1) {
        requestAnimationFrame(updateCount);
      } else {
        el.innerText = target;
      }
    };

    requestAnimationFrame(updateCount);
  };

  // Trigger count up and progress bar animations with observer
  const statsSection = document.querySelector(".stats-container");
  if (statsSection) {
    const statsObserver = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        countUpElements.forEach(animateCount);
        
        // Animate the LeetCode breakdown bars
        setTimeout(() => {
          const easyBar = document.getElementById("leetcode-easy-bar");
          const medBar = document.getElementById("leetcode-medium-bar");
          const hardBar = document.getElementById("leetcode-hard-bar");
          
          if (easyBar) easyBar.style.width = `${easyPct}%`;
          if (medBar) medBar.style.width = `${medPct}%`;
          if (hardBar) hardBar.style.width = `${hardPct}%`;
        }, 300);

        statsObserver.unobserve(statsSection);
      }
    }, { threshold: 0.1 });

    statsObserver.observe(statsSection);
  }
}

function setupContactForm() {
  const form = document.getElementById("contact-form");
  const successMsg = document.getElementById("form-success-message");
  if (!form || !successMsg) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const recipient = document.querySelector("#contact-email strong")?.textContent.trim();
    if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      showToast("The contact email address is not available.");
      return;
    }
    const values = new FormData(form);
    const subject = String(values.get("subject") || "Portfolio contact");
    const body = [
      `Name: ${values.get("name") || ""}`,
      `Email: ${values.get("email") || ""}`,
      "",
      String(values.get("message") || ""),
    ].join("\n");
    window.location.href = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    successMsg.textContent = "Your email application will open with your message ready to send.";
    successMsg.classList.remove("hidden");
    successMsg.classList.add("flex");
  });
}

/**
 * CERTIFICATIONS INTERACTIVE LIGHTBOX MODAL
 * Loads the metadata dynamically from the clicked card, updates the
 * image and textual verification values, and launches a hardware-accelerated
 * lightbox scaling animation with Escape key & backdrop listeners.
 */
function setupCertificationsLightbox() {
  const lightbox = document.getElementById("cert-lightbox");
  const panel = document.getElementById("lightbox-panel");
  const cards = document.querySelectorAll(".cert-card");

  // Elements inside lightbox
  const img = document.getElementById("lightbox-image");
  const title = document.getElementById("lightbox-title");
  const issuer = document.getElementById("lightbox-issuer");
  const date = document.getElementById("lightbox-date");
  const idEl = document.getElementById("lightbox-id");
  const desc = document.getElementById("lightbox-desc");
  const verifyBtn = document.getElementById("lightbox-verify-btn");
  const badgeImg = document.getElementById("lightbox-badge");

  // Close buttons
  const closeBtn = document.getElementById("lightbox-close-btn");
  const desktopClose = document.getElementById("lightbox-desktop-close");
  const mobileClose = document.getElementById("lightbox-mobile-close");

  if (!lightbox || !panel) return;

  // Open Lightbox
  const openLightbox = (card) => {
    const certTitle = card.getAttribute("data-cert-title");
    const certIssuer = card.getAttribute("data-cert-issuer");
    const certDate = card.getAttribute("data-cert-date");
    const certId = card.getAttribute("data-cert-id");
    const certDesc = card.getAttribute("data-cert-desc");
    const certImage = card.getAttribute("data-cert-image");
    const certDocument = card.getAttribute("data-cert-document");
    const certVerify = card.getAttribute("data-cert-verify");
    const certBadge = card.getAttribute("data-cert-badge");

    // Populate data
    if (!certImage && certDocument) {
      window.open(certDocument, "_blank", "noopener,noreferrer");
      return;
    }
    img.src = certImage;
    img.alt = `${certTitle} Certificate Photo`;
    title.innerText = certTitle;
    issuer.innerText = certIssuer;
    date.innerText = certDate;
    idEl.innerText = certId;
    desc.innerText = certDesc;
    verifyBtn.href = certVerify;

    if (badgeImg) {
      if (certBadge) {
        badgeImg.src = certBadge;
        badgeImg.alt = `${certTitle} Badge`;
        badgeImg.classList.remove("hidden");
      } else {
        badgeImg.classList.add("hidden");
      }
    }

    // Show modal with animation
    lightbox.classList.remove("pointer-events-none", "opacity-0");
    lightbox.classList.add("opacity-100");
    panel.classList.remove("scale-95");
    panel.classList.add("scale-100");
    document.body.style.overflow = "hidden"; // Prevent scrolling behind
  };

  // Close Lightbox
  const closeLightbox = () => {
    lightbox.classList.remove("opacity-100");
    lightbox.classList.add("opacity-0", "pointer-events-none");
    panel.classList.remove("scale-100");
    panel.classList.add("scale-95");
    document.body.style.overflow = ""; // Re-enable scrolling
    
    // Clean up src after transition to avoid flicker on next open
    setTimeout(() => {
      img.src = "";
      if (badgeImg) {
        badgeImg.src = "";
      }
    }, 300);
  };

  // Attach click to cards
  cards.forEach(card => {
    card.addEventListener("click", () => openLightbox(card));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLightbox(card);
      }
    });
  });

  // Close triggers
  if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
  if (desktopClose) desktopClose.addEventListener("click", closeLightbox);
  if (mobileClose) mobileClose.addEventListener("click", closeLightbox);

  // Close on backdrop click (only if clicking the outer overlay container)
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) {
      closeLightbox();
    }
  });

  // Close on Escape key press
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightbox.classList.contains("pointer-events-none")) {
      closeLightbox();
    }
  });
}

/**
 * GENTLE TOAST NOTIFICATION UTILITY
 */
function showToast(message) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-sm font-medium px-4 py-3 rounded-lg shadow-xl border border-slate-700/50 flex items-center gap-2 animate-bounce pointer-events-auto transition-all duration-300 transform translate-y-4 opacity-0";
  const icon = document.createElement("i");
  icon.className = "fa-solid fa-circle-info text-sky-400";
  const text = document.createElement("span");
  text.textContent = message;
  toast.append(icon, text);
  
  container.appendChild(toast);

  // Transition in
  setTimeout(() => {
    toast.classList.remove("translate-y-4", "opacity-0");
  }, 10);

  // Fade out and remove
  setTimeout(() => {
    toast.classList.add("opacity-0", "translate-y-2");
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}
