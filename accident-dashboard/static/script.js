let liveMapInstance = null;
let liveAlertMarkers = {};
document.addEventListener("DOMContentLoaded", () => {
  const menuItems = document.querySelectorAll(".menu-item");
  const views = document.querySelectorAll(".view");
  const timeEl = document.querySelector(".time");
  const alertList = document.getElementById("alertList");
  const alertDetails = document.getElementById("alertDetails");
  const deviceSearch = document.getElementById("deviceSearch");
  const filterButtons = document.querySelectorAll(".filter-btn");
  const deviceRows = document.querySelectorAll(".device-window .device-row");

  let selectedAlert = null;
  let currentDeviceFilter = "all";

  // -----------------------------
  // MENU VIEW SWITCHING
  // -----------------------------
menuItems.forEach((item) => {
  item.addEventListener("click", () => {
    menuItems.forEach((btn) => btn.classList.remove("active"));
    item.classList.add("active");

    const targetView = item.dataset.view;
    views.forEach((view) => view.classList.remove("active"));

    const targetSection = document.getElementById(`view-${targetView}`);
    if (targetSection) {
      targetSection.classList.add("active");
    }

    if (targetView === "liveMap") {
      setTimeout(() => {
        loadMap();
        if (liveMapInstance) {
          liveMapInstance.invalidateSize();
        }
      }, 150);
    }
  });
});

  // -----------------------------
  // LIVE CLOCK
  // -----------------------------
  function updateClock() {
    const now = new Date();
    const formatted = now.toLocaleString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).replace(",", " —");

    if (timeEl) {
      timeEl.textContent = formatted;
    }
  }

  updateClock();
  setInterval(updateClock, 1000);

  // -----------------------------
  // TRAFFIC CHART
  // -----------------------------
  async function loadTrafficChart() {
    const canvas = document.getElementById("trafficChart");
    if (!canvas) return;

    try {
      const res = await fetch("/traffic_data");
      const data = await res.json();

      new Chart(canvas, {
        type: "line",
        data: {
          labels: data.labels,
          datasets: [
            {
              label: "Vehicles",
              data: data.vehicles,
              borderColor: "#2563eb",
              backgroundColor: "rgba(37, 99, 235, 0.08)",
              tension: 0.35,
              fill: false,
              yAxisID: "y"
            },
            {
              label: "Alerts",
              data: data.alerts,
              borderColor: "#dc2626",
              backgroundColor: "rgba(220, 38, 38, 0.08)",
              tension: 0.35,
              fill: false,
              yAxisID: "y1"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            y: {
              position: "left",
              beginAtZero: true
            },
            y1: {
              position: "right",
              beginAtZero: true,
              grid: {
                drawOnChartArea: false
              }
            }
          }
        }
      });
    } catch (error) {
      console.error("Traffic chart error:", error);
    }
  }

  // -----------------------------
  // PERFORMANCE CHART
  // -----------------------------
  function loadPerformanceChart() {
    const canvas = document.getElementById("performanceChart");
    if (!canvas) return;

    new Chart(canvas, {
      type: "line",
      data: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        datasets: [
          {
            label: "Accuracy",
            data: [92.6, 93.2, 94.1, 94.3, 94.6],
            borderColor: "#4f46e5",
            backgroundColor: "rgba(79, 70, 229, 0.08)",
            tension: 0.35,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            min: 90,
            max: 100
          }
        }
      }
    });
  }

  // -----------------------------
  // ANALYTICS CHART
  // -----------------------------
  function loadAnalyticsChart() {
    const canvas = document.getElementById("analyticsChart");
    if (!canvas) return;

    new Chart(canvas, {
      type: "bar",
      data: {
        labels: ["6 AM", "9 AM", "12 PM", "3 PM", "6 PM", "9 PM"],
        datasets: [
          {
            label: "Traffic Volume",
            data: [220, 540, 480, 610, 760, 320],
            backgroundColor: "rgba(37, 99, 235, 0.75)",
            borderRadius: 8
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  // -----------------------------
  // LIVE MAP
  // -----------------------------
async function loadMap() {
  const mapEl = document.getElementById("riyadhMap");
  if (!mapEl) return;

  if (liveMapInstance) {
    setTimeout(() => {
      liveMapInstance.invalidateSize();
    }, 200);
    return;
  }

  liveMapInstance = L.map("riyadhMap").setView([24.7136, 46.6753], 11);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap"
  }).addTo(liveMapInstance);

  try {
    const res = await fetch("/device_status");
    const devices = await res.json();

    devices.forEach((device) => {
      const markerColor = device.status === "Online" ? "green" : "red";

      const icon = L.divIcon({
        className: "custom-marker",
        html: `<div style="
          width:14px;
          height:14px;
          border-radius:50%;
          background:${markerColor};
          border:2px solid white;
          box-shadow:0 0 0 2px rgba(0,0,0,0.15);
        "></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });

      L.marker([device.lat, device.lon], { icon })
        .addTo(liveMapInstance)
        .bindPopup(`
          <strong>${device.id}</strong><br>
          ${device.location}<br>
          Status: ${device.status}
        `);
    });
  } catch (error) {
    console.error("Map error:", error);
  }

  try {
    const alertRes = await fetch("/alerts_data");
    const alerts = await alertRes.json();

 alerts.forEach((alert) => {
  if (alert.status === "Pending") {
    const icon = L.divIcon({
      className: "alert-marker",
      html: `<div style="
        width:16px;
        height:16px;
        border-radius:50%;
        background:red;
        border:2px solid white;
        box-shadow:0 0 10px rgba(255,0,0,0.6);
      "></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });

    const marker = L.marker([alert.lat, alert.lon], { icon })
      .addTo(liveMapInstance)
      .bindPopup(`
        <strong>${alert.title}</strong><br>
        ${alert.location}<br>
        Status: ${alert.status}
      `);

    liveAlertMarkers[alert.id] = marker;
  }
});
  } catch (error) {
    console.error("Alert map error:", error);
  }

  setTimeout(() => {
    liveMapInstance.invalidateSize();
  }, 300);
}
function focusAlertOnMap(alert) {
  if (!alert || !alert.lat || !alert.lon) return;

  const liveMapButton = document.querySelector('.menu-item[data-view="liveMap"]');
  const views = document.querySelectorAll(".view");
  const menuItems = document.querySelectorAll(".menu-item");

  views.forEach((view) => view.classList.remove("active"));
  menuItems.forEach((btn) => btn.classList.remove("active"));

  const liveMapView = document.getElementById("view-liveMap");
  if (liveMapView) {
    liveMapView.classList.add("active");
  }

  if (liveMapButton) {
    liveMapButton.classList.add("active");
  }

  setTimeout(() => {
    loadMap();

    if (liveMapInstance) {
      liveMapInstance.setView([alert.lat, alert.lon], 14);

      const marker = liveAlertMarkers[alert.id];
      if (marker) {
        marker.openPopup();
      }
    }
  }, 250);
}

  // -----------------------------
  // ALERTS
  // -----------------------------
  async function loadAlerts() {
    if (!alertList) return;

    try {
      const res = await fetch("/alerts_data");
      const alerts = await res.json();

      alertList.innerHTML = "";

      alerts.forEach((alert) => {
        const row = document.createElement("div");
        row.className = "alert-row";
        row.dataset.id = alert.id;

        row.innerHTML = `
          <div>
            <p class="alert-title">${alert.title}</p>
            <p class="alert-meta">${alert.location} • ${alert.time}</p>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <span class="pill ${getStatusPillClass(alert.status)}">${alert.status}</span>
            <span class="status-badge ${alert.severity}">${alert.severity_label}</span>
          </div>
        `;

        row.addEventListener("click", () => {
          document.querySelectorAll("#alertList .alert-row").forEach((r) => {
            r.classList.remove("active");
          });

          row.classList.add("active");
          selectedAlert = alert;
          renderAlertDetails(alert);
        });

        alertList.appendChild(row);
      });
    } catch (error) {
      console.error("Alerts load error:", error);
      alertList.innerHTML = "<p>Failed to load alerts.</p>";
    }
  }

  function getStatusPillClass(status) {
    if (status === "Pending") return "pill-orange";
    if (status === "Verified") return "pill-green";
    if (status === "Resolved") return "pill-green";
    if (status === "FalseAlarm") return "pill-red";
    return "pill-red";
  }

  function renderAlertDetails(alert) {
    if (!alertDetails) return;

    const isGuest = userRole === "guest";

    alertDetails.innerHTML = `
      <p><strong>ID:</strong> ${alert.id}</p>
      <p><strong>Type:</strong> ${alert.title}</p>
      <p><strong>Location:</strong> ${alert.location}</p>
      <p><strong>Severity:</strong> ${alert.severity_label}</p>
      <p><strong>Status:</strong> ${alert.status}</p>
      <p><strong>Time:</strong> ${alert.time}</p>
      <p style="margin-top:10px;"><strong>Description:</strong><br>${alert.description}</p>

  <div style="display:flex; gap:10px; margin-top:14px; flex-wrap:wrap;">
  <button class="action-btn" id="showOnMapBtn">Show on Map</button>

  ${userRole === "authority" || userRole === "admin" ? `
    <button class="action-btn success" data-status="Verified">Verify</button>
    <button class="action-btn" data-status="Resolved">Resolve</button>
  ` : ""}

  ${userRole === "admin" ? `
    <button class="action-btn danger" data-status="FalseAlarm">False Alarm</button>
  ` : ""}
</div>
    `;

 const buttons = alertDetails.querySelectorAll(".action-btn[data-status]");
buttons.forEach((btn) => {
  btn.addEventListener("click", async () => {
    const newStatus = btn.dataset.status;
    await updateAlertStatus(alert.id, newStatus);
  });
});
    const showOnMapBtn = document.getElementById("showOnMapBtn");
if (showOnMapBtn) {
  showOnMapBtn.addEventListener("click", () => {
    focusAlertOnMap(alert);
  });
}
  }

  async function updateAlertStatus(alertId, newStatus) {
    try {
      const res = await fetch("/alerts_update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          id: alertId,
          status: newStatus
        })
      });

      const updated = await res.json();

      if (!res.ok) {
        console.error(updated.error || "Update failed");
        return;
      }

     selectedAlert = updated;
renderAlertDetails(updated);
loadAlerts();
updateAlertCount();
    } catch (error) {
      console.error("Alert update error:", error);
    }
  }

  // -----------------------------
  // DEVICE SEARCH + FILTER
  // -----------------------------
  function applyDeviceFilters() {
    const searchValue = deviceSearch ? deviceSearch.value.toLowerCase().trim() : "";

    deviceRows.forEach((row) => {
      const id = row.dataset.id.toLowerCase();
      const location = row.dataset.location.toLowerCase();
      const status = row.dataset.status.toLowerCase();

      const matchesSearch =
        id.includes(searchValue) || location.includes(searchValue);

      const matchesFilter =
        currentDeviceFilter === "all" || status === currentDeviceFilter;

      row.style.display = matchesSearch && matchesFilter ? "flex" : "none";
    });
  }

  if (deviceSearch) {
    deviceSearch.addEventListener("input", applyDeviceFilters);
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentDeviceFilter = btn.dataset.filter;
      applyDeviceFilters();
    });
  });

  // -----------------------------
  // INIT
  // -----------------------------
  loadTrafficChart();
  loadPerformanceChart();
  loadAnalyticsChart();
  loadMap();
  loadAlerts();
  // update alert count in dashboard
async function updateAlertCount() {
  try {
    const res = await fetch("/alerts_data");
    const alerts = await res.json();

    const pendingAlerts = alerts.filter(alert => alert.status === "Pending");

    const countEl = document.getElementById("alertCount");
    if (countEl) {
      countEl.textContent = pendingAlerts.length;
    }

    const notifEl = document.getElementById("notifCount");
    if (notifEl) {
      notifEl.textContent = pendingAlerts.length;
    }
  } catch (error) {
    console.error("Alert count error:", error);
  }
}

updateAlertCount();
  applyDeviceFilters();
});