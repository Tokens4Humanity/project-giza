import "../web/guide.js";
export function tour({ preset, move, stages, beam, stop, uiState }) {
  const $ = (id) => document.getElementById(id),
    G = window.GizaGuide;
  const view = (key) => {
    const b = $("presets");
    [...b.children].find((x) => x.textContent === key).click();
  };
  const stage = (i) => {
    stop();
    move(i);
  };
  const notes = {
    Cutaway:
      "The transparent shell reveals a mix of surveyed rooms, reconstructed lines and an invented green hill. Choose a feature for its source.",
    Exterior:
      "These are ideal original faces, not today’s eroded surface. Replay follows northeast corner heights, not a construction calendar.",
    Inside:
      "Colored solids stand for openings. Select a room to read its reference elevation.",
    Passages:
      "Follow the opening down from the left. The original entrance and the modern visitor route differ.",
    Junction:
      "At the gallery fork, look for the missing roof over the horizontal route. Only the proposed timber deck is movable.",
    Shafts:
      "Green channels reach exposed faces. Orange markers are blocking stones, not necessarily the ends of the channels.",
    Geology:
      "The hill is a hypothesis. A red point means the assumed shape disagrees with a proxy, not that a survey disproved it.",
    Ramp: "At the roof stage, vary grade to trade road length against pulling force. The purple ramp stops at the edge, not at the chamber.",
    Plateau:
      "Use this plan for orientation, not elevation measurements. The landscape is schematic and the other pyramids were built later.",
    "King’s Chamber":
      "The nine pieces form one ceiling. Lift the upper stack to see them. Beam depth and full length are assumptions, not survey measurements.",
  };
  const anchor = $("viewport").closest("main"),
    note = G.node("p", null, "", "advanced walkNote");
  anchor.before(note);
  function explain() {
    const st = uiState();
    note.textContent = st.xray
      ? "Bright pixels indicate more modeled stone along a ray. This view includes the chamber assembly, not the whole monument or a real scan."
      : notes[st.mode] || "";
  }
  const start = ["#beams", "#density", "#plate"].includes(location.hash)
    ? 2
    : location.hash === "#ramp"
      ? 3
      : 0;
  const g = G.guide({
    name: "THE BUILD SEQUENCE",
    chapter: "04 / 05",
    anchor,
    hidden: !!location.hash,
    start,
    next: ["Next: Assemble a shaft", "modules"],
    onFull() {
      stop();
      explain();
    },
    steps: [
      {
        label: "LOOK INSIDE",
        q: "How could a roof beam get inside?",
        intro:
          "You’re looking at the completed shape. The granite ceiling beams were far too big for an ordinary passage. What if the chamber was open to the sky when they arrived?",
        run(u) {
          const go = (inside) => {
            view(inside ? "Inside" : "Exterior");
            u.say(
              inside
                ? "The tall rising space is the Grand Gallery. Above it, the blue shape marks a detected anomaly, not a confirmed hauling tunnel."
                : "The smooth faces are a reconstruction. Remove them to find the chamber.",
            );
          };
          u.button("Show interior", () => go(true));
          u.button("Replace casing", () => go(false));
          go(false);
        },
        next: "Rewind the build",
        limit: "Drag the model to rotate. This is not a measured point cloud.",
      },
      {
        label: "STOP AT THE ROOF",
        q: "How much working space remains?",
        intro:
          "Rewind to the proposed roof installation. The upper pyramid has not been built yet. The flat cut is the working level, not a hole in the finished pyramid.",
        run(u) {
          preset("Exterior");
          const events = stages();
          const seat = events.findIndex((e) => e.group === "bearing");
          const s = u.slider(
            "Construction step",
            0,
            events.length - 1,
            1,
            seat,
            "",
            (i) => {
              stage(i);
              u.say(
                `${events[i].title} · ${events[i].z.toFixed(1)} m high. ${$("metrics").lastElementChild.querySelector("strong").textContent} across the ideal section. Not all that space would be usable.`,
              );
            },
          );
          u.button("Roof level", () => {
            s.value = seat;
            s.oninput();
          });
          u.button("Near the summit", () => {
            s.value = events.length - 2;
            s.oninput();
          });
        },
        next: "Place the beams",
        limit:
          "These steps use a provisional reading of Petrie’s corner levels. Step numbers are not years.",
      },
      {
        label: "NINE GRANITE BEAMS",
        q: "Which end would you start from?",
        intro:
          "The upper stack has been lifted out of the way for inspection. Compare two orders for the nine stones that form the King’s Chamber ceiling.",
        run(u) {
          uiState().exploded=true; preset("King’s Chamber");
          const first = stages().findIndex((e) => e.group === "bearing");
          stage(first);
          const compare = (west) => {
            $("order").value = west ? "west" : "east";
            $("order").onchange({ target: $("order") });
            $("seat").click();
          };
          u.button("Start west", () => compare(true));
          u.button("Start east", () => compare(false));
          u.button("See finished row", () => stage(first + 9));
          u.watch(() => {
            const n = uiState().seated.length;
            u.say(
              n === 9
                ? "All nine are in place. Reversing order changes access for the crew, not the ideal lifting energy. We have not verified the delivery path."
                : `${n} of 9 seated. ${n ? "Watch the open side shrink." : "Choose an end to start the placement preview."}`,
            );
          });
          u.cleanup(stop);
        },
        next: "Test the delivery ramp",
        limit:
          "The sliding motion illustrates order. It is not a mechanical demonstration of installation.",
      },
      {
        label: "A CONTROLLED COMPARISON",
        q: "How much ramp would you build?",
        intro:
          "Take beam 8 to the same elevation on a 12 m wide trial road. Change only the grade. A 10% grade rises 10 m in 100 m of horizontal travel.",
        run(u) {
          beam(8);
          preset("Ramp");
          const choose = (g) => {
            const result = beam(8, g);
            u.say(
              `${g}% grade: ${result.run.toFixed(0)} m run, ${Math.round(result.fill).toLocaleString()} m³ of retained fill and ${result.crew} puller-equivalents. ${g === 10 ? "Now double the grade." : "Less ramp material, more simultaneous force. Can that many people fit?"}`,
            );
          };
          u.button("10% grade", () => choose(10));
          u.button("20% grade", () => choose(20));
          choose(10);
        },
        limit:
          "Assumed 8 × 1.5 m length and depth, 2.70 t/m³ granite, 2 t sledge, μ = 0.20 and 200 N per puller. This heavy load is separate from the 2.5 t tournament.",
      },
    ],
  });
  return () => {
    explain();
    g.refresh();
  };
}
