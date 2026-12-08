/* ==========================================================================
   DNDL 3.0 · Interaction layer
   Dependency-free. Progressive enhancement only: every feature works without
   pointer motion or animation; dialogs fall back to native <dialog>.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  function all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  /* ---------------------------------------------------------------- theme */
  function initTheme() {
    var stored = null;
    try { stored = window.localStorage.getItem("dndl-theme"); } catch (error) { stored = null; }
    if (stored === "terminal" || stored === "paper") {
      document.documentElement.dataset.theme = stored;
    }
    function applyTheme(next) {
      document.documentElement.dataset.theme = next;
      try { window.localStorage.setItem("dndl-theme", next); } catch (error) {}
      all("[data-theme-toggle], [data-theme-set]").forEach(syncThemeButton);
    }
    all("[data-theme-toggle]").forEach(function (button) {
      syncThemeButton(button);
      button.addEventListener("click", function () {
        applyTheme(document.documentElement.dataset.theme === "terminal" ? "paper" : "terminal");
      });
    });
    all("[data-theme-set]").forEach(function (button) {
      syncThemeButton(button);
      button.addEventListener("click", function () { applyTheme(button.getAttribute("data-theme-set")); });
    });
    all("[data-density-set]").forEach(function (button) {
      button.addEventListener("click", function () {
        var value = button.getAttribute("data-density-set");
        if (value === "standard") delete document.documentElement.dataset.density;
        else document.documentElement.dataset.density = value;
        all("[data-density-set]").forEach(function (item) {
          item.setAttribute("aria-pressed", item === button ? "true" : "false");
        });
      });
    });
  }
  function syncThemeButton(button) {
    var terminal = document.documentElement.dataset.theme === "terminal";
    if (button.hasAttribute("data-theme-set")) {
      button.setAttribute("aria-pressed", button.getAttribute("data-theme-set") === (terminal ? "terminal" : "paper") ? "true" : "false");
      return;
    }
    button.setAttribute("aria-pressed", terminal ? "true" : "false");
    var label = button.getAttribute("data-theme-label") || "主题";
    button.setAttribute("aria-label", label + (terminal ? "：切换为纸面" : "：切换为终端"));
  }

  /* --------------------------------------------------------------- dialog */
  function initDialogs() {
    all("[data-dialog-open]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var dialog = document.getElementById(trigger.getAttribute("data-dialog-open"));
        if (!dialog || typeof dialog.showModal !== "function") return;
        dialog.__dndlReturn = trigger;
        dialog.showModal();
      });
    });
    all("dialog").forEach(function (dialog) {
      all("[data-dialog-close]", dialog).forEach(function (button) {
        button.addEventListener("click", function () { dialog.close(); });
      });
      dialog.addEventListener("close", function () {
        if (dialog.__dndlReturn && document.contains(dialog.__dndlReturn)) {
          dialog.__dndlReturn.focus();
        }
        dialog.__dndlReturn = null;
      });
      dialog.addEventListener("click", function (event) {
        if (event.target !== dialog) return;
        var rect = dialog.getBoundingClientRect();
        var inside = event.clientX >= rect.left && event.clientX <= rect.right &&
                     event.clientY >= rect.top && event.clientY <= rect.bottom;
        if (!inside) dialog.close();
      });
    });
  }

  /* ----------------------------------------------------------------- tabs */
  function initTabs() {
    all("[data-tabs]").forEach(function (group) {
      var tabs = all('[role="tab"]', group);
      var panels = all('[role="tabpanel"]', group);
      if (!tabs.length) return;
      function select(tab, focus) {
        tabs.forEach(function (item) {
          var active = item === tab;
          item.setAttribute("aria-selected", active ? "true" : "false");
          item.tabIndex = active ? 0 : -1;
          var panel = document.getElementById(item.getAttribute("aria-controls"));
          if (panel) panel.hidden = !active;
        });
        if (focus) tab.focus();
      }
      tabs.forEach(function (tab, index) {
        tab.addEventListener("click", function () { select(tab, false); });
        tab.addEventListener("keydown", function (event) {
          var next = null;
          if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
          if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
          if (event.key === "Home") next = tabs[0];
          if (event.key === "End") next = tabs[tabs.length - 1];
          if (next) { event.preventDefault(); select(next, true); }
        });
      });
      select(tabs.filter(function (tab) { return tab.getAttribute("aria-selected") === "true"; })[0] || tabs[0], false);
      if (panels.length) panels.forEach(function (panel) { panel.setAttribute("role", "tabpanel"); });
    });
  }

  /* ----------------------------------------------------------------- menu */
  function initMenus() {
    var open = null;
    function closeMenu() {
      if (!open) return;
      open.menu.hidden = true;
      open.trigger.setAttribute("aria-expanded", "false");
      open = null;
    }
    all("[data-menu-trigger]").forEach(function (trigger) {
      var id = trigger.getAttribute("data-menu-trigger");
      var menu = document.getElementById(id);
      if (!menu) return;
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("aria-haspopup", "true");
      trigger.addEventListener("click", function (event) {
        event.stopPropagation();
        var isOpen = open && open.menu === menu;
        closeMenu();
        if (!isOpen) {
          menu.hidden = false;
          trigger.setAttribute("aria-expanded", "true");
          open = { trigger: trigger, menu: menu };
          var first = menu.querySelector("[role=menuitem], button");
          if (first) first.focus();
        }
      });
    });
    document.addEventListener("click", function (event) {
      if (open && !open.menu.contains(event.target) && !open.trigger.contains(event.target)) closeMenu();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && open) {
        var trigger = open.trigger;
        closeMenu();
        trigger.focus();
      }
    });
  }

  /* -------------------------------------------------------- inline expand */
  function initExpand() {
    all("[data-expand-trigger]").forEach(function (trigger) {
      var id = trigger.getAttribute("aria-controls");
      var panel = id ? document.getElementById(id) : null;
      if (!panel) return;
      var inner = panel.querySelector(".d3-expand__inner");
      function setOpen(open, focus) {
        panel.classList.toggle("is-open", open);
        trigger.setAttribute("aria-expanded", open ? "true" : "false");
        if (inner) {
          if (open) inner.removeAttribute("inert");
          else inner.setAttribute("inert", "");
        }
        if (open && focus) {
          var heading = panel.querySelector("h3, h4, [tabindex]");
          if (heading) heading.focus();
        }
      }
      setOpen(trigger.getAttribute("aria-expanded") === "true", false);
      trigger.addEventListener("click", function () {
        var willOpen = !panel.classList.contains("is-open");
        var group = trigger.closest("[data-expand-group]");
        if (willOpen && group) {
          all("[data-expand-trigger]", group).forEach(function (other) {
            if (other !== trigger && other.getAttribute("aria-expanded") === "true") other.click();
          });
        }
        setOpen(willOpen, willOpen);
      });
    });
  }

  /* -------------------------------------------------------- range outputs */
  function initRanges() {
    all("[data-range]").forEach(function (input) {
      var output = document.getElementById(input.getAttribute("data-range"));
      if (!output) return;
      function sync() { output.textContent = input.value; }
      input.addEventListener("input", sync);
      sync();
    });
  }

  /* ------------------------------------------------------------- parallax */
  function initDepth() {
    all("[data-depth-root]").forEach(function (root) {
      var layers = all("[data-depth]", root);
      if (!layers.length) return;
      var frame = null;
      var max = parseFloat(root.getAttribute("data-depth-max") || "10");
      function reset() {
        root.classList.add("is-resetting");
        layers.forEach(function (layer) { layer.style.transform = ""; });
        window.setTimeout(function () { root.classList.remove("is-resetting"); }, 320);
      }
      function onMove(event) {
        if (!finePointer.matches || reduceMotion.matches) return;
        if (frame) return;
        frame = window.requestAnimationFrame(function () {
          frame = null;
          var rect = root.getBoundingClientRect();
          var nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
          var ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
          layers.forEach(function (layer) {
            var depth = parseFloat(layer.getAttribute("data-depth") || "1");
            layer.style.transform = "translate3d(" + (-nx * max * depth).toFixed(2) + "px," + (-ny * max * depth).toFixed(2) + "px,0)";
          });
        });
      }
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", reset);
      finePointer.addEventListener("change", function () { if (!finePointer.matches) reset(); });
      reduceMotion.addEventListener("change", function () { if (reduceMotion.matches) reset(); });
    });
  }

  /* ------------------------------------------------------------ tilt cards */
  function initTilt() {
    all("[data-tilt]").forEach(function (element) {
      var frame = null;
      element.addEventListener("pointermove", function (event) {
        if (!finePointer.matches || reduceMotion.matches) return;
        if (frame) return;
        frame = window.requestAnimationFrame(function () {
          frame = null;
          var rect = element.getBoundingClientRect();
          var rx = ((event.clientY - rect.top) / rect.height - 0.5) * -5;
          var ry = ((event.clientX - rect.left) / rect.width - 0.5) * 5;
          element.style.transform = "perspective(900px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
        });
      });
      element.addEventListener("pointerleave", function () {
        element.style.transform = "";
      });
    });
  }

  /* --------------------------------------------------------------- helpers */
  function initYear() {
    all("[data-year]").forEach(function (element) { element.textContent = String(new Date().getFullYear()); });
  }

  function init() {
    initTheme();
    initDialogs();
    initTabs();
    initMenus();
    initExpand();
    initRanges();
    initDepth();
    initTilt();
    initYear();
    document.documentElement.classList.add("d3-ready");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.DNDL = {
    init: init,
    version: "3.0.0",
    tokens: {
      get: function (name) { return getComputedStyle(document.documentElement).getPropertyValue("--d3-" + name).trim(); }
    }
  };
})();
