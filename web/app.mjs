import {
  $,
  num,
  norm,
  params,
  state,
  el,
  cls,
  link,
  btn,
  opt,
  bar,
  data,
  fail,
  save,
  table,
  today,
} from "./ui.mjs";
import * as M from "./model.mjs";

function count(n, noun, plural = noun + "s") {
  return num(n) + " " + (n === 1 ? noun : plural);
}

function compare(rows, actual, box) {
  box.replaceChildren(
    table(
      ["Estimate", "Power returned"],
      rows.map((x) => [x.label, M.difference(x.time, actual)]),
    ),
  );
  let mae =
    rows.reduce((s, r) => s + Math.abs(actual - r.time) / 60000, 0) /
    rows.length;
  box.append(
    el(
      "p",
      "Mean absolute difference · " +
        mae.toFixed(1) +
        " minutes across " +
        count(rows.length, "estimate") +
        " for this outage.",
    ),
  );
}
$("example").onclick = () => {
  $("pred").value = "2026-12-05T15:00-08:00\n2026-12-05T15:45-08:00";
  $("real").value = "2026-12-05T15:35-08:00";
  $("answer").textContent =
    "Fictional example loaded. Choose Calculate difference.";
};
$("manual").onclick = () => {
  let end = M.explicit($("real").value.trim()),
    rows = $("pred")
      .value.trim()
      .split(/\s+/)
      .map((label) => ({ label, time: M.explicit(label) }));
  if (!Number.isFinite(end) || rows.some((x) => !Number.isFinite(x.time))) {
    $("answer").textContent =
      "Use a date, time and offset, such as 2026-12-05T15:35-08:00.";
    return;
  }
  compare(rows, end, $("answer"));
};
Promise.all([
  data(),
  data("data/places.json"),
  data("config.json"),
  data("data/status.json"),
])
  .then(([doc, places, c, s]) => {
    let q = $("q"),
      show = $("show"),
      id = params().get("id"),
      limit = c.displayLimit,
      selected,
      fmt = (v) => M.iso(v).replace("T", " "),
      latest = (r) => r.last === doc.version;
    for (let r of doc.events) r.place = M.nearest(r, places);
    doc.events.sort(
      (a, b) =>
        Number(latest(b)) - Number(latest(a)) ||
        b.history.length - a.history.length ||
        b.customers - a.customers,
    );
    $("stamp").textContent =
      "Utility sample " +
      fmt(doc.version) +
      " · " +
      s.records +
      " matched outages in this edition · " +
      doc.ambiguous +
      " ambiguous rows skipped · Checked " +
      s.checked_at.replace("T", " ").replace("Z", " UTC");
    function draw() {
      let hits = doc.events.filter(
        (r) =>
          norm(r.place.name + " " + r.town).includes(norm(q.value)) &&
          (!show.value ||
            (show.value === "changed"
              ? r.history.length > 1
              : show.value === "latest"
                ? latest(r)
                : !latest(r))),
      );
      let r = hits.find((x) => x.id === id) || hits[0];
      if (r !== selected) {
        $("actual").value = "";
        $("score").replaceChildren();
      }
      selected = r;
      id = r?.id || "";
      state({ id });
      $("compare").disabled = !r;
      $("count").textContent = count(hits.length, "saved match", "saved matches");
      $("more").hidden = limit >= hits.length;
      $("list").replaceChildren(
        ...hits.slice(0, limit).map((x) => {
          let b = btn(
            "Near " + x.place.name + " · " + count(x.customers, "customer"),
            () => {
              id = x.id;
              draw();
              $("detail").focus();
            },
            x === r,
          );
          b.className = "pick";
          b.append(
            el(
              "small",
              x.start.replace("T", " ") +
                " · " +
                (latest(x) ? "In latest sample" : "Last seen " + fmt(x.last)) +
                " · " +
                x.history.length +
                " forecast entries",
            ),
          );
          return b;
        }),
      );
      let d = $("detail");
      d.tabIndex = -1;
      d.replaceChildren();
      if (!r) {
        d.textContent =
          "No matching saved observations. You can still compare your own estimates below.";
        return;
      }
      d.append(
        cls(
          "span",
          "tag",
          latest(r)
            ? "In latest sample"
            : "Absent from latest sample · return unknown",
        ),
        el("h2", "Near " + r.place.name),
        el(
          "p",
          "Approx. " + r.place.km + " km from ",
          link(r.place.name, "https://www.geonames.org/" + r.place.id + "/"),
          " · Point " +
            r.lat +
            ", " +
            r.lon +
            " · Utility municipality code " +
            r.town,
        ),
        el(
          "p",
          "Started " +
            r.start.replace("T", " ") +
            " · " +
            count(r.customers, "customer") +
            " when last seen " +
            fmt(r.last),
        ),
        ...forecastChart(r),
        el("h3", "Forecast history · source clock"),
        table(
          ["First seen", "Expected return"],
          r.history.map(([v, x]) => [
            fmt(v),
            x ? x.replace("T", " ") : "No estimate supplied",
          ]),
        ),
        el(
          "p",
          link(
            "Original JSON for last observation ↗",
            c.feed + "bismarkers" + r.last + ".json",
          ),
          " · Older files may expire. Match the start and municipality code.",
        ),
        btn("Download forecast history", () =>
          save(
            "outage-" + r.id + ".json",
            JSON.stringify(
              {
                source:
                  "Hydro-Québec · CC BY-NC 4.0 · https://donnees.hydroquebec.com/explore/dataset/pannes-interruptions/",
                changes:
                  "Matched observations and rounded coordinates by CoolCode. Approximate GeoNames label CC BY 4.0.",
                record: r,
              },
              null,
              2,
            ),
            "application/json",
          ),
        ),
      );
    }
    $("compare").onclick = () => {
      let r = selected,
        end = M.eastern($("actual").value),
        start = M.eastern(r.start),
        box = $("score");
      if (
        !Number.isFinite(end) ||
        !Number.isFinite(start) ||
        end < start ||
        end > Date.now()
      ) {
        box.textContent =
          "Enter a confirmed time between the start and now. For clock changes use explicit offsets below.";
        return;
      }
      let rows = r.history
        .filter(
          ([v, x]) =>
            M.eastern(M.iso(v)) <= end && Number.isFinite(M.eastern(x)),
        )
        .map(([v, x]) => ({ label: x.replace("T", " "), time: M.eastern(x) }));
      if (!rows.length) {
        box.textContent = "No usable forecast was observed by that time.";
        return;
      }
      compare(rows, end, box);
    };
    $("actual").oninput = () => $("score").replaceChildren();
    q.oninput = show.onchange = () => {
      id = "";
      limit = c.displayLimit;
      draw();
    };
    $("more").onclick = () => {
      limit += c.displayLimit;
      draw();
    };
    draw();
    document.body.id = "ready";
  })
  .catch(fail);

function forecastChart(r) {
  const start = M.eastern(r.start);
  const times = r.history
    .map(([v, x]) => [v, (M.eastern(x) - start) / 3600000])
    .filter(([, h]) => Number.isFinite(h) && h >= 0);
  if (times.length < 2) return [];
  let max = Math.max(...times.map((x) => x[1])),
    delta = Math.round((times.at(-1)[1] - times[0][1]) * 60);
  return [
    el("h3", "Predicted hours from the outage start"),
    el(
      "p",
      delta === 0
        ? "First and latest timed estimates agree."
        : "The latest timed estimate is " +
            count(Math.abs(delta), "minute") +
            " " +
            (delta > 0 ? "later" : "earlier") +
            " than the first one.",
    ),
    ...times.map(([v, h]) =>
      bar(M.iso(v).slice(5, 16).replace("T", " "), h, max, h.toFixed(2) + " h"),
    ),
    el(
      "small",
      "Labels show when each estimate was first observed. Only usable Eastern times are plotted.",
    ),
  ];
}
