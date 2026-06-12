const caregiverBtn = document.getElementById("caregiverBtn");
const familyBtn = document.getElementById("familyBtn");

caregiverBtn.addEventListener("click", () => {
  window.location.href = "signup-caregiver.html";
});

familyBtn.addEventListener("click", () => {
  window.location.href = "signup-family.html";
});