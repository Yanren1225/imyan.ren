<script lang="ts">
  import { onMount } from "svelte";

  interface BatteryManager extends EventTarget {
    level: number;
    charging: boolean;
  }

  interface NavigatorWithBattery extends Navigator {
    getBattery?: () => Promise<BatteryManager>;
  }

  let time = $state("--:--:--");
  let coords = $state({ x: 0, y: 0 });
  let location = $state("LOC: LOCATING...");
  let uptime = $state("T+ 00:00:00");
  let battery = $state("PWR: N/A");
  const yanrenHex = "0x59616E72656E"; // "Yanren" in Hex

  let spacing = $state(40);
  let hudOpacity = $state(0.6);
  let isMobile = $state(false);

  onMount(() => {
    let disposed = false;
    const controller = new AbortController();

    // Fetch location
    fetch("https://get.geojs.io/v1/ip/geo.json", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch location");
        return res.json();
      })
      .then((data) => {
        if (disposed) return;
        const formatted = [data?.city?.toUpperCase(), data?.country_code]
          .filter(Boolean)
          .join(", ");
        location = `LOC: ${formatted || "UNKNOWN"}`;
      })
      .catch(() => {
        if (!disposed) {
          location = "LOC: UNKNOWN";
        }
      });

    // Handle Responsive Spacing/Subtlety
    const mediaQuery = window.matchMedia("(max-width: 1400px)");
    const mobileQuery = window.matchMedia("(max-width: 600px)");
    const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

    let rafId = 0;
    let latestX = 0;
    let latestY = 0;
    let mouseListenerAttached = false;

    const updateCoords = (e: MouseEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (rafId) return;

      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (disposed) return;
        coords = { x: latestX, y: latestY };
      });
    };

    const syncMouseListener = () => {
      const shouldAttach = hoverQuery.matches && !mobileQuery.matches;
      if (shouldAttach && !mouseListenerAttached) {
        window.addEventListener("mousemove", updateCoords, { passive: true });
        mouseListenerAttached = true;
      } else if (!shouldAttach && mouseListenerAttached) {
        window.removeEventListener("mousemove", updateCoords);
        mouseListenerAttached = false;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }
    };

    const updateResponsive = () => {
      const isTablet = mediaQuery.matches;
      const isMob = mobileQuery.matches;

      isMobile = isMob;

      if (isMob || isTablet) {
        spacing = 10;
        hudOpacity = 0.3;
      } else {
        spacing = 40;
        hudOpacity = 0.6;
      }

      syncMouseListener();
    };

    updateResponsive();
    mediaQuery.addEventListener("change", updateResponsive);
    mobileQuery.addEventListener("change", updateResponsive);
    hoverQuery.addEventListener("change", syncMouseListener);

    // Uptime & Clock Timer
    const startTime = Date.now();
    time = new Date().toLocaleTimeString();

    const tick = () => {
      const diff = Math.floor((Date.now() - startTime) / 1000);
      const h = Math.floor(diff / 3600)
        .toString()
        .padStart(2, "0");
      const m = Math.floor((diff % 3600) / 60)
        .toString()
        .padStart(2, "0");
      const s = (diff % 60).toString().padStart(2, "0");
      uptime = `T+ ${h}:${m}:${s}`;
      time = new Date().toLocaleTimeString();
    };

    const timerInterval = setInterval(tick, 1000);

    // Battery Status
    let batteryManager: BatteryManager | null = null;
    let updateBattery: (() => void) | null = null;

    const nav = navigator as NavigatorWithBattery;
    if (typeof nav.getBattery === "function") {
      nav
        .getBattery()
        .then((batt) => {
          if (disposed) return;
          batteryManager = batt;
          updateBattery = () => {
            const level = Math.floor(batt.level * 100);
            const status = batt.charging ? "CHG" : "BAT";
            battery = `PWR: ${level}% [${status}]`;
          };
          updateBattery();
          batt.addEventListener("levelchange", updateBattery);
          batt.addEventListener("chargingchange", updateBattery);
        })
        .catch(() => {});
    }

    return () => {
      disposed = true;
      controller.abort();
      clearInterval(timerInterval);
      mediaQuery.removeEventListener("change", updateResponsive);
      mobileQuery.removeEventListener("change", updateResponsive);
      hoverQuery.removeEventListener("change", syncMouseListener);
      if (mouseListenerAttached) {
        window.removeEventListener("mousemove", updateCoords);
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
      if (batteryManager && updateBattery) {
        batteryManager.removeEventListener("levelchange", updateBattery);
        batteryManager.removeEventListener("chargingchange", updateBattery);
      }
    };
  });
</script>

<div
  class="font-mono fixed w-full h-full pointer-events-none"
  aria-hidden="true"
  style:z-index="9998"
  style:color="var(--c-text-hover)"
  style:top="0"
  style:left="0"
  style:opacity={hudOpacity}
  style:box-sizing="border-box"
  style:font-size={spacing === 10 ? "9px" : "12px"}
>
  {#if !isMobile}
    <!-- Desktop 4-corner Layout -->
    <div
      style:position="absolute"
      style:top="{spacing}px"
      style:left="{spacing}px"
    >
      SYSTEM: <span style:color="var(--c-text-hover)">ONLINE</span>
      <br />
      {uptime}
    </div>

    <div
      style:position="absolute"
      style:top="{spacing}px"
      style:right="{spacing}px"
      style:text-align="right"
    >
      {time}
      <br />
      {location}
    </div>

    <div
      style:position="absolute"
      style:bottom="{spacing}px"
      style:left="{spacing}px"
    >
      X: {coords.x} <span style:opacity="0.5">/</span> Y: {coords.y}
      <br />
      DATA: {yanrenHex}
    </div>

    <div
      style:position="absolute"
      style:bottom="{spacing}px"
      style:right="{spacing}px"
      style:text-align="right"
    >
      {battery}
      <br />
      MEM: 128 MB
    </div>
  {:else}
    <div
      style:position="absolute"
      style:top="{spacing}px"
      style:right="{spacing}px"
      style:text-align="right"
      style:line-height="1.4"
    >
      SYS: ONLINE | {uptime}
      <br />
      CLK: {time}
      <br />
      {location}
      <br />
      {battery} | MEM: 128MB
    </div>
  {/if}
</div>
