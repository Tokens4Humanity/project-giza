(() => {
  const get = (id) => document.getElementById(id),
    G = window.GizaGuide,
    hidden = location.hash === "#lab";
  if (get("scenario")) {
    const input = get("height"),
      choice = get("choice");
    const setHeight = (v) => {
      input.value = v;
      input.dispatchEvent(new Event("input"));
    };
    const show = () => {
      if (!choice.options.length) return;
      const main = input.closest("main");
      G.guide({
        anchor: main,
        name: "RAISING THE STONE",
        chapter: "01 / 05",
        hidden,
        next: ["Next: Haul a stone", "haul"],
        steps: [
          {
            label: "LOOK AT THE BASE",
            q: "Does half the height mean half the stone?",
            intro:
              "Imagine you supply stone to the builders. The gold area is finished. The dotted outline shows what remains. Each new layer is smaller than the one below it.",
            next: "Test a different height",
            run(ui) {
              choice.value = 0;
              setHeight(20);
              const observe = () =>
                ui.say(
                  `At ${input.value}% of the height, ${get("volume").textContent} of the volume is in place. ${+input.value === 50 ? "Only one eighth remains: each dimension of the top pyramid is halved." : "The wide lower layers hold most of the stone."}`,
                );
              ui.button("Show halfway up", () => setHeight(50));
              ui.button("Return to 20%", () => setHeight(20));
              input.addEventListener("input", observe);
              ui.cleanup(() => input.removeEventListener("input", observe));
              observe();
            },
            limit:
              "Model: uniform solid pyramid. Real stone sizes, chambers and native rock are not counted here.",
          },
          {
            label: "VOLUME VS. WORK",
            q: "What still has to be lifted?",
            intro:
              "Drag the height slider under the pyramid. Compare the share of stone in place with its share of lifting energy. Higher stone has to travel farther up.",
            next: "Compare two schedules",
            run(ui) {
              const read = () =>
                ui.say(
                  `Stone in place: ${get("volume").textContent}. Work already done: ${get("work").textContent}. ${input.valueAsNumber > 0 && input.valueAsNumber < 100 ? "The remaining stone needs more lift per tonne than the stone already placed." : "At the endpoints the two shares agree."}`,
                );
              input.addEventListener("input", read);
              ui.cleanup(() => input.removeEventListener("input", read));
              ui.button("Try 80%", () => setHeight(80));
              setHeight(50);
            },
            limit:
              "Work means the energy needed to raise stone from the base. No friction or quarrying is included.",
          },
          {
            label: "COMPARE",
            q: "What if the builders get five more years?",
            intro:
              "Finish the same pyramid, working ten hours a day for 300 days a year. Energy is total work. Power is how fast that work must be delivered.",
            run(ui) {
              const run = (years) => {
                choice.value =
                  Array.from(choice.options).find((o) =>
                    years === 20
                      ? o.index === 0
                      : o.textContent.includes("25 y"),
                  )?.value || "0";
                setHeight(100);
                ui.say(
                  `Over ${years} years: ${get("energy").textContent} total lift energy and ${get("power").textContent} average working power. ${years === 25 ? "The required power drops 20%. Total lifting work stays the same." : "Now compare 25 years."}`,
                );
              };
              ui.button("20 years", () => run(20));
              ui.button("25 years", () => run(25));
              run(20);
            },
            limit:
              "This is not an estimate of crew size. The next experiment asks how much pulling force one load needs.",
          },
        ],
      });
    };
    if (choice.options.length) show();
    else {
      const ready = new MutationObserver(() => {
        if (choice.options.length) {
          ready.disconnect();
          show();
        }
      });
      ready.observe(choice, { childList: true });
    }
  }
  if (get("road")) {
    const apply = (grade, run, mu = 0.2) => {
      for (const [k, v] of Object.entries({
        mass: 2500,
        grade,
        run,
        mu,
        effort: 200,
      }))
        get(k).value = v;
      get("params").dispatchEvent(new Event("input"));
      return transport({ mass: 2500, grade, run, mu, effort: 200 });
    };
    const tour = () => {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        get("replay").click();
    };
    G.guide({
      anchor: get("road").closest("main"),
      chapter: "02 / 05",
      name: "MOVING ONE LOAD",
      hidden,
      next: ["Next: Enter the pyramid", "inside"],
      steps: [
        {
          label: "FOLLOW THE SLEDGE",
          q: "Why does a flat road take work?",
          intro:
            "A 2.5-tonne stone and sledge must slide 500 m. Even on level ground the runners rub against the road. The gold bar below shows work spent on friction, the green part shows lift.",
          run(ui) {
            const run = (g) => {
              const r = apply(g, 500);
              tour();
              ui.say(
                g
                  ? `At 5% grade the stone rises ${r.rise} m. Friction still accounts for 80% of this example’s work.`
                  : `No height gained, but the crew still needs ${(r.force / 1000).toFixed(2)} kN of pull just to keep moving. Try the incline.`,
              );
            };
            ui.button("Level road", () => run(0));
            ui.button("5% incline", () => run(5));
            apply(0, 500);
            ui.say(
              "Replay the haul, then compare the incline. A 5% grade rises 5 m for every 100 m forward.",
            );
          },
          next: "Change the surface",
          limit:
            "Illustration only. The five figures do not represent the calculated crew.",
        },
        {
          label: "CHANGE ONE THING",
          q: "Is it worth preparing the road?",
          intro:
            "Keep the same 5% incline. A smaller resistance coefficient (μ) means the sledge slides more easily. Try lowering it from 0.30 to 0.20.",
          run(ui) {
            ui.slider("Sliding resistance", 0.05, 0.5, 0.01, 0.3, "", (v) => {
              const r = apply(5, 500, v),
                b = applyOne(0.3),
                n = b.crew - r.crew;
              ui.say(
                `At μ = ${v.toFixed(2)}, the steady pull equals ${r.crew} people at 200 N each. ${n === 0 ? "This is our comparison case." : `${Math.abs(n)} ${n > 0 ? "fewer" : "more"} than at 0.30. Preparing a road also takes labor.`}`,
              );
            });
            function applyOne(mu) {
              return transport({
                mass: 2500,
                grade: 5,
                run: 500,
                effort: 200,
                mu,
              });
            }
          },
          next: "Choose a ramp",
          limit:
            "The friction values and human effort are hypothetical. Starting, stopping and coordinating people require additional checks.",
        },
        {
          label: "HOLD THE DESTINATION FIXED",
          q: "A long gentle ramp or a short steep one?",
          intro:
            "Both routes reach 30 m. A steeper road takes more force at once, but has less distance over which to lose energy to friction.",
          run(ui) {
            const demo = (g) => {
              const r = apply(g, 3000 / g);
              tour();
              ui.say(
                `${g}%: ${3000 / g} m forward, ${r.crew} puller-equivalents and ${(r.work / 1e6).toFixed(2)} MJ of work. ${g === 5 ? "Now try the short road." : "Compared with 5%, the shorter ramp saves work but requires more pull at once."}`,
              );
            };
            ui.button("5% · 600 m", () => demo(5));
            ui.button("15% · 200 m", () => demo(15));
            demo(5);
          },
          limit:
            "A lower work total does not show a crew could fit, turn or brake on the ramp.",
        },
      ],
    });
  }
  if (get("survey")) {
    const arch = get("survey").closest("main"),
      rock = get("view").closest("main");
    const locate = (i) => {
      switchInterior(true);
      closeUp = false;
      az = tilt = 0;
      get("zoom").textContent = "Zoom to feature";
      get("zoom").setAttribute("aria-pressed", "false");
      choose(i);
    };
    const change = (h, d = 2.4, empty = false) => {
      switchInterior(false);
      mode = "slice";
      yaw = 0.42;
      pitch = 0.28;
      for (const [id, v] of Object.entries({
        cut: 0,
        height: h,
        width: 88,
        top: 48,
        angle: 0,
        station: 0,
        density: d,
      }))
        get(id).value = v;
      get("void").checked = empty;
      get("beam").checked = true;
      update();
    };
    G.guide({
      anchor: arch,
      name: "INSIDE KHUFU",
      chapter: "03 / 05",
      start: location.hash === "#experiment" ? 2 : 0,
      hidden,
      next: ["Next: Explore in 3D", "model"],
      onFull() {
        get("extraScan").hidden = false;
      },
      steps: [
        {
          label: "SURVEYED LAYOUT",
          q: "Where does the entrance lead?",
          intro:
            "Face the pyramid in section. The dashed line marks the pavement. Select a stop and follow the orange highlight. The passage descends into the plateau before it reaches the unfinished chamber.",
          run(ui) {
            const visit = (i) => {
              locate(i);
              ui.say(
                [
                  "You start about 17 m above the pavement.",
                  "The descent crosses the pavement. The color change is schematic, not an exact geological contact.",
                  "You are now roughly 30 m below the pavement, in a space excavated from rock.",
                ][i],
              );
            };
            ["Entrance", "Descent", "Underground"].forEach((t, i) =>
              ui.button(t, () => visit(i)),
            );
            visit(0);
          },
          next: "Take the upper branch",
          limit:
            "Projection of a documented layout. Passage widths are exaggerated. This is not a visitor route.",
        },
        {
          label: "FIND THE FORK",
          q: "How do two routes share one junction?",
          intro:
            "Follow the ascending passage to the foot of the Grand Gallery. One route continues close to level. The other climbs toward the King’s Chamber.",
          run(ui) {
            const visit = (i, why) => {
              locate(i);
              ui.say(why);
            };
            for (const [i, t, b] of [
              [3, "Go up", "You reach a fork about 22 m above the base."],
              [4, "Go level", "This lower route heads to the Queen’s Chamber."],
              [6, "Climb", "The Grand Gallery rises roughly another 21 m."],
              [
                8,
                "King’s Chamber",
                "Here the ceiling uses individual granite beams.",
              ],
            ])
              ui.button(t, () => visit(i, b));
            visit(
              3,
              "Try the two routes. They share a junction, not a destination.",
            );
          },
          next: "Test a hidden hill",
          limit:
            "What we can see here does not reveal how much solid native rock surrounds the route.",
        },
        {
          host: () => rock,
          label: "HYPOTHETICAL INTERIOR",
          q: "What if a hill was already there?",
          intro:
            "The green shape is rock left in place. The tan section is built stone. Change just the height of the hill. Watch how much material no longer needs to arrive.",
          run(ui) {
            get("extraScan").hidden = true;
            ui.slider("Hill height", 0, 35, 0.5, 20, " m", (v) => {
              change(v);
              ui.say(
                `${get("share").textContent} of the volume is native rock. ${get("take").textContent} Low stones would not have climbed far.`,
              );
            });
          },
          limit:
            "This shape is invented to test a question. It is not the measured profile beneath Khufu.",
          next: "Can a scan tell?",
        },
        {
          host: () => rock,
          label: "SYNTHETIC MEASUREMENT",
          q: "What can the white ray detect?",
          intro:
            "Imagine weighing all the stone along a vertical line. The graph compares 141 such paths with a solid masonry pyramid. Zero means no difference, not empty space.",
          run(ui) {
            get("extraScan").hidden = false;
            const demo = (d, empty) => {
              change(20, d, empty);
              ui.say(
                `Center ray: ${rays[70].delta.toFixed(2)} tonnes/m² difference. ${empty ? "The cavity removes stone and produces a deficit." : d === 2.3 ? "The hill is still there. At equal densities, it disappears from the graph." : "Denser bedrock adds mass along this path."}`,
              );
            };
            ui.button("Denser hill", () => demo(2.4, false));
            ui.button("Equal density", () => demo(2.3, false));
            ui.button("Add cavity", () => demo(2.3, true));
            demo(2.4, false);
          },
          limit:
            "This is not real muon data. Scroll to the graph to inspect the other directions.",
        },
      ],
    });
  }
})();
