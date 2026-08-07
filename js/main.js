// ===== 1. 页脚自动显示当前年份 =====
const yearSpan = document.getElementById("year");
yearSpan.textContent = new Date().getFullYear();

// ===== 2. 移动端菜单展开 / 收起 =====
const menuToggle = document.getElementById("menu-toggle");
const navMenu = document.getElementById("nav-menu");

menuToggle.addEventListener("click", () => {
  const isOpen = navMenu.classList.toggle("open");
  menuToggle.classList.toggle("open", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "收起菜单" : "打开菜单");
});

// ===== 3. 点击导航链接平滑滚动，移动端同时关闭菜单 =====
document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", (event) => {
    const href = link.getAttribute("href");

    // 站内锚点（#开头）才平滑滚动；跨页面链接（如项目子页面）正常跳转
    if (href && href.startsWith("#")) {
      event.preventDefault();
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      }
    }

    // 移动端点击后收起菜单
    navMenu.classList.remove("open");
    menuToggle.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "打开菜单");
  });
});

// ===== 4. 页面滚动时给导航栏加阴影 =====
const header = document.querySelector("header");
window.addEventListener("scroll", () => {
  header.classList.toggle("scrolled", window.scrollY > 10);
});

// ===== 5. 联系表单校验（先不做真实发送） =====
const form = document.getElementById("contact-form");

// 项目子页面没有联系表单，这里直接跳过，避免报错
if (form) {
  initContactForm(form);
}

function initContactForm(form) {
  const successMsg = document.getElementById("form-success");
  const errorMsg = document.getElementById("form-error");
  const submitBtn = document.getElementById("submit-btn");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function showError(input, errorEl, message) {
  input.classList.add("invalid");
  errorEl.textContent = message;
}

function clearError(input, errorEl) {
  input.classList.remove("invalid");
  errorEl.textContent = "";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  let valid = true;

  const name = form.name;
  const email = form.email;
  const message = form.message;
  const nameError = document.getElementById("name-error");
  const emailError = document.getElementById("email-error");
  const messageError = document.getElementById("message-error");

  // 必填项校验
  if (name.value.trim() === "") {
    showError(name, nameError, "请填写你的名字");
    valid = false;
  } else {
    clearError(name, nameError);
  }

  if (email.value.trim() === "") {
    showError(email, emailError, "请填写邮箱");
    valid = false;
  } else if (!emailPattern.test(email.value.trim())) {
    showError(email, emailError, "邮箱格式不正确，例如 name@example.com");
    valid = false;
  } else {
    clearError(email, emailError);
  }

  if (message.value.trim() === "") {
    showError(message, messageError, "请写几句留言内容");
    valid = false;
  } else {
    clearError(message, messageError);
  }

  // 全部通过则通过 FormSubmit 真实发送（AJAX 方式，不刷新页面）
  if (valid) {
    submitBtn.disabled = true;
    submitBtn.textContent = "发送中…";

    fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: {
        Accept: "application/json",
      },
    })
      .then((response) => {
        if (response.ok) {
          successMsg.hidden = false;
          errorMsg.hidden = true;
          form.reset();
          setTimeout(() => {
            successMsg.hidden = true;
          }, 4000);
        } else {
          throw new Error("submit failed");
        }
      })
      .catch(() => {
        errorMsg.hidden = false;
        setTimeout(() => {
          errorMsg.hidden = true;
        }, 6000);
      })
      .finally(() => {
        submitBtn.disabled = false;
        submitBtn.textContent = "发送留言";
      });
  }
});

// 输入过程中实时清除对应的错误提示
form.querySelectorAll("input, textarea").forEach((input) => {
  input.addEventListener("input", () => {
    input.classList.remove("invalid");
    const errorEl = document.getElementById(input.id + "-error");
    if (errorEl) {
      errorEl.textContent = "";
    }
  });
});
}

// ===== 6. 滚动渐显动画（页面更自然灵动） =====
if ("IntersectionObserver" in window) {
  const revealEls = document.querySelectorAll(".reveal");
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("reveal-show");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealEls.forEach((el) => {
    el.classList.add("reveal-init");
    revealObserver.observe(el);
  });
}
