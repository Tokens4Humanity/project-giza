// Lightweight lesson runner: every example uses the same scene and calculations as the lab.
(() => {
  const local = !!document.querySelector('.top .brand[href="/"]');
  const href = (key) =>
    ({
      lift: local ? "/lift" : "./index.html",
      haul: local ? "/transport.html" : "./transport.html",
      inside: local ? "/interior" : "./interior.html",
      rock: local ? "/interior#experiment" : "./interior.html#experiment",
      model: local ? "/twin" : "./twin.html",
      modules: local ? "/modules" : "./modules.html",
      finish: local
        ? "/ideas"
        : "https://github.com/igmarinelli/project-giza/tree/main/docs",
    })[key];
  const style = document.createElement("style");
  style.textContent = `
 .trail,.lesson-actions,.lesson-footer{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.trail{margin:12px 0 15px;justify-content:space-between}.trail small,.lesson small{letter-spacing:1px;color:#9ccec4;font:12px/1.5 monospace}.trail button,.lesson button,.lesson a,.finishTrip{border:1px solid #496760;min-width:0;border-radius:7px;padding:9px 12px;font:14px/1.35 system-ui;background:#1c3336;color:#d9eee7;cursor:pointer;text-decoration:none}.lesson a,.lesson button.primary,.finishTrip{background:#ffd18a;color:#122022;border-color:transparent}.trail button:hover,.lesson button:hover,.lesson a:hover{border-color:#fff3db}.trail button:focus-visible,.lesson :focus-visible{outline:3px solid #ffe5a5;outline-offset:3px}.lesson button:disabled{opacity:.55;cursor:default}.lesson h2{font:clamp(23px,2vw,31px)/1.15 Georgia;margin:9px 0 12px;color:#fff1d5}.lesson p{font:15px/1.55 system-ui;color:#d3e3df;margin:10px 0 15px}.lesson .reading{border-left:2px solid #8dceb9;padding-left:12px;color:#afe6d5}.lesson .reading:empty{display:none}.lesson .fine{font-size:13px;color:#b2c5c6}.lesson{display:flex;flex-direction:column;align-items:stretch;justify-content:center;padding:clamp(17px,2.3vw,30px);background:#203336;min-width:0;max-height:none}.lesson-footer{border-top:1px solid #45605d;margin-top:16px;padding-top:14px;justify-content:space-between}.lesson input[type=range]{width:100%;margin:13px 0;accent-color:#ffd18a}.lesson label{display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:8px}.lesson output{color:#ffda98}.lesson [hidden],.lesson[hidden],[hidden].trail{display:none!important}body.guided .advanced,body.guided .rotationControls,body.guided main>aside:not(.lesson){display:none!important}body.guided main{grid-template-columns:minmax(0,1.55fr) minmax(305px,1fr);align-items:stretch}body.guided main>article{align-self:center}body.guided #viewport{height:clamp(355px,52vh,560px)}body.guided #survey{height:clamp(260px,38vh,390px)}body.guided #view{height:clamp(250px,36vh,360px)}body.guided #choice{display:none}body.guided .tourOnly{display:block}body:not(.guided) .tourOnly{display:none!important}.trail a{color:#9edccc}.lesson .steps{display:flex;gap:5px;margin:8px 0}.lesson .steps span{background:#405554;flex:1;height:3px}.lesson .steps .seen{background:#ffcf87}.trail .switches{display:flex;gap:9px;align-items:center;flex-wrap:wrap}body.guided #sectionbox{display:none}body.guided #scanLesson{display:block}body.guided .legend{margin-top:10px}.walkNote{margin:8px 0 16px;color:#bbd3cd;max-width:84ch}.lesson .walkNote{font-size:13px}.lesson .choiceActive{border-color:#ffd18a;color:#ffd18a}body.guided main>div:first-child{align-self:center}
 @media(max-width:850px){body.guided main{grid-template-columns:minmax(0,1fr)}body.guided #viewport{height:300px}body.guided #survey,body.guided #view{height:230px}.lesson h2{margin:5px 0}.lesson p{margin:8px 0}.trail{margin:8px 0}.trail button{padding:7px 9px}body.guided main>article{padding:10px}.lesson{padding:16px}.lesson-footer{margin-top:10px;padding-top:10px}body.guided h1{font-size:30px}}`;
  document.head.append(style);
  function node(tag, parent, t, cl) {
    const o = document.createElement(tag);
    if (cl) o.className = cl;
    if (t != null) o.textContent = t;
    if (parent) parent.append(o);
    return o;
  }
  function btn(parent, t, fn, cl) {
    const o = node("button", parent, t, cl);
    o.type = "button";
    o.onclick = fn;
    return o;
  }
  function guide({
    name,
    anchor,
    steps,
    next,
    chapter,
    start = 0,
    hidden = false,
    onFull = () => {},
    onGuide = () => {},
  }) {
    const bar = node("div", null, null, "trail");
    (anchor.closest("#architecture") || anchor).before(bar);
    const title = node("small", bar),
      tools = node("div", bar, null, "switches");
    let i = start,
      current,
      refresh = () => {},
      endStep = () => {},
      enabled = false;
    const pane = node("aside", null, null, "lesson");
    pane.setAttribute("aria-label", "Guided investigation");
    pane.id = "lesson";
    const toggle = btn(tools, "", () => mode(!enabled));
    toggle.id = "guideMode";
    const teamLink = node("a", tools, "Eight teams ↗");
    teamLink.href = local ? "/arena" : "./arena.html";
    function mode(on) {
      enabled = on;
      document.body.classList.toggle("guided", on);
      toggle.textContent = on
        ? "Skip to full lab →"
        : "Show guided investigation";
      toggle.setAttribute("aria-pressed", String(on));
      pane.hidden = !on;
      if (on) {
        onGuide();
        show(i, false);
      } else {
        endStep();
        endStep = () => {};
        refresh = () => {};
        title.textContent = name + " / FULL LAB";
        onFull();
        window.dispatchEvent(new Event("resize"));
      }
    }
    function show(index, focus = true) {
      endStep();
      endStep = () => {};
      refresh = () => {};
      i = index;
      current = steps[i];
      const stage = current.host?.() || anchor;
      stage.append(pane);
      pane.replaceChildren();
      title.textContent = `${chapter} / ${name}`;
      node("small", pane, `${i + 1} / ${steps.length}  ·  ${current.label}`);
      const dots = node("div", pane, null, "steps");
      steps.forEach((_, k) => node("span", dots, null, k <= i ? "seen" : ""));
      const heading = node("h2", pane, current.q);
      heading.tabIndex = -1;
      node("p", pane, current.intro);
      const task = node("div", pane),
        actions = node("div", task, null, "lesson-actions");
      const reading = node("p", pane, "", "reading");
      reading.setAttribute("aria-live", "polite");
      const fine = node("p", pane, current.limit || "", "fine");
      fine.hidden = !current.limit;
      const footer = node("div", pane, null, "lesson-footer");
      if (i) btn(footer, "← Back", () => show(i - 1));
      if (i < steps.length - 1) {
        const advance = btn(
          footer,
          current.next || "Continue →",
          () => show(i + 1),
          "primary",
        );
        advance.id = "guideNext";
      } else {
        const link = node("a", footer, next[0] + " →");
        link.href = href(next[1]);
        link.id = "guideFinish";
      }
      const ui = {
        say: (s) => (reading.textContent = s),
        button: (t, fn) => btn(actions, t, fn),
        task,
        actions,
        watch: (fn) => {
          refresh = fn;
          fn();
        },
        cleanup: (fn) => (endStep = fn),
        slider(label, min, max, step, value, unit, run) {
          const l = node("label", task, label);
          l.htmlFor = "guidedRange";
          const out = node("output", l);
          const r = node("input", task);
          Object.assign(r, {
            type: "range",
            min,
            max,
            step,
            value,
            id: "guidedRange",
          });
          r.oninput = () => {
            out.textContent = r.value + unit;
            run(+r.value);
          };
          r.oninput();
          return r;
        },
      };
      current.run(ui);
      window.dispatchEvent(new Event("resize"));
      if (focus) {
        heading.focus({ preventScroll: true });
        if (stage.getBoundingClientRect().top < 0 || innerWidth < 851)
          stage.scrollIntoView({ block: "start" });
      }
    }
    mode(!hidden);
    return {
      refresh: () => refresh(),
      go: (index) => {
        i = index;
        mode(true);
      },
      enabled: () => enabled,
    };
  }
  window.GizaGuide = { guide, href, local, node, btn };
})();
