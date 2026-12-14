// WhatsApp da clínica (letreiro da fachada e perfil do Google)
const WHATSAPP = "5554993814286";
const MSG = "Olá! Vim pelo site e gostaria de agendar um atendimento na Clínica Ludmilla Lourenço.";

// horários (minutos): [abre, fecha] por dia da semana, 0 = domingo
const HORARIOS = {
  0: null,
  1: [8 * 60, 19 * 60],
  2: [8 * 60, 20 * 60],
  3: [8 * 60, 20 * 60],
  4: [8 * 60, 19 * 60],
  5: [8 * 60, 20 * 60],
  6: [8 * 60, 13 * 60],
};

document.documentElement.classList.add("js");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const waLink = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(MSG)}`;
document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = waLink;
  a.target = "_blank";
  a.rel = "noopener";
});

// menu mobile
const toggle = document.querySelector(".nav__toggle");
const menu = document.getElementById("menu");
const setMenu = (open) => {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  menu.hidden = !open;
};
toggle.addEventListener("click", () => setMenu(menu.hidden));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));

// título do hero palavra por palavra
document.querySelectorAll(".split").forEach((el) => {
  if (reduce) return;
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute("aria-label", el.textContent.trim());
  el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}">${w}</span>`).join(" ");
});

// faixa com o papel de parede de patinhas da clínica
(() => {
  const track = document.querySelector(".tiles__track");
  if (!track) return;
  const cores = [
    ["#C64B4E", "#F6D7CF"], ["#D2DDC3", "#843843"], ["#843843", "#F3C9C0"], ["#D9B593", "#6E1B30"],
    ["#A05E66", "#FCE3DA"], ["#9DCBCD", "#C64B4E"], ["#CA8475", "#FCF1E8"], ["#F3C9C0", "#843843"],
  ];
  const um = cores.map(([bg, fg], i) =>
    `<div class="tile" style="background:${bg};--rot:${(i % 3 - 1) * 12}deg"><svg viewBox="0 0 24 24" style="color:${fg}"><use href="#i-pawfill"/></svg></div>`
  ).join("");
  track.innerHTML = um.repeat(8);
})();

// entradas ao rolar
document.querySelectorAll(".stagger").forEach((ul) =>
  [...ul.children].forEach((li, i) => li.style.setProperty("--i", i))
);
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }),
  { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
);
document.querySelectorAll(".rv, .stagger").forEach((el) => io.observe(el));

// avaliações em loop
const track = document.querySelector(".marquee__track");
if (track && !reduce) {
  [...track.children].forEach((li) => {
    const c = li.cloneNode(true);
    c.setAttribute("aria-hidden", "true");
    track.appendChild(c);
  });
}

// vídeo do hero: baixa depois da página e pausa fora da tela
(() => {
  const v = document.querySelector(".hero__video");
  const btn = document.querySelector(".hero__pause");
  if (!v) return;
  const save = navigator.connection && navigator.connection.saveData;
  if (reduce || save) return;
  let userPaused = false;
  const start = () => {
    v.src = v.dataset.src;
    v.play().catch(() => {});
    btn.hidden = false;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !userPaused) v.play().catch(() => {});
      else v.pause();
    }).observe(v);
  };
  if (document.readyState === "complete") setTimeout(start, 200);
  else addEventListener("load", () => setTimeout(start, 200));
  btn.addEventListener("click", () => {
    userPaused = !v.paused;
    if (userPaused) v.pause(); else v.play();
    btn.classList.toggle("paused", userPaused);
    btn.setAttribute("aria-label", userPaused ? "Reproduzir vídeo" : "Pausar vídeo");
  });
})();

// mascote reage ao mouse e à rolagem
(() => {
  const hero = document.querySelector(".hero");
  const m = document.querySelector(".hero__mascot");
  if (!hero || !m || reduce) return;
  let ticking = false;
  addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      if (scrollY < innerHeight * 1.2) m.style.translate = `0 ${scrollY * 0.18}px`;
      ticking = false;
    });
  }, { passive: true });
  if (!matchMedia("(pointer:fine)").matches) return;
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    m.style.transform = `translate(${x * -26}px, ${y * -18}px) rotate(${x * -2}deg)`;
  });
  hero.addEventListener("pointerleave", () => (m.style.transform = ""));
})();

// aberto agora (horário de Brasília)
const fmt = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
const agora = (() => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const min = (+get("hour") % 24) * 60 + +get("minute");
  const h = HORARIOS[day];
  const open = !!h && min >= h[0] && min < h[1];
  let next = "";
  if (!open) {
    if (h && min < h[0]) next = `abre hoje às ${fmt(h[0])}`;
    else {
      const nomes = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
      for (let i = 1; i <= 7; i++) {
        const d = (day + i) % 7;
        if (HORARIOS[d]) { next = `abre ${i === 1 ? "amanhã" : nomes[d]} às ${fmt(HORARIOS[d][0])}`; break; }
      }
    }
  }
  return { day, open, fecha: h ? fmt(h[1]) : "", next };
})();
(() => {
  const el = document.getElementById("status");
  if (el) {
    el.textContent = agora.open ? `Aberto agora · fecha às ${agora.fecha}` : `Fechado agora · ${agora.next}. Internação segue 24h.`;
    el.classList.toggle("aberto", agora.open);
    el.hidden = false;
  }
  document.querySelectorAll("[data-status]").forEach((h) => {
    h.textContent = agora.open ? `Aberto agora, até as ${agora.fecha}` : `Fechado agora, ${agora.next}`;
    h.classList.toggle("aberto", agora.open);
    h.hidden = false;
  });
  const mini = document.querySelector("[data-status-mini]");
  if (mini) mini.textContent = agora.open ? "online · responde em horário comercial" : `fechado · ${agora.next}`;
  document.querySelectorAll(".horas tr[data-d]").forEach((tr) => {
    if (tr.dataset.d.split(" ").includes(String(agora.day))) tr.classList.add("hoje");
  });
})();

// montador de mensagem → WhatsApp
(() => {
  const form = document.getElementById("msgForm");
  const bubble = document.getElementById("bubble");
  const send = document.getElementById("sendWa");
  if (!form || !bubble) return;
  bubble.dataset.time = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date());
  const val = (n) => (form.querySelector(`input[name="${n}"]:checked`) || {}).value || "";

  const montar = () => {
    const pet = form.pet.value.trim().replace(/\s+/g, " ");
    const tipo = val("tipo");
    const servico = val("servico") || "uma consulta";
    const casa = val("local") === "casa";
    const plano = val("plano");
    let quem = "meu pet";
    if (pet && tipo) quem = `${tipo === "gato" ? "meu gato" : "meu cão"}, ${pet}`;
    else if (pet) quem = pet;
    else if (tipo) quem = tipo === "gato" ? "meu gato" : "meu cão";
    let msg = `Olá, Dra. Lud! Gostaria de agendar ${servico} para ${quem}`;
    msg += casa ? ", com atendimento em casa (domiciliar)." : ", aí na clínica.";
    if (plano) msg += `\n\n${pet || "Ele"} tem plano ${plano}.`;
    msg += "\n\nQuais horários vocês têm disponíveis?";
    return msg;
  };
  const render = () => {
    const msg = montar();
    bubble.textContent = msg;
    bubble.classList.remove("bump"); void bubble.offsetWidth; bubble.classList.add("bump");
    send.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  };
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", (e) => e.preventDefault());
  render();
})();

// trilha de patinhas: sai do botão de rota e vai até o mapa
(() => {
  const trail = document.querySelector(".trail");
  const grid = trail && trail.parentElement;
  const btn = grid && grid.querySelector(".onde__text .btn");
  const map = grid && grid.querySelector(".onde__map");
  if (!trail || !btn || !map) return;
  const draw = () => {
    if (getComputedStyle(trail).display === "none") return;
    const g = trail.getBoundingClientRect(), b = btn.getBoundingClientRect(), m = map.getBoundingClientRect();
    const x0 = b.right - g.left + 24, y0 = b.top + b.height / 2 - g.top - 14;
    const x1 = m.left - g.left + m.width * 0.42, y1 = m.bottom - g.top + 26;
    const n = 9;
    trail.innerHTML = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1);
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 30 + (i % 2 ? -11 : 11);
      const ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI + 90;
      return `<svg class="paw" style="--i:${i};left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;transform:rotate(${ang.toFixed(0)}deg)" viewBox="0 0 24 24"><use href="#i-pawfill"/></svg>`;
    }).join("");
  };
  draw();
  addEventListener("resize", draw);
  new IntersectionObserver(([e], o) => {
    if (e.isIntersecting) { trail.classList.add("in"); o.disconnect(); }
  }, { threshold: 0.5 }).observe(grid);
})();

document.getElementById("ano").textContent = new Date().getFullYear();
