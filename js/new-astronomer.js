(function () {
  "use strict";

  function ready(callback) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", callback);
    } else {
      callback();
    }
  }

  function copyText(text) {
    function fallbackCopy() {
      var field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.left = "-9999px";
      document.body.appendChild(field);
      field.select();
      try {
        return document.execCommand("copy") ? Promise.resolve() : Promise.reject();
      } catch (error) {
        return Promise.reject(error);
      } finally {
        document.body.removeChild(field);
      }
    }

    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(fallbackCopy);
    }
    return fallbackCopy();
  }

  function installCodeButtons() {
    document.querySelectorAll(".markdown pre").forEach(function (pre) {
      var code = pre.querySelector("code");
      if (!code || pre.querySelector(".copy-code-button")) return;

      var button = document.createElement("button");
      button.type = "button";
      button.className = "copy-code-button";
      button.setAttribute("aria-label", "Copy code");
      button.textContent = "Copy";
      button.addEventListener("click", function () {
        copyText(code.innerText).then(function () {
          button.textContent = "Copied";
          button.classList.add("copied");
          window.setTimeout(function () {
            button.textContent = "Copy";
            button.classList.remove("copied");
          }, 1400);
        }).catch(function () {
          button.textContent = "Failed";
          window.setTimeout(function () { button.textContent = "Copy"; }, 1400);
        });
      });
      pre.appendChild(button);
    });
  }

  function installNavigation() {
    var nav = document.querySelector(".site-navbar");
    if (!nav) return;

    function update() {
      nav.classList.toggle("top-nav-collapse", window.scrollY > 50);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  function installTableOfContents() {
    var toc = document.getElementById("page-scrollspy");
    if (!toc) return;
    var entries = Array.from(toc.querySelectorAll("a[href^='#']"), function (link) {
      return { link: link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1))) };
    }).filter(function (entry) { return entry.heading; });
    var active;

    function update() {
      var root = document.documentElement;
      // Allow one pixel for rounding when scrolling to a fractional heading position.
      var offset = parseFloat(getComputedStyle(root).scrollPaddingTop);
      var current;
      for (var entry of entries) {
        if (entry.heading.getBoundingClientRect().top > offset + 1) break;
        current = entry;
      }
      // Several anchors can share the same final scroll position on short pages.
      if (window.scrollY + window.innerHeight >= root.scrollHeight - 1) {
        current = entries.find(function (entry) {
          return entry.link.hash === location.hash && entry.heading.getBoundingClientRect().top >= offset - 1;
        }) || entries[entries.length - 1];
      }
      if (current === active) return;
      active = current;
      toc.querySelectorAll(".active").forEach(function (link) { link.classList.remove("active"); });
      if (!current) return;
      for (var item = current.link.closest("li"); item; item = item.parentElement.closest("li")) {
        item.querySelector("a").classList.add("active");
      }
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("hashchange", update);
  }

  window.addEventListener("load", installTableOfContents);

  function installLinkFeedback() {
    document.addEventListener("pointerdown", function (event) {
      if (event.button !== 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var link = event.target.closest(".site-navbar .nav-link, .site-navbar .dropdown-item, .pagination .page-link");
      if (!link) return;
      var rect = link.getBoundingClientRect();
      var ripple = document.createElement("span");
      ripple.className = "link-ripple";
      ripple.style.left = (event.clientX - rect.left) + "px";
      ripple.style.top = (event.clientY - rect.top) + "px";
      link.appendChild(ripple);
      ripple.animate([
        { transform: "scale(0)", opacity: 0.4 },
        { transform: "scale(1)", opacity: 0 }
      ], 600).onfinish = function () { ripple.remove(); };
    });
  }

  function installCarouselBehavior() {
    var header = document.getElementById("site-header");
    if (!header || header.querySelectorAll(".carousel-item").length < 2) return;
    var carousel = bootstrap.Carousel.getOrCreateInstance(header, { pause: false });
    if (header.dataset.bsInterval === "false") return;

    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function updatePlayback() {
      if (reducedMotion.matches || header.matches(":focus-within, :hover")) {
        carousel.pause();
      } else {
        carousel.cycle();
      }
    }
    header.addEventListener("mouseenter", updatePlayback);
    header.addEventListener("mouseleave", updatePlayback);
    header.addEventListener("focusin", updatePlayback);
    header.addEventListener("focusout", updatePlayback);
    reducedMotion.addEventListener("change", updatePlayback);
    updatePlayback();
  }

  function installPostFilter() {
    var filter = document.querySelector(".post-filter");
    if (!filter) return;
    var input = filter.querySelector("input");
    var status = filter.querySelector('[role="status"]');
    var posts = document.querySelectorAll("#post-list .post-item");
    function update() {
      var query = input.value.trim().toLowerCase();
      var count = 0;
      posts.forEach(function (post) {
        var text = post.querySelector("a").textContent + " " + post.dataset.keywords;
        post.hidden = !text.toLowerCase().includes(query);
        if (!post.hidden) count++;
      });
      status.textContent = query ? (count ? count + " of " + posts.length + " posts" : "No matching posts") : "";
    }
    filter.hidden = false;
    input.addEventListener("input", update);
    update();
  }

  ready(function () {
    installNavigation();
    installLinkFeedback();
    installPostFilter();
    installCodeButtons();
    installCarouselBehavior();
  });
})();
