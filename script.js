const caregiverBtn = document.getElementById("caregiverBtn");
const familyBtn = document.getElementById("familyBtn");

if (caregiverBtn) {
  caregiverBtn.addEventListener("click", () => {
    window.location.href = "signup-caregiver.html?role=caregiver";
  });
}

if (familyBtn) {
  familyBtn.addEventListener("click", () => {
    window.location.href = "signup-family.html?role=family";
  });
}