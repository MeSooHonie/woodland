// Woodland · Holmes Web
// A plain browser script so the viewer also works when opened from disk.
var Woodland = (() => {
  "use strict";

  // Scene definitions and background selection
  var scenes = [
    { id: "golden", name: "Golden hour", weather: "clear", phase: "dusk", season: "summer", wind: 2, direction: 260, intensity: 0.28 },
    { id: "spring", name: "Spring bloom", weather: "clear", phase: "day", season: "spring", wind: 5, direction: 290, intensity: 0.68 },
    { id: "summer", name: "Summer sun", weather: "clear", phase: "day", season: "summer", wind: 2, direction: 245, intensity: 0.45 },
    { id: "autumn", name: "Autumn breeze", weather: "clear", phase: "dusk", season: "autumn", wind: 8, direction: 285, intensity: 0.85 },
    { id: "winter", name: "Winter light", weather: "clear", phase: "day", season: "winter", wind: 3, direction: 65, intensity: 0.28 },
    { id: "dawn", name: "First light", weather: "clear", phase: "dawn", season: "spring", wind: 2, direction: 70, intensity: 0.34 },
    { id: "mist", name: "Lake mist", weather: "fog", phase: "dawn", season: "summer", wind: 1, direction: 110, intensity: 0.9 },
    { id: "clouds", name: "Windy skies", weather: "cloudy", phase: "day", season: "summer", wind: 13, direction: 255, intensity: 0.55 },
    { id: "drizzle", name: "Light rain", weather: "drizzle", phase: "day", season: "spring", wind: 2, direction: 205, intensity: 0.22 },
    { id: "rain", name: "Steady rain", weather: "rain", phase: "day", season: "summer", wind: 6, direction: 285, intensity: 0.84 },
    { id: "storm", name: "Thunderstorm", weather: "storm", phase: "dusk", season: "summer", wind: 11, direction: 270, intensity: 0.98 },
    { id: "snow", name: "Snowfall", weather: "snow", phase: "day", season: "winter", wind: 3, direction: 240, intensity: 0.85 },
    { id: "night", name: "Moonlight", weather: "clear", phase: "night", season: "summer", wind: 1, direction: 220, intensity: 0.4 },
    { id: "night-rain", name: "Midnight rain", weather: "rain", phase: "night", season: "autumn", wind: 4, direction: 75, intensity: 0.68 },
    { id: "night-snow", name: "Winter night", weather: "snow", phase: "night", season: "winter", wind: 1, direction: 210, intensity: 0.68 }
  ];
  var weatherNames = { clear: "Clear", cloudy: "Cloudy", drizzle: "Light rain", rain: "Rain", storm: "Thunderstorm", snow: "Snow", fog: "Fog" };
  var phaseNames = { dawn: "Dawn", day: "Daylight", dusk: "Dusk", night: "Night" };
  function landscape({ weather, phase: phase2, season }) {
    if (weather === "snow") return "winter";
    if (weather !== "clear") return "overcast";
    if (phase2 === "night") return "night";
    if (season === "winter") return "winter";
    if (season === "autumn") return "autumn";
    if (phase2 === "day") return "summer";
    return "golden-hour";
  }
  function grid(lat, lon) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    return { lat: Math.round(lat * 5) / 5, lon: Math.round(lon * 5) / 5 };
  }
  function hourAt(hours, now) {
    return hours.find((h) => h.time <= now && now < h.time + 36e5);
  }

  // Weather particles, wind and frame scheduling
  var tau = Math.PI * 2;
  var wrap = (value, span) => value - Math.floor(value / span) * span;
  var elapsed = new WeakMap();
  function paintAtmosphere(canvas, options) {
    const { weather, phase: phase2, season, paused } = options;
    const drizzle = weather === "drizzle", storm = weather === "storm";
    const rain = drizzle || weather === "rain" || storm;
    const snow = weather === "snow", fog = weather === "fog";
    const dry = weather === "clear" || weather === "cloudy";
    const fireflies = dry && season === "summer" && (phase2 === "night" || phase2 === "dusk");
    const leaves = dry && season === "autumn", petals = dry && season === "spring";
    const ctx = canvas.getContext("2d");
    if (!ctx) return () => {
    };
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!(rain || snow || fog || fireflies || leaves || petals)) return () => {
    };
    const intensity = Math.min(1, Math.max(0, options.intensity));
    const breeze = -Math.sin(options.direction * tau / 360) * Math.min(22, Math.max(0, options.wind));
    let width = 0, height = 0, density = 0;
    let time = elapsed.get(canvas) ?? 0;
    let seed = 47;
    const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
    const points = Array.from({ length: rain ? 600 : snow ? 300 : 24 }, () => ({ x: random(), y: random(), depth: random(), offset: random() * tau }));
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const brush = sprite.getContext("2d");
    if (!brush) return () => {
    };
    const glow = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, fireflies ? "#fffde1" : "#f6fdff");
    glow.addColorStop(fireflies ? 0.12 : snow ? 0.39 : 0.18, fireflies ? "#fff298" : "#deefffee");
    glow.addColorStop(0.62, fireflies ? "#ffd65b26" : snow ? "#edf9ff98" : "#d6eafc53");
    glow.addColorStop(1, fireflies ? "#ffd65b00" : "#d6eafc00");
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 64, 64);
    function mist() {
      const drift2 = breeze * 2 + (breeze < 0 ? -4 : 4);
      for (let i = 0; i < 11; i++) {
        const p = points[i], near = i >= 6;
        const w = width * (0.54 + 0.68 * p.depth), h = height * (near ? 0.18 : 0.45);
        const x = wrap(p.x * (width + w) + drift2 * (near ? 1 : 0.46) * time, width + w) - w;
        const y = height * ((near ? 0.71 : 0.21) + p.y * (near ? 0.09 : 0.28) + 0.018 * Math.sin(time * 0.33 + i));
        ctx.globalAlpha = (near ? 0.29 : 0.17) * (phase2 === "night" ? 0.68 : 1);
        ctx.drawImage(sprite, x, y - h / 2, w, h);
      }
    }
    function shower() {
      const pulse = time % 18;
      if (storm && pulse < 3 && !paused && !reduce.matches) {
        ctx.globalAlpha = Math.sin(Math.PI * pulse / 3) ** 2 * 0.22;
        ctx.drawImage(sprite, width * 0.36, -height * 0.1, width * 0.68, height * 0.58);
      }
      const count = Math.ceil(density * (drizzle ? 90 + intensity * 55 : storm ? 445 + intensity * 150 : 195 + intensity * 200));
      const tilt = breeze * 0.03 + 0.025 * Math.sin(time * 0.81);
      ctx.strokeStyle = "#d8edff";
      for (let layer = 0; layer < 3; layer++) {
        ctx.lineWidth = 0.7 + layer * 0.33;
        ctx.globalAlpha = (drizzle ? 0.17 : 0.16 + intensity * 0.05) + layer * 0.055;
        ctx.beginPath();
        for (let i = layer; i < count; i += 3) {
          const p = points[i];
          const speed = (drizzle ? 220 : 365) + layer * 125 + p.depth * 170;
          const length = (drizzle ? 0.019 : 0.031) * speed;
          const x = wrap(p.x * width + speed * (breeze * 0.03 * time - 0.031 * Math.cos(time * 0.81)), width + 36) - 18;
          const y = wrap(p.y * height + speed * time, height + length) - length;
          ctx.moveTo(x, y);
          ctx.lineTo(x + tilt * length, y + length);
        }
        ctx.stroke();
      }
      ctx.lineWidth = 0.85;
      for (let i = 0; i < (drizzle ? 4 : 9); i++) {
        const p = points[i], age = (p.depth + time / (0.85 + p.y * 0.6)) % 1;
        const radius = (2 + age * 15) * (0.5 + p.y);
        ctx.globalAlpha = 0.34 * (1 - age);
        ctx.beginPath();
        ctx.ellipse(width * (0.44 + p.x * 0.28), height * (0.71 + p.y * 0.15), radius, radius * 0.17, 0, 0, tau);
        ctx.stroke();
      }
    }
    const autumn = ["#ca5b23", "#d79333", "#f3bd63", "#b94a26"];
    function drift() {
      const count = Math.ceil(density * (snow ? 95 + intensity * 205 : leaves ? 12 : 22));
      for (let i = 0; i < count; i++) {
        const p = points[i], d = p.depth;
        const swing = Math.sin(time * (0.66 + d) + p.offset);
        const x = wrap(p.x * width + time * breeze * (4 + d * 7) + (snow ? 13 : 38) * swing, width + 36) - 18;
        const y = wrap(p.y * height + time * ((petals ? 14 : 24) + d * (snow ? 59 : 34)) + 9 * swing, height + 36) - 18;
        ctx.globalAlpha = 0.43 + 0.5 * d;
        if (snow) {
          const size2 = 2.6 + 7 * d ** 3;
          ctx.drawImage(sprite, x - size2 / 2, y - size2 / 2, size2, size2);
        } else {
          const size2 = (leaves ? 2.9 : 1.4) + d * (leaves ? 5 : 3);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(p.offset + 1.6 * swing + 0.28 * time);
          ctx.scale(size2, size2 * Math.cos(time * 2 + p.offset));
          ctx.fillStyle = leaves ? autumn[i % autumn.length] : i % 2 ? "#ffd7cf" : "#fff5d9";
          ctx.beginPath();
          ctx.moveTo(-1, 0);
          ctx.bezierCurveTo(-0.15, -0.88, 0.65, -0.62, 1, 0);
          ctx.bezierCurveTo(0.52, 0.78, -0.3, 0.62, -1, 0);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    function draw() {
      ctx.clearRect(0, 0, width, height);
      if (rain) shower();
      else if (fog) mist();
      else if (fireflies) {
        for (let i = 0; i < 19 * density; i++) {
          const p = points[i], size2 = 10 + 15 * p.depth;
          const x = p.x * width + 30 * Math.sin(time * 0.51 + p.offset);
          const y = (0.52 + p.y * 0.43) * height + 14 * Math.cos(time + i);
          ctx.globalAlpha = (0.5 + 0.5 * Math.sin(time * (1 + p.depth) + i)) ** 3 * 0.85;
          ctx.drawImage(sprite, x, y, size2, size2);
        }
      } else drift();
      ctx.globalAlpha = 1;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false, disposed = false, frame = 0, last = 0, due = 0, interval = 0;
    function tick(now) {
      if (now >= due) {
        time += Math.min(80, now - last) / 1e3;
        last = now;
        due = Math.max(due + interval, now + interval * 0.5);
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      if (disposed || !visible || document.hidden) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const small = width <= 820;
      const scale = Math.min(small ? 1.25 : 1, Math.sqrt((small ? 42e4 : 11e5) / (width * height)));
      const w = Math.round(width * scale), h = Math.round(height * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
      density = Math.min(small ? 0.48 : 1, Math.max(0.28, width * height / 112e4));
      interval = 1e3 / (small ? 22 : 30);
      draw();
      if (paused || reduce.matches) return;
      last = performance.now();
      due = last + interval;
      frame = requestAnimationFrame(tick);
    }
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    const size = new ResizeObserver(refresh);
    viewport.observe(canvas);
    size.observe(canvas);
    document.addEventListener("visibilitychange", refresh);
    reduce.addEventListener("change", refresh);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      elapsed.set(canvas, time);
      viewport.disconnect();
      size.disconnect();
      document.removeEventListener("visibilitychange", refresh);
      reduce.removeEventListener("change", refresh);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }

  // Scene changes and cleanup
  function showScene(layer, scene, paused, base = "images/") {
    const lake = layer.querySelector(".lake");
    const canvas = layer.querySelector("canvas");
    const plate = landscape(scene);
    let disposed = false;
    let stop = () => {
    };
    function reveal(img) {
      if (disposed) return;
      if (img) {
        img.alt = "";
        img.className = "lake-art";
        lake.replaceChildren(img);
        lake.dataset.plate = plate;
      }
      layer.dataset.sky = scene.weather;
      layer.dataset.season = scene.season;
      layer.dataset.phase = scene.phase;
      const speed = Math.min(1, scene.wind / 12);
      const push = -Math.sin(scene.direction * Math.PI / 180);
      layer.style.setProperty("--breeze", (9 - 5.8 * speed).toFixed(1) + "s");
      layer.style.setProperty("--sway", ((0.25 + 1.4 * speed) * (push < 0 ? -1 : 1)).toFixed(2) + "%");
      layer.style.setProperty("--lean", ((0.12 + 0.64 * speed) * push).toFixed(2) + "deg");
      layer.dataset.moving = String(!paused);
      stop = paintAtmosphere(canvas, { ...scene, paused });
    }
    if (lake.dataset.plate === plate) reveal();
    else {
      const image = new Image();
      image.decoding = "async";
      image.src = base + plate + ".webp";
      image.decode().then(() => reveal(image), () => reveal());
    }
    return () => {
      disposed = true;
      stop();
    };
  }

  // Solar altitude and the local clock fallback
  var rad = Math.PI / 180;
  var epoch = Date.UTC(2e3, 0, 1, 12);
  var seasons = ["winter", "spring", "summer", "autumn"];
  function foliage(month, lat) {
    if (Math.abs(lat) <= 23.44) return "summer";
    return seasons[Math.floor((month + 1 + (lat < 0 ? 6 : 0)) % 12 / 3)];
  }
  function phase(altitude, morning) {
    if (altitude <= -6) return "night";
    if (altitude >= 8) return "day";
    return morning ? "dawn" : "dusk";
  }
  function clockLight(date) {
    const hours = date.getHours() + date.getMinutes() / 60;
    const altitude = -45 * Math.cos(hours * Math.PI / 12);
    return { phase: phase(altitude, hours < 12), season: foliage(date.getMonth(), 45), altitude };
  }
  function daylight(date, lat, lon) {
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return clockLight(date);
    const days = (date.getTime() - epoch) / 864e5;
    const anomaly = (357.529 + 0.98560028 * days) * rad;
    const lambda = (280.459 + 0.98564736 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * rad;
    const tilt = (23.439 - 36e-8 * days) * rad;
    const declination = Math.asin(Math.sin(tilt) * Math.sin(lambda));
    const ascension = Math.atan2(Math.cos(tilt) * Math.sin(lambda), Math.cos(lambda));
    const hourAngle = (280.46061837 + 360.98564736629 * days + lon) * rad - ascension;
    const vertical = Math.sin(lat * rad) * Math.sin(declination) + Math.cos(lat * rad) * Math.cos(declination) * Math.cos(hourAngle);
    const altitude = Math.asin(Math.max(-1, Math.min(1, vertical))) / rad;
    const month = new Date(date.getTime() + lon * 24e4).getUTCMonth();
    return { phase: phase(altitude, Math.sin(hourAngle) < 0), season: foliage(month, lat), altitude };
  }
  return {scenes, weatherNames, phaseNames, landscape, showScene, daylight, clockLight, grid, hourAt};
})();
