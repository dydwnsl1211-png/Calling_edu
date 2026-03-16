const SUPABASE_URL = "https://ygsajyxakkdbjewzmjsu.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlnc2FqeXhha2tkYmpld3ptanN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM2Nzc3OTksImV4cCI6MjA4OTI1Mzc5OX0.2zCcAaTV6JjD-oA4QkwOmeXy4kTK94x1HiIeN_bvhhA";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const introScreen = document.getElementById("introScreen");
const formScreen = document.getElementById("formScreen");
const completeScreen = document.getElementById("completeScreen");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const surveyForm = document.getElementById("surveyForm");
const introEnvelope = document.getElementById("introEnvelope");

const timeGrid = document.getElementById("timeGrid");
const availableTimesInput = document.getElementById("availableTimes");

const days = ["일", "월", "화", "수", "목", "금", "토"];
const selectedTimeSlots = new Set();

function showScreen(target) {
  [introScreen, formScreen, completeScreen].forEach((screen) => {
    screen.classList.remove("active");
  });

  target.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function padHour(hour) {
  return String(hour).padStart(2, "0");
}

function formatTimeRange(startHour) {
  const endHour = startHour + 1;
  return `${padHour(startHour)}-${padHour(endHour)}`;
}

function buildTimeGrid() {
  timeGrid.innerHTML = "";

  const emptyCorner = document.createElement("div");
  emptyCorner.className = "time-cell header";
  emptyCorner.textContent = "시간";
  timeGrid.appendChild(emptyCorner);

  days.forEach((day) => {
    const dayHeader = document.createElement("div");
    dayHeader.className = "time-cell header";
    dayHeader.textContent = day;
    timeGrid.appendChild(dayHeader);
  });

  for (let hour = 9; hour <= 21; hour += 1) {
    const timeLabel = document.createElement("div");
    timeLabel.className = "time-cell time-label";
    timeLabel.textContent = formatTimeRange(hour);
    timeGrid.appendChild(timeLabel);

    days.forEach((day) => {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "time-cell time-slot";
      slot.dataset.day = day;
      slot.dataset.hour = String(hour);
      slot.dataset.value = `${day} ${formatTimeRange(hour)}`;
      slot.textContent = "선택";

      slot.addEventListener("click", () => {
        const value = slot.dataset.value;

        if (selectedTimeSlots.has(value)) {
          selectedTimeSlots.delete(value);
          slot.classList.remove("selected");
          slot.textContent = "선택";
        } else {
          selectedTimeSlots.add(value);
          slot.classList.add("selected");
          slot.textContent = "가능";
        }

        syncSelectedTimes();
      });

      timeGrid.appendChild(slot);
    });
  }
}

function syncSelectedTimes() {
  const dayOrder = { "일": 0, "월": 1, "화": 2, "수": 3, "목": 4, "금": 5, "토": 6 };

  const sorted = Array.from(selectedTimeSlots).sort((a, b) => {
    const [dayA, timeA] = a.split(" ");
    const [dayB, timeB] = b.split(" ");

    const dayCompare = dayOrder[dayA] - dayOrder[dayB];
    if (dayCompare !== 0) return dayCompare;

    const startA = Number(timeA.split("-")[0]);
    const startB = Number(timeB.split("-")[0]);

    return startA - startB;
  });

  availableTimesInput.value = sorted.join(", ");
}

startBtn.addEventListener("click", () => {
  introEnvelope.classList.add("open");

  setTimeout(() => {
    introEnvelope.classList.add("pull-letter");
  }, 520);

  setTimeout(() => {
    showScreen(formScreen);
  }, 1450);
});

surveyForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const submitButton = surveyForm.querySelector('button[type="submit"]');
  const checkedGoals = Array.from(
    document.querySelectorAll('input[name="goals"]:checked')
  ).map((input) => input.value);

  const nameInput = document.getElementById("name");
  const promiseInput = document.getElementById("promise");

  const name = nameInput ? nameInput.value.trim() : "";
  const promise = promiseInput ? promiseInput.value.trim() : "";
  const availability = Array.from(selectedTimeSlots);

  if (!name) {
    alert("이름을 입력해 주세요.");
    return;
  }

  if (!promise) {
    alert("하나님께 드리는 다짐을 입력해 주세요.");
    return;
  }

  if (selectedTimeSlots.size === 0) {
    alert("활동가능시간을 1개 이상 선택해 주세요.");
    return;
  }

  if (checkedGoals.length === 0) {
    alert("전도 가능 목표를 1개 이상 선택해 주세요.");
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "전달하는 중...";

  const payload = {
    name,
    promise,
    availability: availability.join(", "),
    goals: checkedGoals,
    raw_payload: {
      name,
      promise,
      availability,
      goals: checkedGoals,
    },
  };

  try {
    const { data, error } = await supabaseClient
      .from("Calling_edu")
      .insert([payload]);

    console.log("insert result:", { data, error });

    if (error) {
      throw error;
    }

    showScreen(completeScreen);
  } catch (error) {
    console.error("Supabase 저장 오류 전체:", error);
    alert("제출 중 오류: " + (error?.message || JSON.stringify(error)));
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "응답 보내기";
  }
});

restartBtn.addEventListener("click", () => {
  surveyForm.reset();
  selectedTimeSlots.clear();
  syncSelectedTimes();

  document.querySelectorAll(".time-slot.selected").forEach((slot) => {
    slot.classList.remove("selected");
    slot.textContent = "선택";
  });

  introEnvelope.classList.remove("open", "pull-letter");
  showScreen(introScreen);
});

buildTimeGrid();
syncSelectedTimes();