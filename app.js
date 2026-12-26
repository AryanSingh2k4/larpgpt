import {
  createIcons,
  Search,
  PanelLeft,
  SquarePen,
  Images,
  LibraryBig,
  PlugZap,
  LayoutGrid,
  Gift,
  HatGlasses,
  Plus,
  Brain,
  Mic,
  AudioLines,
  Image,
  Pencil,
  Globe,
  X,
  ArrowUp,
  Square,
} from "lucide";
import { marked } from "marked";
import purify from "dompurify";
const icons = {
  Search,
  PanelLeft,
  SquarePen,
  Images,
  LibraryBig,
  PlugZap,
  LayoutGrid,
  Gift,
  HatGlasses,
  Plus,
  Brain,
  Mic,
  AudioLines,
  Image,
  Pencil,
  Globe,
  X,
  ArrowUp,
  Square,
};
const draw = () => createIcons({ icons });
const $ = (s) => document.querySelector(s),
  body = document.body,
  box = $("textarea"),
  modal = $("dialog"),
  panel = $("article"),
  log = $("#log");
const mobile = () => innerWidth <= 850;
body.classList.toggle("closed", mobile());
for (const id of ["open", "collapse", "shade"])
  $("#" + id).onclick = () => body.classList.toggle("closed");
function add(parent, tag, text, fn) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  if (fn) el.onclick = fn;
  return el;
}
function show(title, info) {
  panel.replaceChildren();
  add(panel, "h2", title);
  if (info) add(panel, "p", info);
  modal.showModal();
}
$("#close").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
function dictate() {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech)
    return show(
      "Voice input",
      "Speech recognition is unavailable in this browser.",
    );
  const rec = new Speech();
  rec.onresult = (e) => draft(box.value + e.results[0][0].transcript);
  rec.onerror = () =>
    show("Voice input", "Check your microphone and browser permissions.");
  rec.onend = () => $("#mic").classList.remove("active");
  rec.start();
  $("#mic").classList.add("active");
}
$("#mic").onclick = dictate;
import { get, set } from "idb-keyval";
import { layers, inspect } from "./analysis.mjs";
let pending = [];
const chats = (await get("threads")) || JSON.parse(localStorage.chats || "[]");
const projects = JSON.parse(localStorage.projects || "[]");
const config = await fetch("/api/config")
  .then((r) => r.json())
  .catch(() => ({}));
let custom = JSON.parse(localStorage.provider || "null"),
  key = "",
  chat,
  controller,
  temporary,
  mode = "Chat";
const click = (parent, text, fn) => add(parent, "button", text, fn);
const header = $("main header");
const modelBtn = click(header, "", settings);
header.insertBefore(modelBtn, header.children[1]);
modelBtn.id = "model";
const workspace = add(body, "section", "");
workspace.id = "workspace";
const openTools = click(header, "Workspace", tools);
header.insertBefore(openTools, $("#temp"));
openTools.id = "tools";
function persist() {
  localStorage.projects = JSON.stringify(projects);
  set("threads", chats)
    .then(() => localStorage.removeItem("chats"))
    .catch(() =>
      show("Storage full", "Export chats from your profile before leaving."),
    );
  list();
}
function download(text, name) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([text]));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function field(label, value = "", type = "text") {
  const l = add(panel, "label", label),
    el = add(l, "input", "");
  el.type = type;
  el.value = value;
  el.autocomplete = "off";
  return el;
}
function settings() {
  show(
    "Model connection",
    "Use the server configuration or connect directly from this tab. Direct endpoints must allow browser requests (CORS).",
  );
  click(
    panel,
    "Server  ·  " +
      (config.configured ? config.model : "No provider configured"),
    () => {
      custom = null;
      key = "";
      localStorage.removeItem("provider");
      modal.close();
      sync();
    },
  );
  const url = field(
    "OpenAI-compatible base URL",
    custom?.baseURL || "https://api.openai.com/v1",
    "url",
  );
  const model = field("Model ID", custom?.model || "gpt-4o-mini");
  const token = field("API key · held in memory until reload", key, "password");
  url.oninput = () => (token.value = "");
  const status = add(panel, "p", "");
  function read() {
    const u = new URL(url.value.trim());
    if (
      (u.protocol !== "https:" &&
        !(
          ["localhost", "127.0.0.1"].includes(u.hostname) &&
          u.protocol === "http:"
        )) ||
      u.username ||
      u.password ||
      u.search ||
      u.hash ||
      !model.value.trim()
    )
      throw Error();
    return { baseURL: u.href.replace(/\/+$/, ""), model: model.value.trim() };
  }
  click(panel, "Find models", async () => {
    try {
      const r = await fetch(read().baseURL + "/models", {
        headers: token.value
          ? { Authorization: "Bearer " + token.value.trim() }
          : {},
        redirect: "error",
      });
      if (!r.ok) throw Error();
      const select = add(panel, "select", "");
      add(select, "option", "Choose a model");
      for (const item of (await r.json()).data) add(select, "option", item.id);
      select.onchange = () => (model.value = select.value);
    } catch {
      status.textContent =
        "Could not list models. Check URL, key or CORS, or enter the model manually.";
    }
  });
  click(panel, "Use direct connection", () => {
    try {
      custom = read();
      key = token.value.trim();
      localStorage.provider = JSON.stringify(custom);
      modal.close();
      sync();
    } catch {
      status.textContent = "Enter an HTTPS base URL and a model ID.";
    }
  }).className = "primary";
}
function row(parent, c) {
  const r = add(parent, "div", "");
  r.className = "row";
  click(r, (c.pin ? "★  " : "") + c.title, () => load(c));
  click(r, "•••", () => manage(c)).title = "Chat options";
}
function manage(c) {
  show("Chat options");
  const title = field("Name", c.title),
    select = add(panel, "select", "");
  add(select, "option", "No project").value = "";
  projects.forEach((p) => add(select, "option", p));
  select.value = c.project || "";
  click(panel, "Save changes", () => {
    c.title = title.value.trim() || c.title;
    c.project = select.value;
    persist();
    modal.close();
  });
  click(panel, c.pin ? "Unpin" : "Pin", () => {
    c.pin = !c.pin;
    persist();
    modal.close();
  });
  click(panel, "Download Markdown", () => report(c));
  click(panel, "Delete conversation", () => {
    if (confirm("Delete this conversation?")) {
      chats.splice(chats.indexOf(c), 1);
      if (c === chat) load();
      persist();
      modal.close();
    }
  }).className = "danger";
}
function report(c) {
  download(
    "# " +
      (c.title || "Workspace") +
      "\n\n" +
      c.messages
        .map(
          (m) =>
            "## " +
            m.role +
            "\n\n" +
            m.content +
            "\n" +
            (m.steps || []).map((s) => s.name + "\n" + s.result).join("\n"),
        )
        .join("\n\n") +
      "\n## Notes\n" +
      (c.notes || ""),
    "conversation.md",
  );
}
function list() {
  const r = $("#recents"),
    p = $("#projects");
  r.replaceChildren();
  p.replaceChildren();
  chats
    .slice()
    .sort((a, b) => Number(!!b.pin) - Number(!!a.pin))
    .forEach((c) => row(r, c));
  if (!chats.length) click(r, "No chats", () => load()).className = "empty";
  for (const name of projects)
    click(p, name, () => {
      show(name);
      click(panel, "＋ New chat", () => load(null, false, name));
      chats.filter((c) => c.project === name).forEach((c) => row(panel, c));
      click(panel, "Remove project", () => {
        if (confirm("Remove project and keep its chats?")) {
          projects.splice(projects.indexOf(name), 1);
          for (const c of [...chats, chat])
            if (c.project === name) c.project = "";
          persist();
          modal.close();
          sync();
        }
      });
    });
  if (!projects.length) click(p, "No projects", project).className = "empty";
}
function project() {
  show("New project");
  const name = field("Project name");
  name.focus();
  click(panel, "Create", () => {
    const n = name.value.trim();
    if (!n || projects.includes(n)) return;
    projects.push(n);
    persist();
    load(null, false, n);
  });
}
function sync() {
  modelBtn.textContent =
    (custom?.model || (config.configured ? config.model : "Connect model")) +
    "  ⌄";
  body.classList.toggle(
    "chat",
    !!chat.messages.length || !!chat.notes || mode !== "Chat",
  );
  $("h1").textContent = temporary
    ? "Temporary chat"
    : chat.project || "What’s on the agenda today?";
  box.placeholder = mode === "Chat" ? "Ask ChatGPT" : mode + " · Message";
  $("#temp").classList.toggle("active", temporary);
}
function load(c, temp = false, name) {
  controller?.abort();
  pending = [];
  controller = null;
  modal.close();
  workspace.hidden = true;
  temporary = temp;
  chat = c || { messages: [], project: name };
  mode = chat.mode || "Chat";
  if (mobile()) body.classList.add("closed");
  draft("");
  render();
}
function draft(value) {
  box.value = value;
  box.oninput();
  box.focus();
}
box.oninput = () => {
  box.style.height = "auto";
  box.style.height = box.scrollHeight + "px";
  const send = $("#send"),
    ready = box.value.trim();
  send.title = controller ? "Stop" : ready ? "Send" : "Voice mode";
  send.innerHTML =
    '<i data-lucide="' +
    (controller ? "square" : ready ? "arrow-up" : "audio-lines") +
    '"></i>';
  draw();
};
box.onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    if (!controller) $("form").requestSubmit();
  }
};
function render() {
  sync();
  log.replaceChildren();
  if (!chat.messages.length && body.classList.contains("chat")) {
    add(log, "h2", mode === "Agent" ? "Analysis agent" : mode);
    add(
      log,
      "p",
      mode === "Agent"
        ? "Attach a file or paste an encoded puzzle. The agent can decode text, count log entries and explain supplied assembly. Use Workspace for local tools and notes."
        : "Start a conversation below.",
    );
  }
  if (
    !chat.messages.length &&
    mode === "Agent" &&
    !custom &&
    !config.configured
  ) {
    add(
      log,
      "p",
      "Local decoding is available. Connect a model for multi-step AI analysis.",
    );
    click(log, "Try a layered example", () => draft("53476b3d")).className =
      "active";
  }
  for (const [i, m] of chat.messages.entries()) {
    if (m.steps?.length) {
      const d = add(log, "details", "");
      add(d, "summary", m.steps.length + " tool results");
      for (const step of m.steps) {
        add(d, "h4", step.name);
        add(d, "pre", step.result);
      }
    }
    const el = add(log, "div", m.content);
    el.className = m.role;
    if (m.role === "assistant") {
      el.innerHTML = purify.sanitize(marked.parse(m.content), {
        ALLOWED_TAGS:
          "p a ul ol li strong em pre code h1 h2 h3 h4 blockquote table thead tbody tr th td hr br del".split(
            " ",
          ),
        ALLOWED_ATTR: ["href"],
      });
      for (const pre of el.querySelectorAll("pre")) {
        const code = pre.textContent;
        const bar = add(el, "div", "");
        bar.className = "actions";
        pre.after(bar);
        click(bar, "Copy code", (e) => copy(e, code));
        if (/<(html|div|section|body|main|!doctype|svg)\b/i.test(code)) {
          click(bar, "Preview HTML", () => {
            show("Static preview");
            modal.classList.add("wide");
            const frame = add(panel, "iframe", "");
            frame.setAttribute("sandbox", "");
            frame.srcdoc =
              '<meta http-equiv="Content-Security-Policy" content="default-src ' +
              "'none'; style-src 'unsafe-inline'; img-src data:" +
              '">' +
              purify.sanitize(code, {
                FORBID_TAGS: [
                  "meta",
                  "iframe",
                  "object",
                  "base",
                  "link",
                  "form",
                ],
                FORBID_ATTR: ["href", "action"],
              });
          });
        }
        click(bar, "Download", () => download(code, "snippet.txt"));
      }
    }
    if (m.image) {
      const img = add(log, "img", "");
      img.src = "data:image/png;base64," + m.image;
      img.alt = "Generated image";
    }
    const a = add(log, "div", "");
    a.className = "actions " + m.role + "Actions";
    click(a, "Copy", (e) => copy(e, m.content));
    if (m.role === "assistant" && window.speechSynthesis)
      click(a, "Read aloud", () => {
        speechSynthesis.cancel();
        speechSynthesis.speak(new SpeechSynthesisUtterance(m.content));
      });
    if (!controller && m.role === "user") {
      click(a, "Edit in new chat", () => {
        const fork = structuredClone(chat);
        fork.messages = fork.messages.slice(0, i);
        fork.title = "Edited chat";
        load(fork, temporary);
        draft(m.content);
      });
      if (i >= chat.messages.length - 2)
        click(a, "Retry", () => {
          chat.messages.splice(i);
          draft(m.content);
          $("form").requestSubmit();
        });
    }
  }
  log.scrollTop = log.scrollHeight;
  list();
}
async function copy(e, value) {
  const b = e.currentTarget;
  try {
    await navigator.clipboard.writeText(value);
    b.textContent = "Copied";
  } catch {
    b.textContent = "Copy unavailable";
  }
}
$("#fresh").onclick = () => load();
$("#temp").onclick = () => load(null, !temporary);
$("#think").onclick = (e) => e.currentTarget.classList.toggle("active");
$("#search").onclick = () => {
  show("Search chats");
  const q = field("Search titles, notes and messages"),
    results = add(panel, "div", "");
  q.focus();
  q.oninput = () => {
    results.replaceChildren();
    chats
      .filter((c) =>
        [c.title, c.notes, ...c.messages.map((m) => m.content)]
          .join(" ")
          .toLowerCase()
          .includes(q.value.toLowerCase()),
      )
      .forEach((c) => row(results, c));
    if (!results.children.length) add(results, "p", "No chats found");
  };
  q.oninput();
};
function gallery(images) {
  show(images ? "Images" : "Library");
  modal.classList.add("wide");
  const grid = add(panel, "div", "");
  grid.className = "grid";
  for (const c of chats)
    for (const m of c.messages) {
      if (!m.image && (images || (m.role === "user" && !m.file))) continue;
      const card = click(grid, "", () => load(c));
      if (m.image)
        add(card, "img", "").src = "data:image/png;base64," + m.image;
      add(card, "strong", m.file || c.title);
      add(card, "span", m.content.slice(0, 110));
    }
  if (!grid.children.length)
    add(
      panel,
      "p",
      images
        ? "Generated images appear here."
        : "Saved files and assistant answers appear here.",
    );
  if (images)
    click(panel, "Create an image", () => {
      load();
      choose("Image");
      draft("Create an image of ");
    });
}
modal.onclose = () => modal.classList.remove("wide");
$("#library").onclick = () => gallery(false);
$("#images").onclick = () => gallery(true);
function choose(value) {
  mode = value;
  chat.mode = value;
  modal.close();
  render();
  box.focus();
}
function modes() {
  show("Tools & modes");
  for (const [name, desc] of Object.entries({
    Chat: "Conversation",
    Agent: "Multi-step puzzle and log analysis",
    Research: "Search the web with OpenAI",
    Image: "Generate with OpenAI",
  })) {
    const b = click(panel, name, () => choose(name));
    add(b, "small", desc);
    if (mode === name) b.className = "active";
  }
  click(panel, "Open workspace", tools);
  click(panel, "Model connection", settings);
}
$("#plugins").onclick = modes;
$("#more").onclick = () => {
  show("More");
  click(panel, "Model connection", settings);
  click(panel, "Workspace", tools);
  click(panel, "New project", project);
  click(panel, "Tools & modes", modes);
};
$("#profile").onclick = () => {
  show(
    "Settings",
    "Chats and notes are stored in this browser. Temporary chats skip history.",
  );
  click(panel, "Model connection", settings);
  click(panel, "Personal instructions", () => {
    show(
      "Personal instructions",
      "Included with regular model requests. Temporary chats skip these instructions.",
    );
    const memo = add(panel, "textarea", "");
    memo.value = localStorage.memory || "";
    memo.maxLength = 3000;
    click(panel, "Save", () => {
      localStorage.memory = memo.value.trim();
      modal.close();
    }).className = "primary";
  });
  click(panel, "Export chats", () =>
    download(JSON.stringify(chats), "chats.json"),
  );
  click(panel, "New project", project);
  click(panel, "Clear saved conversations", () => {
    if (confirm("Permanently remove all saved chats?")) {
      chats.length = 0;
      load();
      persist();
    }
  }).className = "danger";
};
document
  .querySelectorAll(".offer")
  .forEach(
    (b) =>
      (b.onclick = () =>
        show(
          "Free offer",
          "This independent interface has no subscription or billing. Provider charges may apply.",
        )),
  );
document.querySelectorAll("[data-hint]").forEach(
  (b, i) =>
    (b.onclick = () => {
      choose(["Image", "Chat", "Research"][i]);
      draft(b.dataset.hint);
    }),
);
$("#attach").onclick = () => {
  show("Add to chat");
  click(panel, "Upload file", () => {
    modal.close();
    $("#file").click();
  });
  click(panel, "Agent mode", () => {
    choose("Agent");
    tools();
  });
  click(panel, "Tools & modes", modes);
  click(panel, "Model connection", settings);
};
function saveChat(title) {
  if (!temporary && !chats.includes(chat)) {
    chat.title = title.slice(0, 55);
    chats.unshift(chat);
  }
  if (!temporary) persist();
}
function tools() {
  modal.close();
  body.classList.add("closed");
  workspace.hidden = false;
  workspace.replaceChildren();
  click(workspace, "×", () => (workspace.hidden = true)).className = "exit";
  add(workspace, "h2", "Workspace");
  const tabs = add(workspace, "div", "");
  tabs.className = "tabs";
  const area = add(workspace, "div", "");
  function tab(name, fn) {
    const b = click(tabs, name, () => {
      for (const btn of tabs.children)
        btn.classList.toggle("active", btn === b);
      area.replaceChildren();
      fn();
    });
    return b;
  }
  tab("Analyze", () => {
    add(
      area,
      "p",
      "Decode Base64, hex and URL layers locally, or inspect a file without running it.",
    );
    const data = add(area, "textarea", "");
    data.placeholder = "Paste encoded text";
    data.value = box.value;
    click(area, "Analyze locally", () => {
      const steps = layers(data.value);
      if (!steps.length) {
        result.textContent = "No supported text encoding detected.";
        return;
      }
      result.textContent = steps
        .map((s) => s.name + "\n" + s.result)
        .join("\n\n");
    }).className = "primary";
    click(area, "Inspect file", () => $("#file").click());
    const result = add(area, "pre", chat.fileReport || "");
    result.id = "result";
    click(area, "Add result to agent", () => {
      choose("Agent");
      draft(result.textContent || data.value);
      if (mobile()) workspace.hidden = true;
    });
    click(area, "Select chat mode", modes);
  }).click();
  tab("Notes", () => {
    const notes = add(area, "textarea", "");
    notes.value = chat.notes || "";
    notes.placeholder = "Findings, evidence and next steps";
    notes.rows = 12;
    notes.oninput = () => {
      chat.notes = notes.value;
      saveChat("Workspace notes");
    };
    click(area, "Add notes to message", () => {
      draft(box.value + "\n" + notes.value);
      if (mobile()) workspace.hidden = true;
    });
    click(area, "Export Markdown", () => report(chat));
  });
  tab("Activity", () => {
    for (const m of [...chat.messages, { steps: pending }])
      for (const step of m.steps || []) {
        add(area, "h4", step.name);
        add(area, "pre", step.result);
      }
    if (!area.children.length)
      add(area, "p", "Agent tool results will appear here.");
  });
}
const file = $("#file");
file.removeAttribute("accept");
file.onchange = async () => {
  const f = file.files[0];
  file.value = "";
  if (!f) return;
  if (f.size > 2000000)
    return show("File too large", "Choose a file under 2 MB.");
  const current = chat,
    bytes = new Uint8Array(await f.arrayBuffer());
  if (current !== chat) return;
  let text;
  try {
    if (bytes.includes(0) || bytes.length > 50000) throw Error();
    text = new TextDecoder("utf8", { fatal: true }).decode(bytes);
  } catch {
    text = inspect(bytes);
  }
  chat.fileReport = f.name + "\n" + text;
  if (!workspace.hidden && $("#result"))
    $("#result").textContent = chat.fileReport;
  else draft(box.value + "\n" + chat.fileReport);
};
async function reply(messages, signal, send) {
  const think = $("#think").classList.contains("active");
  if (!custom && !config.configured && mode === "Agent") {
    const raw = messages.at(-1).content;
    const steps = layers(raw).length
      ? layers(raw)
      : raw
          .split("\n")
          .slice(0, 80)
          .map(layers)
          .find((s) => s.length) || [];
    for (const step of steps) send({ step });
    const result = steps.at(-1)?.result;
    send({
      text: result
        ? "**Local analysis** · " +
          steps.map((s) => s.name).join(" → ") +
          "\n\n    " +
          result.replaceAll("\n", "\n    ")
        : "**Local analysis** · No supported encoding detected. Use Workspace to inspect file headers or connect a tool-capable model for deeper analysis.",
    });
    return;
  }
  if ((custom || config.compatible) && ["Research", "Image"].includes(mode))
    throw Error(
      "This mode needs the native OpenAI server connection. Choose Chat or Agent under Plugins.",
    );
  if (custom) {
    const { run } = await import("./agent.mjs");
    try {
      return await run({
        ...custom,
        apiKey: key || undefined,
        messages,
        mode,
        think,
        signal,
        send,
        transport: (url, opts) => fetch(url, { ...opts, redirect: "error" }),
      });
    } catch (e) {
      throw Error(
        "Direct request failed. Check your key, model, streaming support and CORS. " +
          (e.statusCode || ""),
      );
    }
  }
  const res = await fetch("/api/chat", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, mode, think }),
  });
  if (!res.ok) throw Error((await res.json()).error);
  if (!res.headers.get("content-type").includes("ndjson"))
    return send(await res.json());
  let buf = "";
  for await (const part of res.body.pipeThrough(new TextDecoderStream())) {
    buf += part;
    const lines = buf.split("\n");
    buf = lines.pop();
    for (const line of lines) {
      const event = JSON.parse(line);
      if (event.error) throw Error(event.error);
      send(event);
    }
  }
}
$("form").onsubmit = async (e) => {
  e.preventDefault();
  if (controller) return controller.abort();
  const content = box.value.trim();
  if (!content) return dictate();
  const current = chat,
    request = (controller = new AbortController());
  const messages = [
    ...chat.messages.map(({ role, content }) => ({ role, content })),
    { role: "user", content },
  ];
  if (!temporary && localStorage.memory)
    messages[0].content =
      "User preferences: " + localStorage.memory + "\n\n" + messages[0].content;
  chat.messages.push({
    role: "user",
    content,
    file:
      chat.fileReport && content.includes(chat.fileReport)
        ? chat.fileReport.split("\n")[0]
        : undefined,
  });
  saveChat(content);
  draft("");
  render();
  const status = add(log, "p", "Thinking…"),
    output = add(log, "div", "");
  const answer = { role: "assistant", content: "", steps: [] };
  pending = answer.steps;
  try {
    await reply(messages, request.signal, ({ text, step, image }) => {
      if (step) {
        answer.steps.push(step);
        status.textContent =
          "Completed " + step.name + " · " + answer.steps.length + " steps";
        if (!workspace.hidden && $(".tabs .active")?.textContent === "Activity")
          $(".tabs .active").click();
      }
      if (text) {
        answer.content += text;
        status.textContent = "";
        output.textContent = answer.content;
      }
      if (image) answer.image = image;
      log.scrollTop = log.scrollHeight;
    });
    if (!answer.content && !answer.image && !request.signal.aborted)
      throw Error("No text returned. Check the selected model.");
  } catch (err) {
    if (controller === request && !request.signal.aborted) {
      show("Message failed", err.message);
      click(panel, "Model connection", settings);
      click(panel, "Tools & modes", modes);
    }
  } finally {
    if (controller === request) {
      if (answer.content || answer.steps.length || answer.image)
        current.messages.push(answer);
      pending = [];
      controller = null;
      render();
      box.oninput();
      if (!temporary) persist();
      if (!workspace.hidden && $(".tabs .active")?.textContent === "Activity")
        $(".tabs .active").click();
    }
  }
};
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "k") {
    e.preventDefault();
    $("#search").click();
  }
});
load();
