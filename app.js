(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- 메뉴: 지금 보는 섹션 표시 ---------- */
  var links = [].slice.call(document.querySelectorAll(".pill a.lk"));
  var groups = { about: "about", work: "work", vview: "work", blackbox: "work", skills: "skills", log: "log", method: "log", evidence: "evidence", contact: "contact" };
  if ("IntersectionObserver" in window) {
    var nio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var key = groups[e.target.id];
        links.forEach(function (l) { l.classList.toggle("on", l.getAttribute("href") === "#" + key); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(groups).forEach(function (id) { var s = $(id); if (s) nio.observe(s); });
  }

  /* ---------- 메뉴: 내려갈 땐 숨기고, 올라가면 다시 ---------- */
  var pill = document.querySelector(".pill"), lastY = scrollY;
  addEventListener("scroll", function () {
    var y = scrollY, d = y - lastY;
    if (Math.abs(d) < 6) return;
    pill.classList.toggle("hide", d > 0 && y > 200);
    lastY = y;
  }, { passive: true });

  /* ---------- 첫 화면의 눈: 마우스를 따라보고, 가끔 깜빡임 ---------- */
  var bar = $("eyebar");
  if (bar) {
    var pupils = bar.querySelectorAll(".eyeball i"), tx = 0, ty = 0, x = 0, y = 0;
    addEventListener("pointermove", function (e) {
      var r = bar.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 300);
      var m = r.height * 0.14;
      tx = dx / d * m * k; ty = dy / d * m * k;
    }, { passive: true });
    (function loop() {
      x += (tx - x) * (reduce ? 1 : 0.15); y += (ty - y) * (reduce ? 1 : 0.15);
      pupils.forEach(function (p) { p.style.transform = "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px)"; });
      requestAnimationFrame(loop);
    })();
    if (!reduce) (function blink() {
      setTimeout(function () { bar.classList.add("blink"); setTimeout(function () { bar.classList.remove("blink"); blink(); }, 150); }, 2400 + Math.random() * 3000);
    })();
  }

  /* ---------- 스크롤하면 나타나기 ---------- */
  var rvs = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); rio.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rvs.forEach(function (el) { rio.observe(el); });
  } else rvs.forEach(function (el) { el.classList.add("in"); });

  /* ---------- 대표 프로젝트 카드가 겹쳐 쌓일 때 앞 카드가 살짝 작아짐 ---------- */
  var cards = [].slice.call(document.querySelectorAll(".wk"));
  if (cards.length > 1 && !reduce) {
    addEventListener("scroll", function () {
      if (innerWidth <= 900) { cards[0].style.transform = ""; return; }
      var next = cards[1].getBoundingClientRect(), first = cards[0].getBoundingClientRect();
      var overlap = Math.max(0, Math.min(1, (first.bottom - next.top) / first.height));
      cards[0].style.transform = "scale(" + (1 - overlap * 0.05).toFixed(4) + ")";
      cards[0].style.filter = "brightness(" + (1 - overlap * 0.12).toFixed(3) + ")";
    }, { passive: true });
  }

  /* ---------- 이미지 크게 보기 ---------- */
  var zs = document.querySelectorAll("img[data-zoom]");
  if (zs.length) {
    var zb = document.createElement("div");
    zb.className = "zoom"; zb.setAttribute("role", "dialog"); zb.setAttribute("aria-modal", "true"); zb.setAttribute("aria-label", "이미지 크게 보기");
    zb.innerHTML = '<button type="button" aria-label="닫기">✕</button><img alt=""><p></p>';
    document.body.appendChild(zb);
    var zi = zb.querySelector("img"), zc = zb.querySelector("p"), zx = zb.querySelector("button"), last = null;
    var open = function (img) {
      last = img; zi.src = img.currentSrc || img.src; zi.alt = img.alt;
      var f = img.closest("figure"); zc.textContent = f && f.querySelector("figcaption") ? f.querySelector("figcaption").textContent : "";
      zb.classList.add("open"); zx.focus();
    };
    var close = function () { zb.classList.remove("open"); if (last) last.focus(); };
    zs.forEach(function (img) {
      img.tabIndex = 0; img.setAttribute("role", "button"); img.setAttribute("aria-label", img.alt + " — 크게 보기");
      img.addEventListener("click", function () { open(img); });
      img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(img); } });
    });
    zb.addEventListener("click", function (e) { if (e.target !== zi) close(); });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && zb.classList.contains("open")) close(); });
  }

  /* ---------- 1초 규칙 실험 ---------- */
  var track = $("track"), hold = $("holdBtn");
  if (track && hold) {
    var WIN = 15000, head = $("trackHead"), rateEl = $("labRate"), shortEl = $("labShort"), cntEl = $("labCount"), msg = $("labMsg");
    var start = null, away = null, live = null, nS = 0, nC = 0, awayT = 0, ended = false, raf = null;
    var pct = function (ms) { return Math.min(100, ms / WIN * 100); };
    var el = function () { return start === null ? 0 : Math.min(WIN, performance.now() - start); };
    var render = function () {
      var e = el(), cur = away !== null ? e - away : 0;
      rateEl.textContent = (e > 0 ? Math.round((e - awayT - cur) / e * 100) : 100) + "%";
      shortEl.textContent = nS; cntEl.textContent = nC;
    };
    var press = function () {
      if (ended || away !== null) return;
      if (start === null) { start = performance.now(); raf = requestAnimationFrame(tick); }
      away = el();
      live = document.createElement("div"); live.className = "seg live"; live.style.left = pct(away) + "%"; track.appendChild(live);
      hold.setAttribute("aria-pressed", "true");
    };
    var release = function () {
      if (away === null) return;
      var end = el(), dur = end - away; awayT += dur;
      live.classList.remove("live");
      var s = (dur / 1000).toFixed(1);
      if (dur >= 1000) { live.classList.add("count"); nC++; live.textContent = "+1 · " + s + "초"; msg.innerHTML = "<b>" + s + "초</b> 벗어남 → 1초를 넘겨서 <b>분산 +1회</b>로 셌습니다."; }
      else { live.classList.add("short"); nS++; live.textContent = s + "초"; msg.innerHTML = "<b>" + s + "초</b> 벗어남 → 1초가 안 돼서 <b>세지 않았습니다.</b>"; }
      live.style.width = (pct(end) - pct(away)) + "%";
      live = null; away = null; hold.setAttribute("aria-pressed", "false"); render();
    };
    var tick = function () {
      var e = el();
      head.style.left = "calc(" + pct(e) + "% - 1.5px)";
      if (live) { live.style.width = (pct(e) - pct(away)) + "%"; live.textContent = ((e - away) / 1000).toFixed(1) + "초"; }
      render();
      if (e >= WIN) { release(); ended = true; hold.disabled = true; hold.textContent = "15초 끝 — ‘처음부터’를 누르세요"; return; }
      raf = requestAnimationFrame(tick);
    };
    var reset = function () {
      if (raf) cancelAnimationFrame(raf);
      track.querySelectorAll(".seg").forEach(function (n) { n.remove(); });
      start = away = live = null; nS = nC = awayT = 0; ended = false;
      head.style.left = "0"; hold.disabled = false; hold.textContent = "누르고 있는 동안 시선 떼기"; hold.setAttribute("aria-pressed", "false");
      msg.textContent = "짧게 한 번, 길게 한 번 눌러 보세요. 짧은 건 회색, 1초를 넘긴 건 주황색으로 남습니다."; render();
    };
    hold.addEventListener("pointerdown", function (e) { e.preventDefault(); if (hold.setPointerCapture) hold.setPointerCapture(e.pointerId); press(); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) { hold.addEventListener(ev, release); });
    hold.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(); } });
    hold.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); release(); } });
    hold.addEventListener("click", function (e) { e.preventDefault(); });
    $("labReset").addEventListener("click", reset);
  }

  /* ---------- 제출물 흐름 점등 ---------- */
  var flow = $("flow");
  if (flow && "IntersectionObserver" in window) {
    var fio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; fio.disconnect();
      [].forEach.call(flow.children, function (c, i) { setTimeout(function () { c.classList.add("lit"); }, reduce ? 0 : 140 * i); });
    }, { threshold: .5 });
    fio.observe(flow);
  }

  /* ---------- 해시 변조 실험 ---------- */
  var ta = $("vaultText");
  if (ta) {
    var orig = ta.value, sealed = null, ok = !!(window.crypto && crypto.subtle && window.TextEncoder);
    var sha = function (t) { return crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)).then(function (b) { return [].map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }); };
    var v = $("verdict");
    var upd = function () {
      if (!ok || sealed === null) return;
      sha(ta.value).then(function (h) {
        var html = "", diff = 0;
        for (var i = 0; i < h.length; i++) { if (h[i] !== sealed[i]) { diff++; html += '<span class="x">' + h[i] + "</span>"; } else html += h[i]; }
        $("hashNow").innerHTML = html;
        var same = h === sealed;
        $("diffCount").textContent = same ? "" : diff + " / 64자리 다름";
        v.classList.toggle("ok", same); v.classList.toggle("bad", !same);
        if (!same) { v.style.animation = "none"; void v.offsetWidth; v.style.animation = ""; }
        $("vIc").textContent = same ? "✓" : "!";
        $("vT").textContent = same ? "무결성 확인" : "변조 감지";
        $("vS").textContent = same ? "업로드 이후 바뀐 내용이 없습니다." : "고정된 해시와 다릅니다. 이 버전은 원본이 아닙니다.";
      });
    };
    if (ok) sha(orig).then(function (h) { sealed = h; $("hashSealed").textContent = h; upd(); });
    else { $("hashSealed").textContent = "이 브라우저에서는 계산할 수 없습니다"; $("hashNow").textContent = "—"; }
    ta.addEventListener("input", upd);
    $("vaultReset").addEventListener("click", function () { ta.value = orig; upd(); ta.focus(); });
  }

  /* ---------- 트러블슈팅 로그 거르기 ---------- */
  var fb = document.querySelectorAll("[data-filter]"), rows = document.querySelectorAll(".log details, .log .seen-chip");
  fb.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-filter");
      fb.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      rows.forEach(function (r) { r.hidden = !(f === "all" || r.getAttribute("data-pj") === f); });
    });
  });
})();

/* gaze-calibration intro (once per visit, skippable) */
(function(){
  const c=document.getElementById("calib"); if(!c) return;
  let seen=false; try{seen=sessionStorage.getItem("calibSeen")==="1"}catch(e){}
  const reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const close=()=>{c.classList.add("done");try{sessionStorage.setItem("calibSeen","1")}catch(e){}};
  if(seen||reduce||location.hash){c.classList.add("done");return}
  const t=document.getElementById("calib-t");
  setTimeout(()=>{c.classList.add("ok");if(t)t.textContent="시선 확인 완료 ✓";},1150);
  const tm=setTimeout(close,1900);
  c.addEventListener("click",()=>{clearTimeout(tm);close()});
  document.addEventListener("keydown",()=>{clearTimeout(tm);close()},{once:true});
})();

/* file downloads: plain link when self-hosted, Claude downloads inside the artifact viewer */
(function(){
  let dl=null;
  try{ if(window.claude&&claude.use){ claude.use("downloads").then(n=>{dl=n}).catch(()=>{}); } }catch(e){}
  document.addEventListener("click",async e=>{
    const a=e.target.closest("a[data-dl]"); if(!a||!dl) return;
    e.preventDefault();
    try{
      const r=await fetch(a.getAttribute("href")); const b=await r.blob();
      await dl.save({filename:a.getAttribute("data-dl"),data:b});
    }catch(err){ if(err&&err.code&&err.code!=="declined") window.open(a.href,"_self"); }
  });
})();
