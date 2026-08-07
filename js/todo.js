// ===== 待办清单应用 =====

// 数据统一存放在 localStorage 的 key（刷新、关闭页面后仍然保留）
const STORAGE_KEY = "jiujian_todo_tasks";

// 当前筛选状态：all 全部 / active 进行中 / completed 已完成
let currentFilter = "all";

// 单击延迟定时器：区分“单击切换”和“双击编辑”
let clickTimer = null;

// 任务数组：每项是 { id, text, done }
let tasks = loadTasks();

// 获取页面元素
const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoList = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const todoCount = document.getElementById("todo-count");
const clearCompletedBtn = document.getElementById("clear-completed");
const filterBtns = document.querySelectorAll(".filter-btn");

// 1. 从 localStorage 读取任务
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

// 2. 保存任务到 localStorage
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// 3. 生成唯一 id
function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// 4. 添加任务
function addTask(text) {
  tasks.push({
    id: createId(),
    text: text,
    done: false,
  });
  saveTasks();
  render();
}

// 5. 删除任务
function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  render();
}

// 6. 切换完成 / 未完成状态
function toggleTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (task) {
    task.done = !task.done;
    saveTasks();
    render();
  }
}

// 7. 修改任务文字
function editTask(id, newText) {
  const task = tasks.find((item) => item.id === id);
  if (task && newText.trim() !== "") {
    task.text = newText.trim();
    saveTasks();
  }
  render();
}

// 8. 清除所有已完成任务
function clearCompleted() {
  tasks = tasks.filter((task) => !task.done);
  saveTasks();
  render();
}

// 9. 根据当前筛选条件取出要显示的任务
function getVisibleTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.done);
  }
  if (currentFilter === "completed") {
    return tasks.filter((task) => task.done);
  }
  return tasks;
}

// 10. 渲染任务列表
function render() {
  const visibleTasks = getVisibleTasks();

  // 列表为空时显示提示（区分“完全没有任务”和“当前筛选下没有任务”）
  if (tasks.length === 0) {
    emptyState.textContent = "还没有任务，先添加一件小事吧 🎯";
  } else {
    emptyState.textContent = "当前筛选下没有任务";
  }
  emptyState.hidden = visibleTasks.length > 0;

  todoList.innerHTML = "";

  visibleTasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = "todo-item" + (task.done ? " done" : "");
    li.dataset.id = task.id;

    // 圆形复选框：点击切换完成状态
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-check";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", task.done ? "标记为未完成" : "标记为已完成");
    checkbox.addEventListener("change", () => toggleTask(task.id));

    // 任务文字：单击整行文字也可切换，双击进入编辑
    const span = document.createElement("span");
    span.className = "todo-text";
    span.textContent = task.text;
    span.title = "单击切换 · 双击编辑";
    span.addEventListener("click", () => {
      clearTimeout(clickTimer);
      clickTimer = setTimeout(() => toggleTask(task.id), 250);
    });
    span.addEventListener("dblclick", () => {
      clearTimeout(clickTimer);
      startEdit(li, task.id, task.text);
    });

    // 删除按钮：先播放消失动画再真正删除
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "delete-btn";
    delBtn.textContent = "✕";
    delBtn.setAttribute("aria-label", "删除任务");
    delBtn.addEventListener("click", () => {
      li.classList.add("removing");
      setTimeout(() => deleteTask(task.id), 200);
    });

    li.append(checkbox, span, delBtn);
    todoList.appendChild(li);
  });

  // 更新底部“剩余待办”统计
  const remaining = tasks.filter((task) => !task.done).length;
  todoCount.textContent = remaining + " 项待完成";
}

// 11. 双击任务文字进入编辑模式
function startEdit(li, id, oldText) {
  // 防止重复进入编辑模式
  if (li.querySelector(".todo-edit")) return;

  const span = li.querySelector(".todo-text");
  const input = document.createElement("input");
  input.type = "text";
  input.className = "todo-edit";
  input.value = oldText;
  input.maxLength = 100;

  span.replaceWith(input);
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);

  let finished = false;
  function finish(save) {
    if (finished) return;
    finished = true;
    const newText = input.value.trim();
    editTask(id, save && newText !== "" ? newText : oldText);
  }

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      finish(true);
    } else if (event.key === "Escape") {
      finish(false);
    }
  });

  input.addEventListener("blur", () => finish(true));
}

// 12. 表单提交：添加任务
todoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = todoInput.value.trim();
  if (text === "") return;
  addTask(text);
  todoInput.value = "";
  todoInput.focus();
});

// 13. 筛选按钮切换
filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    filterBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    render();
  });
});

// 14. 清除已完成任务
clearCompletedBtn.addEventListener("click", clearCompleted);

// 启动：首次渲染
render();
